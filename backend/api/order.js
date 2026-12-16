const crypto = require("crypto");
const express = require("express");
const router = express.Router();
const pool = require('../db.js');
const { get_order_information_by_id } = require('./../query/get.js');
const {
  create_order,
  insert_order_history,
  insert_order_location,
} = require('./../query/post.js');
const {
  delete_order_history_by_order_id,
  delete_order_location_by_order_id,
  delete_order_by_id,
} = require('./../query/delete.js');
const { verifyJwt } = require('./../middleware/auth.js');
const {
  isValidUuid,
  parsePositiveInt,
  isValidLatLng,
  buildUpdateSet,
  handleDbError,
} = require('./utils.js');

router.get('/:id', verifyJwt, async (req, res) => {
  const orderId = req.params.id.trim();

  if (!isValidUuid(orderId)) {
    return res.status(400).json({ error: 'Invalid order_id format. Expected a UUID.' });
  }

  try {
    const [response] = await pool.query(get_order_information_by_id, [orderId]);

    if (response.length === 0) {
      return res.status(404).json({ error: 'Order not found. Please check your order ID.' });
    }

    return res.json(response[0]);
  } catch (e) {
    return res.status(500).json({ error: 'Error while fetching order information.' });
  }
});

router.post('/', async (req, res) => {
  const body = req.body || {};
  const senderName = typeof body.sender_name === 'string' ? body.sender_name.trim() : '';
  const receiverName = typeof body.receiver_name === 'string' ? body.receiver_name.trim() : '';

  if (!senderName || !receiverName) {
    return res.status(400).json({ error: 'sender_name and receiver_name are required.' });
  }

  let orderId;
  if (body.order_id !== undefined) {
    if (!isValidUuid(body.order_id)) {
      return res.status(400).json({ error: 'Invalid order_id format. Expected a UUID.' });
    }
    orderId = body.order_id.trim();
  } else {
    orderId = crypto.randomUUID();
  }

  let deliverId = null;
  if (body.deliver_id !== undefined && body.deliver_id !== null && body.deliver_id !== '') {
    if (!isValidUuid(body.deliver_id)) {
      return res.status(400).json({ error: 'Invalid deliver_id format. Expected a UUID.' });
    }
    deliverId = body.deliver_id.trim();
  }

  let statusId = 1;
  if (body.status_id !== undefined) {
    statusId = parsePositiveInt(body.status_id);
    if (!statusId) {
      return res.status(400).json({ error: 'Invalid status_id. Expected a positive integer.' });
    }
  }

  let branchId = null;
  if (body.branch_id !== undefined && body.branch_id !== null && body.branch_id !== '') {
    branchId = parsePositiveInt(body.branch_id);
    if (!branchId) {
      return res.status(400).json({ error: 'Invalid branch_id. Expected a positive integer.' });
    }
  }

  let weightKg = null;
  if (body.weight_kg !== undefined && body.weight_kg !== null && body.weight_kg !== '') {
    const parsedWeight = Number(body.weight_kg);
    if (!Number.isFinite(parsedWeight) || parsedWeight < 0) {
      return res.status(400).json({ error: 'Invalid weight_kg. Expected a non-negative number.' });
    }
    weightKg = parsedWeight;
  }

  const hasLocation = body.lat !== undefined || body.lng !== undefined;
  if (hasLocation && !isValidLatLng(body.lat, body.lng)) {
    return res.status(400).json({ error: 'Invalid lat/lng coordinates.' });
  }

  const receiverPhone =
    body.receiver_phone !== undefined && body.receiver_phone !== null
      ? String(body.receiver_phone).trim()
      : null;
  const descrpt =
    body.descrpt !== undefined && body.descrpt !== null ? String(body.descrpt).trim() : null;

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    await conn.query(create_order, [
      orderId,
      senderName,
      receiverName,
      receiverPhone,
      descrpt,
      weightKg,
      statusId,
      deliverId,
    ]);

    await conn.query(insert_order_history, [orderId, statusId, branchId]);

    if (hasLocation) {
      await conn.query(insert_order_location, [orderId, Number(body.lat), Number(body.lng)]);
    }

    await conn.commit();

    const [rows] = await pool.query(get_order_information_by_id, [orderId]);
    return res.status(201).json(rows[0]);
  } catch (err) {
    await conn.rollback();
    return handleDbError(res, err, 'Error while creating order.');
  } finally {
    conn.release();
  }
});

async function updateOrder(req, res) {
  const orderId = req.params.id.trim();
  if (!isValidUuid(orderId)) {
    return res.status(400).json({ error: 'Invalid order_id format. Expected a UUID.' });
  }

  const body = req.body || {};
  const updates = {};

  if (body.sender_name !== undefined) {
    const val = typeof body.sender_name === 'string' ? body.sender_name.trim() : '';
    if (!val) {
      return res.status(400).json({ error: 'sender_name cannot be empty.' });
    }
    updates.sender_name = val;
  }

  if (body.receiver_name !== undefined) {
    const val = typeof body.receiver_name === 'string' ? body.receiver_name.trim() : '';
    if (!val) {
      return res.status(400).json({ error: 'receiver_name cannot be empty.' });
    }
    updates.receiver_name = val;
  }

  if (body.receiver_phone !== undefined) {
    updates.receiver_phone =
      body.receiver_phone === null ? null : String(body.receiver_phone).trim();
  }

  if (body.descrpt !== undefined) {
    updates.descrpt = body.descrpt === null ? null : String(body.descrpt).trim();
  }

  if (body.weight_kg !== undefined) {
    if (body.weight_kg === null || body.weight_kg === '') {
      updates.weight_kg = null;
    } else {
      const parsedWeight = Number(body.weight_kg);
      if (!Number.isFinite(parsedWeight) || parsedWeight < 0) {
        return res.status(400).json({ error: 'Invalid weight_kg. Expected a non-negative number.' });
      }
      updates.weight_kg = parsedWeight;
    }
  }

  let newStatusId = null;
  if (body.status_id !== undefined) {
    newStatusId = parsePositiveInt(body.status_id);
    if (!newStatusId) {
      return res.status(400).json({ error: 'Invalid status_id. Expected a positive integer.' });
    }
    updates.status_id = newStatusId;
  }

  if (body.deliver_id !== undefined) {
    if (body.deliver_id === null || body.deliver_id === '') {
      updates.deliver_id = null;
    } else if (!isValidUuid(body.deliver_id)) {
      return res.status(400).json({ error: 'Invalid deliver_id format. Expected a UUID.' });
    } else {
      updates.deliver_id = { raw: 'UUID_TO_BIN(?)', param: body.deliver_id.trim() };
    }
  }

  let branchId = null;
  if (body.branch_id !== undefined && body.branch_id !== null && body.branch_id !== '') {
    branchId = parsePositiveInt(body.branch_id);
    if (!branchId) {
      return res.status(400).json({ error: 'Invalid branch_id. Expected a positive integer.' });
    }
  }

  const hasLocation = body.lat !== undefined || body.lng !== undefined;
  if (hasLocation && !isValidLatLng(body.lat, body.lng)) {
    return res.status(400).json({ error: 'Invalid lat/lng coordinates.' });
  }

  if (Object.keys(updates).length === 0 && !hasLocation) {
    return res.status(400).json({ error: 'No updatable fields provided.' });
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [existing] = await conn.query(
      'SELECT status_id FROM orders WHERE order_id = UUID_TO_BIN(?)',
      [orderId]
    );
    if (existing.length === 0) {
      await conn.rollback();
      return res.status(404).json({ error: 'Order not found. Please check your order ID.' });
    }

    if (Object.keys(updates).length > 0) {
      const { sql, params } = buildUpdateSet(updates);
      await conn.query(`UPDATE orders SET ${sql} WHERE order_id = UUID_TO_BIN(?)`, [
        ...params,
        orderId,
      ]);
    }

    if (newStatusId !== null && newStatusId !== existing[0].status_id) {
      await conn.query(insert_order_history, [orderId, newStatusId, branchId]);
    }

    if (hasLocation) {
      await conn.query(insert_order_location, [orderId, Number(body.lat), Number(body.lng)]);
    }

    await conn.commit();

    const [rows] = await pool.query(get_order_information_by_id, [orderId]);
    return res.json(rows[0]);
  } catch (err) {
    await conn.rollback();
    return handleDbError(res, err, 'Error while updating order.');
  } finally {
    conn.release();
  }
}

router.put('/:id', updateOrder);
router.patch('/:id', updateOrder);

router.delete('/:id', async (req, res) => {
  const orderId = req.params.id.trim();
  if (!isValidUuid(orderId)) {
    return res.status(400).json({ error: 'Invalid order_id format. Expected a UUID.' });
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    await conn.query(delete_order_history_by_order_id, [orderId]);
    await conn.query(delete_order_location_by_order_id, [orderId]);
    const [result] = await conn.query(delete_order_by_id, [orderId]);

    if (result.affectedRows === 0) {
      await conn.rollback();
      return res.status(404).json({ error: 'Order not found. Please check your order ID.' });
    }

    await conn.commit();
    return res.json({ message: 'Order deleted successfully.', order_id: orderId });
  } catch (err) {
    await conn.rollback();
    return handleDbError(res, err, 'Error while deleting order.');
  } finally {
    conn.release();
  }
});

module.exports = router;
