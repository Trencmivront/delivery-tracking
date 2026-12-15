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
    <div className="mp-row">
      <div className="mp-label-col">
        <span className="mp-icon">📍</span>
        <span className="mp-label">Location</span>
      </div>
      <div className="mp-bar-col mp-status-col">
        {isMoving && <span className="live-dot" />}
        <span className="mp-status-text">
          {isDelivered
            ? '✅ Package delivered successfully'
            : isMoving
            ? coordsLabel
            : status === 'Pending'
            ? '⏳ Awaiting warehouse processing'
            : '🏭 Package is at the warehouse'}
        </span>
      </div>
      <div className="mp-value-col">
        {isMoving && total > 0 && (
          <span className="mp-step-badge">
            {Math.min(step + 1, total)}/{total}
          </span>
        )}
      </div>
    </div>
  );
}
