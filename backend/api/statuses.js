const express = require("express");
const router = express.Router();
const pool = require('../db.js');
const {
  get_all_statuses,
  get_status_by_id,
} = require('./../query/get.js');
const {
  create_order_status,
  insert_order_status,
} = require('./../query/post.js');
const { delete_status_by_id } = require('./../query/delete.js');
const {
  parsePositiveInt,
  handleDbError,
} = require('./utils.js');

router.get('/all', async (_req, res) => {
  try {
    const [response] = await pool.query(get_all_statuses);

    if (response.length === 0) {
      return res.status(404).json({ error: 'Status list not found.' });
    }

    return res.json(response);
  } catch (e) {
    return res.status(500).json({ error: 'Unknown error during fetching statuses.' });
  }
});

router.get('/:id', async (req, res) => {
  const statusId = parsePositiveInt(req.params.id);
  if (!statusId) {
    return res.status(400).json({ error: 'Invalid status_id. Expected a positive integer.' });
  }

  try {
    const [response] = await pool.query(get_status_by_id, [statusId]);
    if (response.length === 0) {
      return res.status(404).json({ error: 'Status not found.' });
    }
    return res.json(response[0]);
  } catch (e) {
    return res.status(500).json({ error: 'Unknown error during fetching status.' });
  }
});

router.post('/', async (req, res) => {
  const body = req.body || {};
  const label = typeof body.label === 'string' ? body.label.trim() : '';

  if (!label) {
    return res.status(400).json({ error: 'label is required.' });
  }

  try {
    let statusId;
    if (body.status_id !== undefined) {
      statusId = parsePositiveInt(body.status_id);
      if (!statusId) {
        return res.status(400).json({ error: 'Invalid status_id. Expected a positive integer.' });
      }
      await pool.query(insert_order_status, [statusId, label]);
    } else {
      const [result] = await pool.query(create_order_status, [label]);
      statusId = result.insertId;
    }

    const [rows] = await pool.query(get_status_by_id, [statusId]);
    return res.status(201).json(rows[0]);
  } catch (err) {
    return handleDbError(res, err, 'Error while creating status.');
  }
});

async function updateStatus(req, res) {
  const statusId = parsePositiveInt(req.params.id);
  if (!statusId) {
    return res.status(400).json({ error: 'Invalid status_id. Expected a positive integer.' });
  }

  const body = req.body || {};
  const label = typeof body.label === 'string' ? body.label.trim() : '';
  if (!label) {
    return res.status(400).json({ error: 'label is required.' });
  }

  try {
    const [result] = await pool.query(
      'UPDATE order_statuses SET label = ? WHERE status_id = ?',
      [label, statusId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Status not found.' });
    }

    const [rows] = await pool.query(get_status_by_id, [statusId]);
    return res.json(rows[0]);
  } catch (err) {
    return handleDbError(res, err, 'Error while updating status.');
  }
}

router.put('/:id', updateStatus);
router.patch('/:id', updateStatus);

router.delete('/:id', async (req, res) => {
  const statusId = parsePositiveInt(req.params.id);
  if (!statusId) {
    return res.status(400).json({ error: 'Invalid status_id. Expected a positive integer.' });
  }

  try {
    const [result] = await pool.query(delete_status_by_id, [statusId]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Status not found.' });
    }

    return res.json({ message: 'Status deleted successfully.', status_id: statusId });
  } catch (err) {
    return handleDbError(res, err, 'Error while deleting status.');
  }
});

module.exports = router;
