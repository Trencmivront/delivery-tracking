require('dotenv').config();
const pool = require('./db');
const { insert_deliver_location } = require('./query/post.js');

const PUBLISH_INTERVAL_MS = 5000;
const OSRM_BASE = 'https://router.project-osrm.org/route/v1/driving';
const TARGET_TICKS_PER_ROUTE = 40;

const GET_DELIVERS_WITH_LOCATION = `
  SELECT BIN_TO_UUID(d.deliver_id) AS deliver_id,
         dl.step_index,
         dl.lat,
         dl.lng
    FROM deliver d
    LEFT JOIN deliver_location dl ON dl.deliver_id = d.deliver_id
`;

const GET_DELIVER_WAYPOINTS = `
  SELECT ol.lat, ol.lng
    FROM orders o
    JOIN order_statuses os ON os.status_id = o.status_id
    JOIN order_location ol ON ol.order_id = o.order_id
   WHERE o.deliver_id = UUID_TO_BIN(?)
     AND os.label IN ('In Transit', 'Out for Delivery')
   ORDER BY o.created_at ASC, o.order_id ASC
`;

// Cache OSRM road geometry per deliverer: deliverId -> { key, roadPoints }
const routeCache = new Map();
let isTicking = false;

async function fetchRoadRoute(points) {
  const coords = points
    .map((p) => `${parseFloat(p.lng).toFixed(6)},${parseFloat(p.lat).toFixed(6)}`)
    .join(';');

  const url = `${OSRM_BASE}/${coords}?overview=full&geometries=geojson`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`OSRM HTTP ${res.status}`);

  const data = await res.json();
  if (data.code !== 'Ok' || !data.routes?.length) {
    throw new Error(`OSRM error: ${data.code}`);
  }

  // GeoJSON is [lng, lat] -> convert to [lat, lng]
  return data.routes[0].geometry.coordinates.map(([lng, lat]) => [lat, lng]);
}

async function getRoadPointsForDeliver(deliver, waypoints) {
  const waypointKey = waypoints.map((w) => `${w.lat},${w.lng}`).join('|');
  const cached = routeCache.get(deliver.deliver_id);
  if (cached && cached.key === waypointKey) {
    return cached.roadPoints;
  }

  let routeInputs = waypoints;
  if (waypoints.length === 1 && deliver.lat != null && deliver.lng != null) {
    routeInputs = [{ lat: deliver.lat, lng: deliver.lng }, waypoints[0]];
  }

  let roadPoints;
  if (routeInputs.length >= 2) {
    try {
      roadPoints = await fetchRoadRoute(routeInputs);
    } catch (err) {
      console.warn(`OSRM failed for deliver ${deliver.deliver_id}, using straight-line fallback:`, err.message);
      roadPoints = routeInputs.map((p) => [parseFloat(p.lat), parseFloat(p.lng)]);
    }
  } else {
    roadPoints = waypoints.map((p) => [parseFloat(p.lat), parseFloat(p.lng)]);
  }

  routeCache.set(deliver.deliver_id, { key: waypointKey, roadPoints });
  return roadPoints;
}

async function publishDeliverLocations() {
  if (isTicking) return;
  isTicking = true;

  try {
    const [delivers] = await pool.query(GET_DELIVERS_WITH_LOCATION);

    for (const deliver of delivers) {
      const [waypoints] = await pool.query(GET_DELIVER_WAYPOINTS, [deliver.deliver_id]);
      if (!waypoints.length) continue;

      const roadPoints = await getRoadPointsForDeliver(deliver, waypoints);
      if (!roadPoints.length) continue;

      const stride = Math.max(1, Math.floor(roadPoints.length / TARGET_TICKS_PER_ROUTE));
      const curIndex =
        deliver.step_index != null && deliver.step_index >= 0 && deliver.step_index < roadPoints.length
          ? deliver.step_index
          : 0;

      const nextIndex =
        deliver.lat == null || deliver.lng == null
          ? 0
          : (curIndex + stride) % roadPoints.length;

      const [nextLat, nextLng] = roadPoints[nextIndex];

      await pool.query(insert_deliver_location, [
        deliver.deliver_id,
        nextIndex,
        Number(parseFloat(nextLat).toFixed(6)),
        Number(parseFloat(nextLng).toFixed(6)),
      ]);
    }
  } catch (err) {
    console.error('Fake GPS publisher error:', err.message);
  } finally {
    isTicking = false;
  }
}

console.log(`Fake deliver GPS publisher started (interval: ${PUBLISH_INTERVAL_MS}ms)`);
publishDeliverLocations();
setInterval(publishDeliverLocations, PUBLISH_INTERVAL_MS);
