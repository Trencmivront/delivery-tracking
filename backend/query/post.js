const insert_order_status = `
  INSERT INTO order_statuses (status_id, label)
  VALUES (?, ?)
  ON DUPLICATE KEY UPDATE label = VALUES(label)
`;

const insert_deliver = `
  INSERT IGNORE INTO deliver (deliver_id, deliver_name, deliver_number)
  VALUES (UUID_TO_BIN(?), ?, ?)
`;

const insert_firm_branch = `
  INSERT INTO firm_branches (branch_id, branch_name, city, town)
  VALUES (?, ?, ?, ?)
  ON DUPLICATE KEY UPDATE
    branch_name = VALUES(branch_name),
    city = VALUES(city),
    town = VALUES(town)
`;

const insert_order = `
  INSERT IGNORE INTO orders
    (order_id, sender_name, receiver_name, receiver_phone, descrpt, weight_kg, status_id, deliver_id)
  VALUES
    (UUID_TO_BIN(?), ?, ?, ?, ?, ?, ?, UUID_TO_BIN(?))
`;

const insert_order_history = `
  INSERT INTO order_history (order_id, status_id, branch_id)
  VALUES (UUID_TO_BIN(?), ?, ?)
`;

const insert_deliver_location = `
  INSERT INTO deliver_location (deliver_id, step_index, lat, lng)
  VALUES (UUID_TO_BIN(?), ?, ?, ?)
  ON DUPLICATE KEY UPDATE
    step_index = VALUES(step_index),
    lat = VALUES(lat),
    lng = VALUES(lng)
`;

const insert_order_location = `
  INSERT INTO order_location (order_id, lat, lng)
  VALUES (UUID_TO_BIN(?), ?, ?)
  ON DUPLICATE KEY UPDATE
    lat = VALUES(lat),
    lng = VALUES(lng)
`;

const create_order = `
  INSERT INTO orders
    (order_id, sender_name, receiver_name, receiver_phone, descrpt, weight_kg, status_id, deliver_id)
  VALUES
    (UUID_TO_BIN(?), ?, ?, ?, ?, ?, ?, UUID_TO_BIN(?))
`;

const create_deliver = `
  INSERT INTO deliver (deliver_id, deliver_name, deliver_number)
  VALUES (UUID_TO_BIN(?), ?, ?)
`;

const create_order_status = `
  INSERT INTO order_statuses (label)
  VALUES (?)
`;

const create_firm_branch = `
  INSERT INTO firm_branches (branch_name, city, town)
  VALUES (?, ?, ?)
`;

module.exports = {
  insert_order_status,
  insert_deliver,
  insert_firm_branch,
  insert_order,
  insert_order_history,
  insert_deliver_location,
  insert_order_location,
  create_order,
  create_deliver,
  create_order_status,
  create_firm_branch,
};
