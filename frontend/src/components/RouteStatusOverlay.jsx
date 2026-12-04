// ─── Progress bar overlay ─────────────────────────────────────────────────────
export function RouteStatusOverlay({ status, routeLoading, routeError }) {
  if (!routeLoading && !routeError) return null;

  return (
    <div
      style={{
        position:     'absolute',
        top:          10,
        left:         '50%',
        transform:    'translateX(-50%)',
        zIndex:       1000,
        background:   routeError ? '#fef2f2' : 'white',
        border:       `1px solid ${routeError ? '#fca5a5' : '#e2e8f0'}`,
        borderRadius: 8,
        padding:      '8px 16px',
        fontSize:     '0.82rem',
        fontWeight:   600,
        color:        routeError ? '#dc2626' : '#475569',
        boxShadow:    '0 2px 8px rgba(0,0,0,0.12)',
        whiteSpace:   'nowrap',
      }}
    >
      {routeLoading && '🛣️  Fetching road route…'}
      {routeError   && `⚠️  Road route unavailable — showing straight-line path`}
    </div>
  );
}