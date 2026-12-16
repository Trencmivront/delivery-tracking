const express = require("express");
const router = express.Router();
const pool = require('../db.js');
const {
  get_all_branches,
  get_branch_by_id,
} = require('./../query/get.js');
const { create_firm_branch } = require('./../query/post.js');
const { delete_branch_by_id } = require('./../query/delete.js');
const {
  parsePositiveInt,
  buildUpdateSet,
  handleDbError,
} = require('./utils.js');

router.get('/all', async (_req, res) => {
  try {
    const [response] = await pool.query(get_all_branches);
    return res.json(response);
  } catch (e) {
    return res.status(500).json({ error: 'Unknown error during fetching branches.' });
  }
});

router.get('/:id', async (req, res) => {
  const branchId = parsePositiveInt(req.params.id);
  if (!branchId) {
    return res.status(400).json({ error: 'Invalid branch_id. Expected a positive integer.' });
  }

  try {
    const [response] = await pool.query(get_branch_by_id, [branchId]);
    if (response.length === 0) {
      return res.status(404).json({ error: 'Branch not found.' });
    }
    return res.json(response[0]);
  } catch (e) {
    return res.status(500).json({ error: 'Unknown error during fetching branch.' });
  }
});

router.post('/', async (req, res) => {
  const body = req.body || {};
  const branchName = typeof body.branch_name === 'string' ? body.branch_name.trim() : '';
  const city = typeof body.city === 'string' ? body.city.trim() : '';
  const town = typeof body.town === 'string' ? body.town.trim() : '';

  if (!branchName || !city || !town) {
    return res.status(400).json({ error: 'branch_name, city, and town are required.' });
  }

  try {
    const [result] = await pool.query(create_firm_branch, [branchName, city, town]);
    const [rows] = await pool.query(get_branch_by_id, [result.insertId]);
    return res.status(201).json(rows[0]);
  } catch (err) {
    return handleDbError(res, err, 'Error while creating branch.');
  }
});

async function updateBranch(req, res) {
  const branchId = parsePositiveInt(req.params.id);
  if (!branchId) {
    return res.status(400).json({ error: 'Invalid branch_id. Expected a positive integer.' });
  }

  const body = req.body || {};
  const updates = {};

  for (const field of ['branch_name', 'city', 'town']) {
    if (body[field] !== undefined) {
      const val = typeof body[field] === 'string' ? body[field].trim() : '';
      if (!val) {
        return res.status(400).json({ error: `${field} cannot be empty.` });
      }
      updates[field] = val;
    }
  }

  if (Object.keys(updates).length === 0) {
    return res.status(400).json({ error: 'No updatable fields provided.' });
  }

  try {
    const { sql, params } = buildUpdateSet(updates);
    const [result] = await pool.query(
      `UPDATE firm_branches SET ${sql} WHERE branch_id = ?`,
      [...params, branchId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Branch not found.' });
    }

    const [rows] = await pool.query(get_branch_by_id, [branchId]);
    return res.json(rows[0]);
  } catch (err) {
    return handleDbError(res, err, 'Error while updating branch.');
  }
}

router.put('/:id', updateBranch);
router.patch('/:id', updateBranch);

router.delete('/:id', async (req, res) => {
  const branchId = parsePositiveInt(req.params.id);
  if (!branchId) {
    return res.status(400).json({ error: 'Invalid branch_id. Expected a positive integer.' });
  }

  try {
    const [result] = await pool.query(delete_branch_by_id, [branchId]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Branch not found.' });
    }

    return res.json({ message: 'Branch deleted successfully.', branch_id: branchId });
  } catch (err) {
    return handleDbError(res, err, 'Error while deleting branch.');
  }
});

module.exports = router;
