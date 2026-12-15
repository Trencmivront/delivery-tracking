import React, { useState } from 'react';
import './App.css';
import { TrackingResult } from './components/TrackingResult';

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
        <div className="header-icon">📦</div>
        <div>
          <h1>Delivery Tracker</h1>
          <p>Real-time cargo tracking with live driver location</p>
        </div>
      </header>

      <main className="main">
        {/* Search */}
        <section className="search-section">
          <h2>🔍 Track Your Shipment</h2>
          <form className="search-form" onSubmit={handleSubmit}>
            <input
              className="search-input"
              type="text"
              placeholder="Enter order code"
              value={inputCode}
              onChange={(e) => setInputCode(e.target.value)}
              autoFocus
            />
            <button className="search-btn" type="submit" disabled={loading || !inputCode.trim()}>
              {loading ? '🔄 Searching…' : '🔎 Track'}
            </button>
          </form>
        </section>

        {/* Error */}
        {error && (
          <div className="error-banner">
            ❌ <span>{error}</span>
          </div>
        )}

        {/* Results */}
        {orderData && <TrackingResult data={orderData} key={searched} />}

        {/* Empty state */}
        {!orderData && !error && !loading && (
          <div style={{ textAlign: 'center', padding: '48px 0', color: '#94a3b8' }}>
            <div style={{ fontSize: '4rem', marginBottom: 16 }}>🚚</div>
            <div style={{ fontSize: '1.1rem' }}>Enter an order code above to start tracking</div>
          </div>
        )}
      </main>

      <footer className="footer">
        Delivery Tracker — Real-time cargo tracking system &nbsp;|&nbsp; WebSocket powered 🔌
      </footer>
    </div>
  );
}
