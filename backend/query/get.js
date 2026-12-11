/**
 * Fetches all route waypoints for an order's assigned deliverer:
 * starts with the deliverer's current location (deliver_location),
 * followed by the destination points (order_location) of all orders
 * assigned to that deliverer (or just the order's own location if unassigned).
 */
const get_deliver_waypoints_by_order_id = `
  SELECT ol.order_id, ol.lat, ol.lng
  FROM orders AS o
  JOIN order_location AS ol
    ON ol.order_id = o.order_id
  WHERE o.deliver_id = UUID_TO_BIN(?)
    AND EXISTS (
      SELECT 1
      FROM orders AS target
      WHERE target.order_id = UUID_TO_BIN(?)
        AND target.deliver_id = o.deliver_id
    )
  ORDER BY o.created_at ASC, o.order_id ASC
`;


/**
 * Get status_id and label of an order by order_id (UUID string).
 */
const get_order_status_by_id = `
  SELECT o.status_id, os.label AS status_label
    FROM orders o
    JOIN order_statuses os ON os.status_id = o.status_id
   WHERE o.order_id = UUID_TO_BIN(?)
`;

/**
 * Get full order details by order_id (UUID string).
 */
const get_order_information_by_id = `
  SELECT BIN_TO_UUID(o.order_id) AS order_id,
         o.sender_name,
         o.receiver_name,
         o.receiver_phone,
         o.descrpt,
         o.weight_kg,
         o.status_id,
         os.label AS status_label,
         BIN_TO_UUID(o.deliver_id) AS deliver_id,
         d.deliver_name,
         d.deliver_number,
         o.created_at,
         o.updated_at
    FROM orders o
    JOIN order_statuses os ON os.status_id = o.status_id
    LEFT JOIN deliver d ON d.deliver_id = o.deliver_id
   WHERE o.order_id = UUID_TO_BIN(?)
`;

/**
 * Get status history for an order by order_id (UUID string).
 */
const get_order_history_by_order_id = `
  SELECT oh.history_id,
         oh.status_id,
         os.label AS status_label,
         oh.branch_id,
         fb.branch_name,
         fb.city,
         fb.town,
         oh.created_at
    FROM order_history oh
    JOIN order_statuses os ON os.status_id = oh.status_id
    LEFT JOIN firm_branches fb ON fb.branch_id = oh.branch_id
   WHERE oh.order_id = UUID_TO_BIN(?)
   ORDER BY oh.created_at ASC, oh.history_id ASC
`;

const get_all_statuses = `
  SELECT status_id, label
    FROM order_statuses
   ORDER BY status_id ASC
`;

const get_deliver_location_by_id = `
  SELECT BIN_TO_UUID(deliver_id) AS deliver_id, step_index, lat, lng
    FROM deliver_location
   WHERE deliver_id = UUID_TO_BIN(?)
`;

module.exports = {
  get_deliver_waypoints_by_order_id,
  get_order_status_by_id,
  get_order_information_by_id,
  get_order_history_by_order_id,
  get_all_statuses,
  get_deliver_location_by_id,
};
