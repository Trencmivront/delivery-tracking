import { OrderCard } from './OrderCard';
import DeliveryMap from './DeliveryMap';
import { useDeliverySocket } from '../useDeliverySocket';
import { useCallback, useState } from 'react';
import { LiveLocationLabel } from './LiveLocationLabel';
import { MapIcon } from './Icons';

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
    <div className="tracking-layout">
      <OrderCard data={liveData} />

      <div className="card map-card">
        <div className="card-header">
          <span className="card-header-title">
            <span className="card-header-icon">
              <MapIcon size={18} />
            </span>
            Live Driver Map
          </span>
        </div>
        <div className="map-card-body">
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
    </div>
  );
}
