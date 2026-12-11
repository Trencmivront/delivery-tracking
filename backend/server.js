require('dotenv').config();
const express = require('express');
const http = require('http');
const WebSocket = require('ws');
const cors = require('cors');
const pool = require('./db');
const {
  get_deliver_waypoints_by_order_id,
  get_order_information_by_id,
  get_order_status_by_id,
  get_order_history_by_order_id,
  get_all_statuses,
} = require('./query/get.js');

const app = express();
app.use(cors());
app.use(express.json());

const httpServer = http.createServer(app);

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isValidUuid(value) {
  return typeof value === 'string' && UUID_REGEX.test(value);
}

function getStatusCode(statusId) {

  if (STATUS_CODE_BY_ID[statusId]) return STATUS_CODE_BY_ID[statusId];
  return label.toLowerCase().trim().replace(/\s+/g, '_');
}

// ─────────────────────────────────────────
// WebSocket Server
// ─────────────────────────────────────────
const wss = new WebSocket.Server({ server: httpServer });

// Active driver simulations: orderId -> { intervalId, stepIndex, waypoints, clients, status }
const simulations = {};

/**
 * Broadcast a message to all clients subscribed to an orderId.
 */
function broadcast(orderId, data) {
  const sim = simulations[orderId];
  if (!sim) return;
  const msg = JSON.stringify(data);
  sim.clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(msg);
    }
  });
}

/**
 * Start (or restart) the driver location simulation for a given order_id.
 */
async function startSimulation(orderId) {
  if (simulations[orderId]) return;

  try {
    const [rows] = await pool.query(get_deliver_waypoints_by_order_id, [orderId, orderId]);
    if (!rows.length) return;

    const [orderRows] = await pool.query(get_order_status_by_id, [orderId]);
    const status = getStatusCode(orderRows[0]?.status_id);

    let startStep = 0;
    if (status === 'delivered') startStep = rows.length - 1;
    if (status === 'pending' || status === 'in_warehouse') startStep = 0;
    if (status === 'in_transit') startStep = Math.floor(rows.length * 0.2);
    if (status === 'out_delivery') startStep = Math.floor(rows.length * 0.6);

    simulations[orderId] = {
      intervalId: null,
      stepIndex: startStep,
      waypoints: rows,
      clients: new Set(),
      status,
    };

    const sim = simulations[orderId];

    // Broadcast current position immediately
    broadcast(orderId, {
      type: 'location',
      orderId,
      orderCode: orderId,
      step: sim.stepIndex,
      total: sim.waypoints.length,
      lat: sim.waypoints[sim.stepIndex].lat,
      lng: sim.waypoints[sim.stepIndex].lng,
      label: sim.waypoints[sim.stepIndex].label,
      status: sim.status,
    });

    // Don't animate if delivered or no movement needed
    if (status === 'delivered' || status === 'pending' || status === 'in_warehouse') return;

    sim.intervalId = setInterval(() => {
      if (!simulations[orderId]) return;

      sim.stepIndex++;
      if (sim.stepIndex >= sim.waypoints.length) {
        sim.stepIndex = sim.waypoints.length - 1;
        clearInterval(sim.intervalId);
        sim.intervalId = null;
      }

      broadcast(orderId, {
        type: 'location',
        orderId,
        orderCode: orderId,
        step: sim.stepIndex,
        total: sim.waypoints.length,
        lat: sim.waypoints[sim.stepIndex].lat,
        lng: sim.waypoints[sim.stepIndex].lng,
        label: sim.waypoints[sim.stepIndex].label,
        status: sim.status,
      });
    }, 2000);
  } catch (err) {
    console.error('Simulation error:', err.message);
  }
}

wss.on('connection', (ws) => {
  let subscribedOrder = null;

  ws.on('message', async (raw) => {
    try {
      const msg = JSON.parse(raw);
      const requestedId = (msg.orderId || '').trim();

      if (msg.type === 'subscribe' && requestedId) {
        if (!isValidUuid(requestedId)) {
          ws.send(JSON.stringify({ type: 'error', message: 'Invalid order_id format.' }));
          return;
        }

        // Unsubscribe from previous order
        if (subscribedOrder && simulations[subscribedOrder]) {
          simulations[subscribedOrder].clients.delete(ws);
        }

        subscribedOrder = requestedId;

        if (!simulations[subscribedOrder]) {
          await startSimulation(subscribedOrder);
        }

        if (simulations[subscribedOrder]) {
          simulations[subscribedOrder].clients.add(ws);

          const sim = simulations[subscribedOrder];
          ws.send(
            JSON.stringify({
              type: 'init',
              orderId: subscribedOrder,
              orderCode: subscribedOrder,
              waypoints: sim.waypoints,
              step: sim.stepIndex,
              status: sim.status,
            })
          );

          ws.send(
            JSON.stringify({
              type: 'location',
              orderId: subscribedOrder,
              orderCode: subscribedOrder,
              step: sim.stepIndex,
              total: sim.waypoints.length,
              lat: sim.waypoints[sim.stepIndex].lat,
              lng: sim.waypoints[sim.stepIndex].lng,
              label: sim.waypoints[sim.stepIndex].label,
              status: sim.status,
            })
          );
        } else {
          ws.send(JSON.stringify({ type: 'error', message: 'Order not found or has no route.' }));
        }
      }
    } catch (e) {
      ws.send(JSON.stringify({ type: 'error', message: 'Invalid message format.' }));
    }
  });

  ws.on('close', () => {
    if (subscribedOrder && simulations[subscribedOrder]) {
      simulations[subscribedOrder].clients.delete(ws);
    }
  });
});

// ─────────────────────────────────────────
// REST API Routes
// ─────────────────────────────────────────
/**
 * GET /api/order/:id
 * Returns order details, status history, and deliverer route waypoints for an order_id (UUID).
 */
app.use("/api/deliver", require("./api/deliver.js"));
app.use("/api/order", require("./api/order.js"));
app.use("/api/statuses", require("./api/statuses.js"));
app.use("/api/history", require("./api/history.js"));

// app.get('/api/order/:id', async (req, res) => {
//   const orderId = req.params.id.trim();

//   // // check if the given id is valid uuid
//   // if (!isValidUuid(orderId)) {
//   //   return res.status(400).json({ error: 'Invalid order_id format. Expected a UUID.' });
//   // }

//   // try {
//   //   const [orders] = await pool.query(get_order_information_by_id, [orderId]);

//   //   if (!orders.length) {
//   //     return res.status(404).json({ error: 'Order not found. Please check your order ID.' });
//   //   }

//   //   const row = orders[0];
//   //   const order = {
//   //     ...row,
//   //     order_code: row.order_id,
//   //     description: row.descrpt,
//   //     status_code: getStatusCode(row.status_id),
//   //   };

//     // const [waypoints] = await pool.query(get_deliver_waypoints_by_order_id, [orderId, orderId]);

//     // const [historyRows] = await pool.query(get_order_history_by_order_id, [orderId]);
//     // const history = historyRows.map((h) => ({
//     //   ...h,
//     //   status_code: getStatusCode(h.status_id),
//     //   note: h.branch_name ? `${h.branch_name} (${h.city}, ${h.town})` : null,
//     //   changed_at: h.created_at,
//     // }));

//     // const [statusRows] = await pool.query(get_all_statuses);
//     // const allStatuses = statusRows.map((s) => ({
//     //   ...s,
//     //   code: getStatusCode(s.status_id),
//     //   sort_order: s.status_id,
//     // }));

//     return res.json({ order, waypoints, history, allStatuses });
//   } catch (err) {
//     console.error('DB error:', err.message);
//     return res.status(500).json({ error: 'Internal server error.' });
//   }
// });

// /**
//  * GET /api/statuses
//  * Returns all available order statuses.
//  */
// app.get('/api/statuses', async (_req, res) => {
//   try {
//     const [rows] = await pool.query(get_all_statuses);
//     const statuses = rows.map((s) => ({
//       ...s,
//       code: getStatusCode(s.status_id),
//       sort_order: s.status_id,
//     }));
//     return res.json(statuses);
//   } catch (err) {
//     console.error('DB error:', err.message);
//     return res.status(500).json({ error: 'Internal server error.' });
//   }
// });

/**
 * Health check
 */
app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));

// ─────────────────────────────────────────
// Start
// ─────────────────────────────────────────
const PORT = process.env.PORT || 4000;
httpServer.listen(PORT, () => {
  console.log(`Delivery Tracking Server running on http://localhost:${PORT}`);
  console.log(`WebSocket available on ws://localhost:${PORT}`);
});