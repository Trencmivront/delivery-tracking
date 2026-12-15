const express = require('express');
const jwt = require('jsonwebtoken');
const pool = require('../db.js');
const { get_order_information_by_id } = require('../query/get.js');

const router = express.Router();

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isValidUuid(value) {
  return typeof value === 'string' && UUID_REGEX.test(value);
}

/**
 * POST /api/auth/token
 * Issues a signed JWT containing order_id, deliver_id, and role claims.
 */
router.post('/token', async (req, res) => {
  const secret = process.env.SECRET_KEY;
  if (!secret) {
    return res.status(500).json({ error: 'Server SECRET_KEY is not configured.' });
  }

  const orderId = (req.body?.orderId || '').trim();
  if (!isValidUuid(orderId)) {
    return res.status(400).json({ error: 'Invalid order_id format. Expected a UUID.' });
  }

  try {
    const [rows] = await pool.query(get_order_information_by_id, [orderId]);
    if (!rows.length) {
      return res.status(404).json({ error: 'Order not found. Please check your order ID.' });
    }

    const order = rows[0];
    const payload = {
      order_id: order.order_id,
      deliver_id: order.deliver_id || null,
      role: 'customer',
    };

    const token = jwt.sign(payload, secret, { expiresIn: '1h' });
    return res.json({ token });
  } catch (err) {
    console.error('Auth token error:', err.message);
    return res.status(500).json({ error: 'Failed to issue authentication token.' });
  }
});

module.exports = router;
