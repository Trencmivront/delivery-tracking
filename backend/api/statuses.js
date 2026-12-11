const express = require("express");
const router = express.Router();
const pool = require('../db.js');
const {
  get_all_statuses,
} = require('./../query/get.js');

// get waypoints of a deliver containing the order
router.get('/all', async (req, res) => {

  try {
    const [response] = await pool.query(get_all_statuses);

    if (response.length === 0) {
      return res.status(404).json({ error: 'Status list not found.' });
    }

    return res.json(response);
    }catch (e){
        return res.status(500).json({error: 'Unknow error during fetching statuses.'});
    }
});

module.exports = router;