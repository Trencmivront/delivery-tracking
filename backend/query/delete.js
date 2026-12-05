export const set_foreign_key_checks = (value) => `SET FOREIGN_KEY_CHECKS = ${value}`;

export const truncate_status_history = `TRUNCATE TABLE status_history`;

export const truncate_route_waypoints = `TRUNCATE TABLE route_waypoints`;

export const truncate_orders = `TRUNCATE TABLE orders`;
