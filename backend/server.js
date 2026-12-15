require('dotenv').config();
const express = require('express');
const http = require('http');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

const httpServer = http.createServer(app);

// ─────────────────────────────────────────
// REST API Routes
// ─────────────────────────────────────────
/**
 * GET /api/order/:id
 * Returns order details, status history, and deliverer route waypoints for an order_id (UUID).
 */
app.use("/api/auth", require("./api/auth.js"));
app.use("/api/deliver", require("./api/deliver.js"));
app.use("/api/order", require("./api/order.js"));
app.use("/api/statuses", require("./api/statuses.js"));
app.use("/api/history", require("./api/history.js"));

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