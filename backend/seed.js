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

require('dotenv').config();
const mysql = require('mysql2/promise');

const {
  statuses,
  firmBranches,
  delivers,
  sampleOrders,
} = require('./query/samples.js');
const {
  create_database,
  use_database,
  create_order_statuses_table,
  create_deliver_table,
  create_firm_branches_table,
  create_orders_table,
  create_order_history_table,
  create_deliver_location_table,
  create_order_location_table,
} = require('./query/create_table.js');
const {
  insert_order_status,
  insert_deliver,
  insert_firm_branch,
  insert_order,
  insert_order_history,
  insert_deliver_location,
  insert_order_location,
} = require('./query/post.js');
const {
  set_foreign_key_checks,
  truncate_order_location,
  truncate_deliver_location,
  truncate_order_history,
  truncate_orders,
  truncate_firm_branches,
  truncate_deliver,
  truncate_order_statuses,
} = require('./query/delete.js');

const DB_CONFIG = {
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
};

const DB_NAME = process.env.DB_NAME || 'delivery_tracking';

async function run() {
  let conn;
  try {
    conn = await mysql.createConnection(DB_CONFIG);
    console.info('Connected to MySQL');

    // Create and select database
    await conn.query(create_database(DB_NAME));
    await conn.query(use_database(DB_NAME));
    console.info(`Database \`${DB_NAME}\` ready`);

    // Create tables in foreign-key dependency order
    await conn.query(create_order_statuses_table);
    await conn.query(create_deliver_table);
    await conn.query(create_firm_branches_table);
    await conn.query(create_orders_table);
    await conn.query(create_order_history_table);
    await conn.query(create_deliver_location_table);
    await conn.query(create_order_location_table);
    console.info('Tables created');

    // Clear existing data before seeding
    await conn.query(set_foreign_key_checks(0));
    await conn.query(truncate_order_location);
    await conn.query(truncate_deliver_location);
    await conn.query(truncate_order_history);
    await conn.query(truncate_orders);
    await conn.query(truncate_firm_branches);
    await conn.query(truncate_deliver);
    await conn.query(truncate_order_statuses);
    await conn.query(set_foreign_key_checks(1));
    console.info('Existing data cleared');

    // Seed order statuses
    for (const [status_id, label] of statuses) {
      await conn.query(insert_order_status, [status_id, label]);
    }
    console.info('Order statuses seeded');

    // Seed firm branches
    for (const [branch_id, branch_name, city, town] of firmBranches) {
      await conn.query(insert_firm_branch, [branch_id, branch_name, city, town]);
    }
    console.info('Firm branches seeded');

    // Seed delivers and their current locations
    for (const d of delivers) {
      await conn.query(insert_deliver, [d.deliver_id, d.deliver_name, d.deliver_number]);
      await conn.query(insert_deliver_location, [
        d.deliver_id,
        d.location.step_index,
        d.location.lat,
        d.location.lng,
      ]);
    }
    console.info('Delivers and deliver locations seeded');

    // Seed orders, order locations, and order history
    const statusLabelById = Object.fromEntries(statuses);
    for (const o of sampleOrders) {
      await conn.query(insert_order, [
        o.order_id,
        o.sender_name,
        o.receiver_name,
        o.receiver_phone,
        o.descrpt,
        o.weight_kg,
        o.status_id,
        o.deliver_id,
      ]);

      await conn.query(insert_order_location, [
        o.order_id,
        o.location.lat,
        o.location.lng,
      ]);

      for (const [status_id, branch_id] of o.history) {
        await conn.query(insert_order_history, [o.order_id, status_id, branch_id]);
      }

      console.info(`Seeded order ${o.order_id} (${statusLabelById[o.status_id]})`);
    }

    console.info('\nDatabase setup complete!');
    console.info('Sample order IDs:');
    sampleOrders.forEach((o) =>
      console.info(`   • ${o.order_id}  → ${statusLabelById[o.status_id]}`)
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
