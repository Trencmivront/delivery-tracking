const set_foreign_key_checks = (value) => `SET FOREIGN_KEY_CHECKS = ${value}`;

const truncate_order_location = `TRUNCATE TABLE order_location`;

const truncate_deliver_location = `TRUNCATE TABLE deliver_location`;

const truncate_order_history = `TRUNCATE TABLE order_history`;

const truncate_orders = `TRUNCATE TABLE orders`;

const truncate_firm_branches = `TRUNCATE TABLE firm_branches`;

const truncate_deliver = `TRUNCATE TABLE deliver`;

const truncate_order_statuses = `TRUNCATE TABLE order_statuses`;

module.exports = {
  set_foreign_key_checks,
  truncate_order_location,
  truncate_deliver_location,
  truncate_order_history,
  truncate_orders,
  truncate_firm_branches,
  truncate_deliver,
  truncate_order_statuses,
};
