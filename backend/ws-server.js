require('dotenv').config();
const WebSocket = require('ws');
const pool = require('./db');
const {
  get_order_information_by_id,
  get_deliver_waypoints_by_order_id,
  get_deliver_location_by_id,
} = require('./query/get.js');

const WS_PORT = process.env.WS_PORT || 4001;

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isValidUuid(value) {
  return typeof value === 'string' && UUID_REGEX.test(value);
}

async function fetchOrderPayload(orderId) {
  const [orderRows] = await pool.query(get_order_information_by_id, [orderId]);
  if (!orderRows.length) {
    return null;
  }

  const order = orderRows[0];
  const isStationary =
    order.status_label === 'Pending' || order.status_label === 'In Warehouse';
  let waypoints = [];
  let deliverPosition = null;

  if (order.deliver_id) {
    const [waypointRows] = await pool.query(get_deliver_waypoints_by_order_id, [
      order.deliver_id,
      orderId,
    ]);
    waypoints = waypointRows;

    if (!isStationary) {
      const [locRows] = await pool.query(get_deliver_location_by_id, [order.deliver_id]);
      deliverPosition = locRows[0] || null;
    }
  }

  return { order, waypoints, deliverPosition };
}

// ─────────────────────────────────────────
// WebSocket Server
// ─────────────────────────────────────────
const wss = new WebSocket.Server({ port: WS_PORT });
console.log(`WebSocket server running on ws://localhost:${WS_PORT}`);

wss.on('connection', (ws) => {
  ws.on('message', async (raw) => {
    try {
      const msg = JSON.parse(raw);
      const requestedId = (msg.orderId || '').trim();

      if ((msg.type === 'subscribe' || msg.type === 'fetch') && requestedId) {
        if (!isValidUuid(requestedId)) {
          ws.send(JSON.stringify({ type: 'error', message: 'Invalid order_id format.' }));
          return;
        }

        const payload = await fetchOrderPayload(requestedId);
        if (!payload) {
          ws.send(JSON.stringify({ type: 'error', message: 'Order not found.' }));
          return;
        }

        ws.send(
          JSON.stringify({
            type: 'order_data',
            ...payload,
          })
        );
      }
    } catch (e) {
      console.error('WebSocket error:', e.message);
      ws.send(JSON.stringify({ type: 'error', message: 'Failed to fetch order data.' }));
    }
  });
});
