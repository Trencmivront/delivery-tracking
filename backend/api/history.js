const express = require("express");
const router = express.Router();
const pool = require('../db.js');
const {
  get_order_history_by_order_id,
  get_history_by_id,
} = require('./../query/get.js');
const { insert_order_history } = require('./../query/post.js');
const { delete_order_history_by_id } = require('./../query/delete.js');
const {
  isValidUuid,
  parsePositiveInt,
  buildUpdateSet,
  handleDbError,
} = require('./utils.js');

router.get("/:id", async (req, res) => {
  const orderId = req.params.id.trim();

  if (!isValidUuid(orderId)) {
    return res.status(400).json({ error: 'Invalid order_id format. Expected a UUID.' });
  }

  try {
    const [response] = await pool.query(get_order_history_by_order_id, [orderId]);

    if (response.length === 0) {
      return res.status(404).json({ error: `Order not found for the id= ${orderId}.` });
    }

    return res.json(response);
  } catch (e) {
    return res.status(500).json({ error: `Unknown error during fetching order history for id= ${orderId}.` });
  }
});

router.post('/', async (req, res) => {
  const body = req.body || {};

  if (!isValidUuid(body.order_id)) {
    return res.status(400).json({ error: 'Invalid order_id format. Expected a UUID.' });
  }
  const orderId = body.order_id.trim();

  const statusId = parsePositiveInt(body.status_id);
  if (!statusId) {
    return res.status(400).json({ error: 'Invalid status_id. Expected a positive integer.' });
  }

  let branchId = null;
  if (body.branch_id !== undefined && body.branch_id !== null && body.branch_id !== '') {
    branchId = parsePositiveInt(body.branch_id);
    if (!branchId) {
      return res.status(400).json({ error: 'Invalid branch_id. Expected a positive integer.' });
    }
  }

  try {
    const [result] = await pool.query(insert_order_history, [orderId, statusId, branchId]);
    const [rows] = await pool.query(get_history_by_id, [result.insertId]);
    return res.status(201).json(rows[0]);
  } catch (err) {
    return handleDbError(res, err, 'Error while creating order history entry.');
  }
});

async function updateHistory(req, res) {
  const historyId = parsePositiveInt(req.params.historyId);
  if (!historyId) {
    return res.status(400).json({ error: 'Invalid history_id. Expected a positive integer.' });
  }

  const body = req.body || {};
  const updates = {};

  if (body.order_id !== undefined) {
    if (!isValidUuid(body.order_id)) {
      return res.status(400).json({ error: 'Invalid order_id format. Expected a UUID.' });
    }
    updates.order_id = { raw: 'UUID_TO_BIN(?)', param: body.order_id.trim() };
  }

  if (body.status_id !== undefined) {
    const statusId = parsePositiveInt(body.status_id);
    if (!statusId) {
      return res.status(400).json({ error: 'Invalid status_id. Expected a positive integer.' });
    }
    updates.status_id = statusId;
  }

  if (body.branch_id !== undefined) {
    if (body.branch_id === null || body.branch_id === '') {
      updates.branch_id = null;
    } else {
      const branchId = parsePositiveInt(body.branch_id);
      if (!branchId) {
        return res.status(400).json({ error: 'Invalid branch_id. Expected a positive integer.' });
      }
      updates.branch_id = branchId;
    }
  }

  if (Object.keys(updates).length === 0) {
    return res.status(400).json({ error: 'No updatable fields provided.' });
  }

  try {
    const { sql, params } = buildUpdateSet(updates);
    const [result] = await pool.query(
      `UPDATE order_history SET ${sql} WHERE history_id = ?`,
      [...params, historyId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Order history entry not found.' });
    }

    const [rows] = await pool.query(get_history_by_id, [historyId]);
    return res.json(rows[0]);
  } catch (err) {
    return handleDbError(res, err, 'Error while updating order history entry.');
  }
}

router.put('/:historyId', updateHistory);
router.patch('/:historyId', updateHistory);

router.delete('/:historyId', async (req, res) => {
  const historyId = parsePositiveInt(req.params.historyId);
  if (!historyId) {
    return res.status(400).json({ error: 'Invalid history_id. Expected a positive integer.' });
  }

  try {
    const [result] = await pool.query(delete_order_history_by_id, [historyId]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Order history entry not found.' });
    }

    return res.json({ message: 'Order history entry deleted successfully.', history_id: historyId });
  } catch (err) {
    return handleDbError(res, err, 'Error while deleting order history entry.');
  }
});

module.exports = router;
