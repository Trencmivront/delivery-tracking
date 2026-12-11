const express = require("express");
const router = express.Router();
const pool = require('../db.js');
const {
  get_order_history_by_order_id
} = require('./../query/get.js');

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isValidUuid(value) {
  return typeof value === 'string' && UUID_REGEX.test(value);
}

router.get("/:id", async (req, res) => {

  const orderId = req.params.id.trim();

  // check if the given id is valid uuid
  if (!isValidUuid(orderId)) {
    return res.status(400).json({ error: 'Invalid order_id format. Expected a UUID.' });
  }

  try {
    const [response] = await pool.query(get_order_history_by_order_id, [orderId]);

    if (response.length === 0) {
      return res.status(404).json({ error: `Order not found for the id= ${orderId}.` });
    }

    return res.json(response);
  }catch (e){
    return res.status(500).json({error: `Unknow error during fetching order history for id= ${orderId}.`});
  }

});

module.exports = router;