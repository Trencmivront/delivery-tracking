import React, { useState } from 'react';
import './App.css';
import { TrackingResult } from './components/TrackingResult';
import { PackageIcon, SearchIcon, TruckIcon, AlertIcon } from './components/Icons';

const API_BASE = 'http://localhost:4000/api';

// ─── App ──────────────────────────────────────────────────────────────────────
export default function App() {
  const [inputCode, setInputCode]   = useState('');
  const [loading, setLoading]       = useState(false);
  const [error, setError]           = useState('');
  const [orderData, setOrderData]   = useState(null);
  const [searched, setSearched]     = useState('');

  const handleSearch = async (code) => {
    const orderId = (code || inputCode).trim().toUpperCase();
    if (!orderId) return;

    setLoading(true);
    setError('');
    setOrderData(null);
    setSearched(orderId);

    try {
      const tokenRes = await fetch(`${API_BASE}/auth/token`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId }),
      });
      const tokenBody = await tokenRes.json();

      if (!tokenRes.ok) {
        setError(tokenBody.error || 'Authentication failed.');
        return;
      }

      const orderRes = await fetch(`${API_BASE}/order/${orderId}`, {
        headers: {
          Authorization: `Bearer ${tokenBody.token}`,
        },
      });
      const orderBody = await orderRes.json();

      if (!orderRes.ok) {
        setError(orderBody.error || "Order not found.");
        return;
      }

      let waypointBody = []

      if(orderBody.deliver_id){
        const waypointsRes = await fetch(`${API_BASE}/deliver/${orderBody.deliver_id}/order/${orderId}`);
        waypointBody = await waypointsRes.json();

        if (!waypointsRes.ok) {
          setError(waypointBody.error || `Waypoints for the order id=${orderId} doesn't exists`);
          return;
        }
      }
      else{
        console.info("No deliver assigned to the order.");
      }

      // History must exists indeed...
      const historyRes = await fetch(`${API_BASE}/history/${orderId}`);
      const historyBody = await historyRes.json();

      if (!historyRes.ok) {
        setError(historyBody.error || `History for the order id=${orderId} doesn't exists`);
        return;
      }

      const statusRes = await fetch(`${API_BASE}/statuses/all`);
      const statusBody =  await statusRes.json();

      if (!statusRes.ok) {
        setError(statusBody.error || `Could not retrieve statuses.`);
        return;
      }

      setOrderData({
        order: orderBody,
        waypoints: waypointBody,
        history: historyBody,
        allStatuses: statusBody
      });

    } catch (e) {
      setError('Cannot connect to server. Is the backend running?');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    handleSearch();
  };

  return (
    <div className="app">
      {/* Header */}
      <header className="header">
        <div className="header-inner">
          <div className="header-brand">
            <div className="header-icon">
              <PackageIcon size={22} />
            </div>
            <div>
              <h1>Delivery Tracker</h1>
              <p>Real-time cargo tracking with live driver location</p>
            </div>
          </div>
          <div className="header-pill">
            <span className="live-dot" />
            Live Telemetry
          </div>
        </div>
      </header>

      <main className="main">
        {/* Search */}
        <section className="search-section">
          <div className="search-header">
            <h2>
              <SearchIcon size={18} />
              Track Your Shipment
            </h2>
            <span className="search-subtitle">Enter your tracking code for live updates</span>
          </div>
          <form className="search-form" onSubmit={handleSubmit}>
            <div className="search-input-wrap">
              <span className="search-input-icon">
                <SearchIcon size={18} />
              </span>
              <input
                className="search-input"
                type="text"
                placeholder="Enter order code"
                value={inputCode}
                onChange={(e) => setInputCode(e.target.value)}
                autoFocus
              />
            </div>
            <button className="search-btn" type="submit" disabled={loading || !inputCode.trim()}>
              {loading ? (
                <>
                  <span className="spinner" />
                  Searching…
                </>
              ) : (
                <>
                  <SearchIcon size={16} />
                  Track
                </>
              )}
            </button>
          </form>
        </section>

        {/* Error */}
        {error && (
          <div className="error-banner" role="alert">
            <AlertIcon size={18} />
            <span>{error}</span>
          </div>
        )}

        {/* Results */}
        {orderData && <TrackingResult data={orderData} key={searched} />}

        {/* Empty state */}
        {!orderData && !error && !loading && (
          <div className="empty-state">
            <div className="empty-state-icon">
              <TruckIcon size={30} />
            </div>
            <h3>Ready to track your cargo</h3>
            <p>Enter an order code above to view shipment details, live route progress, and driver location.</p>
          </div>
        )}
      </main>

      <footer className="footer">
        Delivery Tracker — Real-time cargo tracking system &nbsp;·&nbsp; WebSocket powered
      </footer>
    </div>
  );
}
