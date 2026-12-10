const create_database = (dbName) =>
  `CREATE DATABASE IF NOT EXISTS \`${dbName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`;

const use_database = (dbName) => `USE \`${dbName}\``;

const create_order_statuses_table = `
  CREATE TABLE IF NOT EXISTS order_statuses (
    status_id INT PRIMARY KEY AUTO_INCREMENT,
    label VARCHAR(30) NOT NULL
  )
`;

const create_deliver_table = `
  CREATE TABLE IF NOT EXISTS deliver (
    deliver_id BINARY(16) PRIMARY KEY NOT NULL,
    deliver_name VARCHAR(100) NOT NULL,
    deliver_number VARCHAR(20) NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
  )
`;

const create_firm_branches_table = `
  CREATE TABLE IF NOT EXISTS firm_branches (
    branch_id INT PRIMARY KEY AUTO_INCREMENT,
    branch_name VARCHAR(100) NOT NULL,
    city VARCHAR(100) NOT NULL,
    town VARCHAR(100) NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
  )
`;

const create_orders_table = `
  CREATE TABLE IF NOT EXISTS orders (
    order_id BINARY(16) PRIMARY KEY NOT NULL,
    sender_name VARCHAR(100) NOT NULL,
    receiver_name VARCHAR(100) NOT NULL,
    receiver_phone VARCHAR(20),
    descrpt VARCHAR(255),
    weight_kg DECIMAL(8,2),
    status_id INT NOT NULL DEFAULT 1,
    deliver_id BINARY(16) NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (status_id) REFERENCES order_statuses(status_id),
    FOREIGN KEY (deliver_id) REFERENCES deliver(deliver_id)
  )
`;

const create_order_history_table = `
  CREATE TABLE IF NOT EXISTS order_history (
    history_id INT PRIMARY KEY AUTO_INCREMENT,
    order_id BINARY(16) NOT NULL,
    status_id INT NOT NULL,
    branch_id INT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (order_id) REFERENCES orders(order_id),
    FOREIGN KEY (status_id) REFERENCES order_statuses(status_id),
    FOREIGN KEY (branch_id) REFERENCES firm_branches(branch_id)
  )
`;

const create_deliver_location_table = `
  CREATE TABLE IF NOT EXISTS deliver_location (
    deliver_id BINARY(16) PRIMARY KEY NOT NULL,
    step_index INT NOT NULL DEFAULT 0,
    lat DECIMAL(9,6) NOT NULL,
    lng DECIMAL(9,6) NOT NULL,
    FOREIGN KEY (deliver_id) REFERENCES deliver(deliver_id)
  )
`;

const create_order_location_table = `
  CREATE TABLE IF NOT EXISTS order_location (
    order_id BINARY(16) PRIMARY KEY NOT NULL,
    lat DECIMAL(9,6) NOT NULL,
    lng DECIMAL(9,6) NOT NULL,
    FOREIGN KEY (order_id) REFERENCES orders(order_id)
  )
`;

module.exports = {
  create_database,
  use_database,
  create_order_statuses_table,
  create_deliver_table,
  create_firm_branches_table,
  create_orders_table,
  create_order_history_table,
  create_deliver_location_table,
  create_order_location_table,
};
