const crypto = require("crypto");
const express = require("express");
const router = express.Router();
const pool = require('../db.js');
const {
  get_deliver_waypoints_by_order_id,
  get_all_delivers,
  get_deliver_by_id,
} = require('./../query/get.js');
const {
  create_deliver,
  insert_deliver_location,
} = require('./../query/post.js');
const {
  delete_deliver_location_by_id,
  unassign_orders_by_deliver_id,
  delete_deliver_by_id,
} = require('./../query/delete.js');
const {
  isValidUuid,
  isValidLatLng,
  buildUpdateSet,
  handleDbError,
} = require('./utils.js');

// get waypoints of a deliver containing the order
router.get('/:deliverId/order/:orderId', async (req, res) => {
  const orderId = req.params.orderId.trim();
  const deliverId = req.params.deliverId.trim();

  if (!isValidUuid(orderId)) {
    return res.status(400).json({ error: 'Invalid order_id format. Expected a UUID.' });
  }

  if (!isValidUuid(deliverId)) {
    return res.status(400).json({ error: 'Invalid deliver_id format. Expected a UUID.' });
  }

  try {
    const [response] = await pool.query(get_deliver_waypoints_by_order_id, [deliverId, orderId]);

    if (response.length === 0) {
      return res.status(404).json({ error: 'No matching waypoints found.' });
    }

    return res.json(response);
  } catch (e) {
    return res.status(500).json({ error: 'Unknown error during fetching waypoints.' });
  }
});

router.get('/all', async (_req, res) => {
  try {
    const [response] = await pool.query(get_all_delivers);
    return res.json(response);
  } catch (e) {
    return res.status(500).json({ error: 'Unknown error during fetching deliverers.' });
  }
});

router.get('/:id', async (req, res) => {
  const deliverId = req.params.id.trim();
  if (!isValidUuid(deliverId)) {
    return res.status(400).json({ error: 'Invalid deliver_id format. Expected a UUID.' });
  }

  try {
    const [response] = await pool.query(get_deliver_by_id, [deliverId]);
    if (response.length === 0) {
      return res.status(404).json({ error: 'Deliverer not found.' });
    }
    return res.json(response[0]);
  } catch (e) {
    return res.status(500).json({ error: 'Unknown error during fetching deliverer.' });
  }
});

router.post('/', async (req, res) => {
  const body = req.body || {};
  const deliverName = typeof body.deliver_name === 'string' ? body.deliver_name.trim() : '';
  const deliverNumber = typeof body.deliver_number === 'string' ? body.deliver_number.trim() : '';

  if (!deliverName || !deliverNumber) {
    return res.status(400).json({ error: 'deliver_name and deliver_number are required.' });
  }

  let deliverId;
  if (body.deliver_id !== undefined) {
    if (!isValidUuid(body.deliver_id)) {
      return res.status(400).json({ error: 'Invalid deliver_id format. Expected a UUID.' });
    }
    deliverId = body.deliver_id.trim();
  } else {
    deliverId = crypto.randomUUID();
  }

  const hasLocation = body.lat !== undefined || body.lng !== undefined;
  if (hasLocation && !isValidLatLng(body.lat, body.lng)) {
    return res.status(400).json({ error: 'Invalid lat/lng coordinates.' });
  }

  let stepIndex = 0;
  if (body.step_index !== undefined) {
    if (!Number.isInteger(Number(body.step_index)) || Number(body.step_index) < 0) {
      return res.status(400).json({ error: 'Invalid step_index. Expected a non-negative integer.' });
    }
    stepIndex = Number(body.step_index);
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    await conn.query(create_deliver, [deliverId, deliverName, deliverNumber]);

    if (hasLocation) {
      await conn.query(insert_deliver_location, [
        deliverId,
        stepIndex,
        Number(body.lat),
        Number(body.lng),
      ]);
    }

    await conn.commit();

    const [rows] = await pool.query(get_deliver_by_id, [deliverId]);
    return res.status(201).json(rows[0]);
  } catch (err) {
    await conn.rollback();
    return handleDbError(res, err, 'Error while creating deliverer.');
  } finally {
    conn.release();
  }
});

async function updateDeliver(req, res) {
  const deliverId = req.params.id.trim();
  if (!isValidUuid(deliverId)) {
    return res.status(400).json({ error: 'Invalid deliver_id format. Expected a UUID.' });
  }

  const body = req.body || {};
  const updates = {};

  if (body.deliver_name !== undefined) {
    const val = typeof body.deliver_name === 'string' ? body.deliver_name.trim() : '';
    if (!val) {
      return res.status(400).json({ error: 'deliver_name cannot be empty.' });
    }
    updates.deliver_name = val;
  }

  if (body.deliver_number !== undefined) {
    const val = typeof body.deliver_number === 'string' ? body.deliver_number.trim() : '';
    if (!val) {
      return res.status(400).json({ error: 'deliver_number cannot be empty.' });
    }
    updates.deliver_number = val;
  }

  const hasLocation = body.lat !== undefined || body.lng !== undefined;
  if (hasLocation && !isValidLatLng(body.lat, body.lng)) {
    return res.status(400).json({ error: 'Invalid lat/lng coordinates.' });
  }

  let stepIndex = 0;
  if (body.step_index !== undefined) {
    if (!Number.isInteger(Number(body.step_index)) || Number(body.step_index) < 0) {
      return res.status(400).json({ error: 'Invalid step_index. Expected a non-negative integer.' });
    }
    stepIndex = Number(body.step_index);
  }

  if (Object.keys(updates).length === 0 && !hasLocation) {
    return res.status(400).json({ error: 'No updatable fields provided.' });
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [existing] = await conn.query(
      'SELECT 1 FROM deliver WHERE deliver_id = UUID_TO_BIN(?)',
      [deliverId]
    );
    if (existing.length === 0) {
      await conn.rollback();
      return res.status(404).json({ error: 'Deliverer not found.' });
    }

    if (Object.keys(updates).length > 0) {
      const { sql, params } = buildUpdateSet(updates);
      await conn.query(`UPDATE deliver SET ${sql} WHERE deliver_id = UUID_TO_BIN(?)`, [
        ...params,
        deliverId,
      ]);
    }

    if (hasLocation) {
      await conn.query(insert_deliver_location, [
        deliverId,
        stepIndex,
        Number(body.lat),
        Number(body.lng),
      ]);
    }

    await conn.commit();

    const [rows] = await pool.query(get_deliver_by_id, [deliverId]);
    return res.json(rows[0]);
  } catch (err) {
    await conn.rollback();
    return handleDbError(res, err, 'Error while updating deliverer.');
  } finally {
    conn.release();
  }
}

router.put('/:id', updateDeliver);
router.patch('/:id', updateDeliver);

router.delete('/:id', async (req, res) => {
  const deliverId = req.params.id.trim();
  if (!isValidUuid(deliverId)) {
    return res.status(400).json({ error: 'Invalid deliver_id format. Expected a UUID.' });
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    await conn.query(delete_deliver_location_by_id, [deliverId]);
    await conn.query(unassign_orders_by_deliver_id, [deliverId]);
    const [result] = await conn.query(delete_deliver_by_id, [deliverId]);

    if (result.affectedRows === 0) {
      await conn.rollback();
      return res.status(404).json({ error: 'Deliverer not found.' });
    }

    await conn.commit();
    return res.json({ message: 'Deliverer deleted successfully.', deliver_id: deliverId });
  } catch (err) {
    await conn.rollback();
    return handleDbError(res, err, 'Error while deleting deliverer.');
  } finally {
    conn.release();
  }
});

module.exports = router;
