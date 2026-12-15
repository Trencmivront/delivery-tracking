import { OrderCard } from './OrderCard';
import DeliveryMap from './DeliveryMap';
import { useDeliverySocket } from '../useDeliverySocket';
import { useCallback, useState } from 'react';
import { LiveLocationLabel } from './LiveLocationLabel';

// ─── TrackingResult ───────────────────────────────────────────────────────────
export function TrackingResult({ data }) {
  const [order, setOrder] = useState(data.order);
  const [waypoints, setWaypoints] = useState(data.waypoints || []);
  const [deliverPosition, setDeliverPosition] = useState(null);

  const handleData = useCallback((msg) => {
    if (msg.order) setOrder(msg.order);
    if (Array.isArray(msg.waypoints)) setWaypoints(msg.waypoints);
    setDeliverPosition(msg.deliverPosition || null);
  }, []);

  useDeliverySocket({
    orderCode: order.order_id,
    onData: handleData,
  });

  const liveData = {
    ...data,
    order,
    waypoints,
  };

  return (
    <>
      {/* Map spanning full width */}
      <div className="card map-section">
        <OrderCard data={liveData} />

        <div className="card-body" style={{ padding: '16px' }}>
          <div className="card-header">🗺️ Live Driver Map</div>
          <LiveLocationLabel
            deliverPosition={deliverPosition}
            waypoints={waypoints}
            status={order.status_label}
          />
          <div className="map-wrapper">
            <DeliveryMap
              waypoints={waypoints}
              deliverPosition={deliverPosition}
              status={order.status_label}
            />
          </div>
        </div>
      </div>
    </>
  );
}
