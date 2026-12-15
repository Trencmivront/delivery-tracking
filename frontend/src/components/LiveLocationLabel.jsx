import { MapPinIcon } from './Icons';

export function LiveLocationLabel({ deliverPosition, waypoints = [], status }) {
  const total = waypoints.length;
  const step = deliverPosition?.step_index ?? 0;
  const isMoving = status === 'In Transit' || status === 'Out for Delivery';
  const isDelivered = status === 'Delivered';

  const coordsLabel =
    deliverPosition?.lat != null && deliverPosition?.lng != null
      ? `Driver at ${parseFloat(deliverPosition.lat).toFixed(5)}, ${parseFloat(deliverPosition.lng).toFixed(5)}`
      : 'En route…';

  return (
    <div className="telemetry-bar">
      <div className="telemetry-left">
        <div className="telemetry-icon">
          <MapPinIcon size={17} />
        </div>
        <div className="telemetry-meta">
          <span className="telemetry-label">Live Location</span>
          <span className="telemetry-status">
            {isMoving && <span className="live-dot" />}
            {isDelivered
              ? 'Package delivered successfully'
              : isMoving
              ? coordsLabel
              : status === 'Pending'
              ? 'Awaiting warehouse processing'
              : 'Package is at the warehouse'}
          </span>
        </div>
      </div>
      {isMoving && total > 0 && (
        <span className="mp-step-badge">
          {Math.min(step + 1, total)} / {total}
        </span>
      )}
    </div>
  );
}
