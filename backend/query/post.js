export const insert_delivery_status = `INSERT IGNORE INTO delivery_statuses (code, label, sort_order) VALUES (?, ?, ?)`;

export const insert_order = `INSERT IGNORE INTO orders
          (order_code, sender_name, receiver_name, receiver_phone, description, weight_kg, status_code)
         VALUES (?, ?, ?, ?, ?, ?, ?)`;

export const insert_route_waypoint = `INSERT IGNORE INTO route_waypoints (order_id, step_index, lat, lng, label)
           VALUES (?, ?, ?, ?, ?)`;

export const insert_status_history = `INSERT INTO status_history (order_id, status_code, note) VALUES (?, ?, ?)`;
