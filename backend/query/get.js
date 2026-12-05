/**
 * Takes `order_code` parameter during usage.
 * 
 * **Returns:** Latitude, langitude (some coordinational stuff), label and step_index of the each point of driver path.
 */
export const get_driver_location_by_code = `SELECT rw.lat, rw.lng, rw.label, rw.step_index
         FROM orders o
         JOIN route_waypoints rw ON rw.order_id = o.id
        WHERE o.order_code = ?
        ORDER BY rw.step_index ASC`;

/** 
 * Get status code of order by `order_id`
 * 
 * **Returns:** Status code of the order?
*/
export const get_order_status_by_code = `SELECT status_code FROM orders WHERE order_code = ?`;

export const get_order_information_by_code = `SELECT o.id, o.order_code, o.sender_name, o.receiver_name,
              o.receiver_phone, o.description, o.weight_kg,
              o.status_code, ds.label AS status_label,
              o.created_at, o.updated_at
         FROM orders o
         JOIN delivery_statuses ds ON ds.code = o.status_code
        WHERE o.order_code = ?`;

export const get_route_waypoints_by_order_id = `SELECT step_index, lat, lng, label
         FROM route_waypoints
        WHERE order_id = ?
        ORDER BY step_index ASC`;

export const get_status_history_by_order_id = `SELECT sh.status_code, ds.label AS status_label, sh.note, sh.changed_at
         FROM status_history sh
         JOIN delivery_statuses ds ON ds.code = sh.status_code
        WHERE sh.order_id = ?
        ORDER BY sh.changed_at ASC`;

export const get_all_statuses = `SELECT code, label, sort_order FROM delivery_statuses ORDER BY sort_order ASC`;

export const get_all_delivery_statuses = `SELECT * FROM delivery_statuses ORDER BY sort_order`;

export const get_order_id_by_code = `SELECT id FROM orders WHERE order_code = ?`;

