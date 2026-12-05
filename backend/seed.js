#!/usr/bin/env node
/**
 * seed.js – Initializes the delivery_tracking database and seeds sample data.
 *
 * Usage:
 *   node seed.js
 *
 * Reads DB credentials from .env (DB_HOST, DB_USER, DB_PASSWORD, DB_NAME).
 * Run this ONCE after starting MySQL.
 */

import { sampleOrders, statuses } from './query/samples.js';
import {
  create_database,
  use_database,
  create_delivery_statuses_table,
  create_orders_table,
  create_route_waypoints_table,
  create_status_history_table,
} from './query/create_table.js';
import {
  insert_delivery_status,
  insert_order,
  insert_route_waypoint,
  insert_status_history,
} from './query/post.js';
import {
  set_foreign_key_checks,
  truncate_status_history,
  truncate_route_waypoints,
  truncate_orders,
} from './query/delete.js';
import { get_order_id_by_code } from './query/get.js';
require('dotenv').config();
const mysql = require('mysql2/promise');

const DB_CONFIG = {
  host:     process.env.DB_HOST     || 'localhost',
  user:     process.env.DB_USER     || 'root',
  password: process.env.DB_PASSWORD || '',
};

const DB_NAME = process.env.DB_NAME || 'delivery_tracking';

async function run() {
  let conn;
  try {
    conn = await mysql.createConnection(DB_CONFIG);
    console.info('Connected to MySQL');

    // Create database
    await conn.query(create_database(DB_NAME));
    await conn.query(use_database(DB_NAME));
    console.info(`Database \`${DB_NAME}\` ready`);

    // Statuses
    await conn.query(create_delivery_statuses_table);


    for (const [code, label, sort_order] of statuses) {
      await conn.query(insert_delivery_status, [code, label, sort_order]);
    }
    console.info('Delivery statuses seeded');

    // Orders
    await conn.query(create_orders_table);

    // Route waypoints
    await conn.query(create_route_waypoints_table);

    // Status history
    await conn.query(create_status_history_table);
    console.info('Tables created');

    // Clear existing data before seeding
    await conn.query(set_foreign_key_checks(0));
    await conn.query(truncate_status_history);
    await conn.query(truncate_route_waypoints);
    await conn.query(truncate_orders);
    await conn.query(set_foreign_key_checks(1));
    console.info('Existing order data cleared');



    for (const o of sampleOrders) {
      // Insert order
      await conn.query(
        insert_order,
        [o.order_code, o.sender_name, o.receiver_name, o.receiver_phone,
         o.description, o.weight_kg, o.status_code]
      );

      const [[{ id }]] = await conn.query(get_order_id_by_code, [o.order_code]);

      // Waypoints
      for (const [step_index, lat, lng, label] of o.waypoints) {
        await conn.query(insert_route_waypoint, [id, step_index, lat, lng, label]);
      }

      // History
      for (const [status_code, note] of o.history) {
        await conn.query(insert_status_history, [id, status_code, note]);
      }

      console.info(`Seeded order ${o.order_code} (${o.status_code})`);
    }

    console.info('\nDatabase setup complete!');
    console.info('Sample order codes:');
    sampleOrders.forEach((o) =>
      console.info(`   • ${o.order_code}  → ${o.status_code}`)
    );

  } catch (err) {
    console.error('\nSetup failed:', err.message);
    if (err.code === 'ER_ACCESS_DENIED_ERROR') {
      console.error('→ Check DB_USER and DB_PASSWORD in backend/.env');
    }
    if (err.code === 'ECONNREFUSED' || err.code === 'ENOENT') {
      console.error('→ MySQL is not running. Start it with: sudo service mysql start');
    }
    process.exit(1);
  } finally {
    if (conn) await conn.end();
  }
}

run();
