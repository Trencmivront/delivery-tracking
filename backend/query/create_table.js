export const create_database = (dbName) => `CREATE DATABASE IF NOT EXISTS \`${dbName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`;

export const use_database = (dbName) => `USE \`${dbName}\``;

export const create_delivery_statuses_table = `
      CREATE TABLE IF NOT EXISTS delivery_statuses (
        id         INT         PRIMARY KEY AUTO_INCREMENT,
        code       VARCHAR(30) NOT NULL UNIQUE,
        label      VARCHAR(60) NOT NULL,
        sort_order INT         NOT NULL DEFAULT 0
      )
    `;

export const create_orders_table = `
      CREATE TABLE IF NOT EXISTS orders (
        id             INT           PRIMARY KEY AUTO_INCREMENT,
        order_code     VARCHAR(20)   NOT NULL UNIQUE,
        sender_name    VARCHAR(100)  NOT NULL,
        receiver_name  VARCHAR(100)  NOT NULL,
        receiver_phone VARCHAR(20),
        description    VARCHAR(255),
        weight_kg      DECIMAL(8,2),
        status_code    VARCHAR(30)   NOT NULL DEFAULT 'pending',
        created_at     DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at     DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (status_code) REFERENCES delivery_statuses(code)
      )
    `;

export const create_route_waypoints_table = `
      CREATE TABLE IF NOT EXISTS route_waypoints (
        id         INT           PRIMARY KEY AUTO_INCREMENT,
        order_id   INT           NOT NULL,
        step_index INT           NOT NULL,
        lat        DECIMAL(10,7) NOT NULL,
        lng        DECIMAL(10,7) NOT NULL,
        label      VARCHAR(100),
        FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
      )
    `;

export const create_status_history_table = `
      CREATE TABLE IF NOT EXISTS status_history (
        id          INT         PRIMARY KEY AUTO_INCREMENT,
        order_id    INT         NOT NULL,
        status_code VARCHAR(30) NOT NULL,
        note        VARCHAR(255),
        changed_at  DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (order_id)    REFERENCES orders(id) ON DELETE CASCADE,
        FOREIGN KEY (status_code) REFERENCES delivery_statuses(code)
      )
    `;
