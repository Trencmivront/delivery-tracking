const set_foreign_key_checks = (value) => `SET FOREIGN_KEY_CHECKS = ${value}`;

const truncate_order_location = `TRUNCATE TABLE order_location`;

const truncate_deliver_location = `TRUNCATE TABLE deliver_location`;

const truncate_order_history = `TRUNCATE TABLE order_history`;

const truncate_orders = `TRUNCATE TABLE orders`;

const truncate_firm_branches = `TRUNCATE TABLE firm_branches`;

const truncate_deliver = `TRUNCATE TABLE deliver`;

const truncate_order_statuses = `TRUNCATE TABLE order_statuses`;

const delete_order_history_by_order_id = `DELETE FROM order_history WHERE order_id = UUID_TO_BIN(?)`;

const delete_order_location_by_order_id = `DELETE FROM order_location WHERE order_id = UUID_TO_BIN(?)`;

const delete_order_by_id = `DELETE FROM orders WHERE order_id = UUID_TO_BIN(?)`;

const delete_deliver_location_by_id = `DELETE FROM deliver_location WHERE deliver_id = UUID_TO_BIN(?)`;

const unassign_orders_by_deliver_id = `UPDATE orders SET deliver_id = NULL WHERE deliver_id = UUID_TO_BIN(?)`;

const delete_deliver_by_id = `DELETE FROM deliver WHERE deliver_id = UUID_TO_BIN(?)`;

const delete_order_history_by_id = `DELETE FROM order_history WHERE history_id = ?`;

const delete_status_by_id = `DELETE FROM order_statuses WHERE status_id = ?`;

const delete_branch_by_id = `DELETE FROM firm_branches WHERE branch_id = ?`;

module.exports = {
  set_foreign_key_checks,
  truncate_order_location,
  truncate_deliver_location,
  truncate_order_history,
  truncate_orders,
  truncate_firm_branches,
  truncate_deliver,
  truncate_order_statuses,
  delete_order_history_by_order_id,
  delete_order_location_by_order_id,
  delete_order_by_id,
  delete_deliver_location_by_id,
  unassign_orders_by_deliver_id,
  delete_deliver_by_id,
  delete_order_history_by_id,
  delete_status_by_id,
  delete_branch_by_id,
};
