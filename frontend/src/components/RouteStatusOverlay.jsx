import { AlertIcon } from './Icons';

// ─── Progress bar overlay ─────────────────────────────────────────────────────
export function RouteStatusOverlay({ status, routeLoading, routeError }) {
  if (!routeLoading && !routeError) return null;

  return (
    <div className={`route-overlay-pill${routeError ? ' is-error' : ''}`}>
      {routeLoading && (
        <>
          <span className="spinner spinner-dark" />
          <span>Fetching road route…</span>
        </>
      )}
      {routeError && (
        <>
          <AlertIcon size={15} />
          <span>Road route unavailable — showing straight-line path</span>
        </>
      )}
    </div>
  );
}