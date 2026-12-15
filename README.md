# Delivery Tracking System

Real-time cargo and delivery tracking application built with React, Leaflet/OSRM, Express, WebSockets (`ws`), and MySQL.

## Architecture

| Service / Process | Port | Description |
| --- | --- | --- |
| **Frontend** (`frontend/`) | `3000` | React SPA (`react-leaflet` + OpenStreetMap + OSRM routing) served via `serve -s build -l 3000`. |
| **HTTP API** (`backend/server.js`) | `4000` | Express REST API for authentication, order details, history, statuses, and waypoints. |
| **WebSocket Server** (`backend/ws-server.js`) | `4001` | Standalone `ws` server that returns live order, waypoint, and deliverer position data on client `subscribe` / `fetch` requests. |
| **Fake GPS Publisher** (`backend/fake-deliver-gps.js`) | — | Background worker that updates `deliver_location` in MySQL every 5 seconds along OSRM road coordinates for active (`In Transit`, `Out for Delivery`) orders. |
| **MySQL** (`db`) | `3306` | MySQL 8.0 database (`delivery_tracking`), initialized and seeded by `backend/seed.js`. |

In Docker (`backend/Dockerfile`), the backend runs `server.js`, `ws-server.js`, and `fake-deliver-gps.js` together using `concurrently` (`npm run dev`).

---

## Getting Started

### Prerequisites

- Docker & Docker Compose
- A `backend/.env` file containing your MySQL credentials and JWT secret:

```env
MYSQL_ROOT_PASSWORD=your_root_password
MYSQL_DATABASE=delivery_tracking
DB_HOST=db
DB_USER=root
DB_PASSWORD=your_root_password
DB_NAME=delivery_tracking
PORT=4000
WS_PORT=4001
SECRET_KEY=your_jwt_secret_key
```

### Run with Docker Compose

```bash
docker compose up --build
```

This starts `db` (MySQL 8.0), runs `seeder` (`node ./seed.js`) once to create tables and insert sample data, and launches `server` (ports `4000` and `4001`) and `frontend` (port `3000`).

### Sample Order IDs (Seeded)

| Order ID | Status | Notes |
| --- | --- | --- |
| `22222222-2222-4222-8222-222222222201` | `In Transit` | Assigned to deliverer `...1101` (live driver visible) |
| `22222222-2222-4222-8222-222222222202` | `Out for Delivery` | Assigned to deliverer `...1102` (live driver visible) |
| `22222222-2222-4222-8222-222222222203` | `Delivered` | Assigned to deliverer `...1103` (completed route) |
| `22222222-2222-4222-8222-222222222204` | `In Warehouse` | Assigned to deliverer `...1101` (driver hidden while stationary) |
| `22222222-2222-4222-8222-222222222205` | `Pending` | No deliverer assigned |

---

## Database Schema

Defined in `backend/query/create_table.js` and `backend/database_fix.sql`:

- `order_statuses` (`status_id`, `label`)
- `deliver` (`deliver_id` `BINARY(16)` PK, `deliver_name`, `deliver_number`, `created_at`, `updated_at`)
- `firm_branches` (`branch_id`, `branch_name`, `city`, `town`, `created_at`, `updated_at`)
- `orders` (`order_id` `BINARY(16)` PK, `sender_name`, `receiver_name`, `receiver_phone`, `descrpt`, `weight_kg`, `status_id`, `deliver_id`, `created_at`, `updated_at`)
- `order_history` (`history_id`, `order_id`, `status_id`, `branch_id`, `created_at`)
- `deliver_location` (`deliver_id` `BINARY(16)` PK, `step_index`, `lat`, `lng`)
- `order_location` (`order_id` `BINARY(16)` PK, `lat`, `lng`)

---

## REST API (OpenAPI 3.0)

Base URL: `http://localhost:4000`

```yaml
openapi: 3.0.3
info:
  title: Delivery Tracking API
  version: 1.0.0
  description: REST API for order tracking, status history, deliverer waypoints, and JWT authentication.
servers:
  - url: http://localhost:4000
components:
  securitySchemes:
    bearerAuth:
      type: http
      scheme: bearer
      bearerFormat: JWT
  schemas:
    Error:
      type: object
      properties:
        error:
          type: string
    Order:
      type: object
      properties:
        order_id:
          type: string
          format: uuid
        sender_name:
          type: string
        receiver_name:
          type: string
        receiver_phone:
          type: string
          nullable: true
        descrpt:
          type: string
          nullable: true
        weight_kg:
          type: string
          nullable: true
        status_id:
          type: integer
        status_label:
          type: string
        deliver_id:
          type: string
          format: uuid
          nullable: true
        deliver_name:
          type: string
          nullable: true
        deliver_number:
          type: string
          nullable: true
        created_at:
          type: string
          format: date-time
        updated_at:
          type: string
          format: date-time
    Waypoint:
      type: object
      properties:
        order_id:
          type: string
          format: uuid
        lat:
          type: string
        lng:
          type: string
    HistoryEntry:
      type: object
      properties:
        history_id:
          type: integer
        status_id:
          type: integer
        status_label:
          type: string
        branch_id:
          type: integer
          nullable: true
        branch_name:
          type: string
          nullable: true
        city:
          type: string
          nullable: true
        town:
          type: string
          nullable: true
        created_at:
          type: string
          format: date-time
    Status:
      type: object
      properties:
        status_id:
          type: integer
        label:
          type: string
paths:
  /api/health:
    get:
      summary: Health check
      responses:
        '200':
          description: Server is running
          content:
            application/json:
              schema:
                type: object
                properties:
                  status:
                    type: string
                    example: ok
  /api/auth/token:
    post:
      summary: Issue a JWT for an order
      description: Validates the order UUID in the database and returns a 1-hour JWT signed with SECRET_KEY containing order_id, deliver_id, and role claims.
      requestBody:
        required: true
        content:
          application/json:
            schema:
              type: object
              required: [orderId]
              properties:
                orderId:
                  type: string
                  format: uuid
      responses:
        '200':
          description: JWT issued
          content:
            application/json:
              schema:
                type: object
                properties:
                  token:
                    type: string
        '400':
          description: Invalid order_id format
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/Error'
        '404':
          description: Order not found
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/Error'
        '500':
          description: Server SECRET_KEY missing or internal error
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/Error'
  /api/order/{id}:
    get:
      summary: Get order details
      security:
        - bearerAuth: []
      parameters:
        - name: id
          in: path
          required: true
          schema:
            type: string
            format: uuid
      responses:
        '200':
          description: Order details
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/Order'
        '400':
          description: Invalid order_id format
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/Error'
        '401':
          description: Missing, invalid, or expired JWT
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/Error'
        '403':
          description: Token order_id does not match requested order
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/Error'
        '404':
          description: Order not found
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/Error'
  /api/deliver/{deliverId}/order/{orderId}:
    get:
      summary: Get route waypoints for a deliverer containing the order
      parameters:
        - name: deliverId
          in: path
          required: true
          schema:
            type: string
            format: uuid
        - name: orderId
          in: path
          required: true
          schema:
            type: string
            format: uuid
      responses:
        '200':
          description: Ordered list of destination waypoints
          content:
            application/json:
              schema:
                type: array
                items:
                  $ref: '#/components/schemas/Waypoint'
        '400':
          description: Invalid order_id format
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/Error'
        '404':
          description: No matching waypoints found
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/Error'
  /api/history/{id}:
    get:
      summary: Get status history for an order
      parameters:
        - name: id
          in: path
          required: true
          schema:
            type: string
            format: uuid
      responses:
        '200':
          description: Order status history
          content:
            application/json:
              schema:
                type: array
                items:
                  $ref: '#/components/schemas/HistoryEntry'
        '400':
          description: Invalid order_id format
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/Error'
        '404':
          description: Order history not found
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/Error'
  /api/statuses/all:
    get:
      summary: Get all available order statuses
      responses:
        '200':
          description: List of order statuses
          content:
            application/json:
              schema:
                type: array
                items:
                  $ref: '#/components/schemas/Status'
        '404':
          description: Status list not found
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/Error'
```

---

## WebSocket API

URL: `ws://localhost:4001` (configurable via `WS_PORT`)

### Client → Server

The frontend (`frontend/src/useDeliverySocket.js`) sends `subscribe` on connection open and `fetch` every 2 seconds:

```json
{ "type": "subscribe", "orderId": "22222222-2222-4222-8222-222222222201" }
```

```json
{ "type": "fetch", "orderId": "22222222-2222-4222-8222-222222222201" }
```

### Server → Client

Success (`order_data`):

```json
{
  "type": "order_data",
  "order": { "...": "..." },
  "waypoints": [
    { "order_id": "...", "lat": "41.046100", "lng": "28.897600" }
  ],
  "deliverPosition": {
    "deliver_id": "11111111-1111-4111-8111-111111111101",
    "step_index": 12,
    "lat": "41.029500",
    "lng": "28.941200"
  }
}
```

- `deliverPosition` is `null` when the order has no assigned `deliver_id` or when `status_label` is `Pending` or `In Warehouse`.
- On invalid UUID, missing order, or server error, the server responds with `{ "type": "error", "message": "..." }`.
