import { useEffect, useRef, useCallback } from 'react';

const WS_URL = 'ws://localhost:4001';
const FETCH_INTERVAL_MS = 2000;

/**
 * useDeliverySocket
 * Opens a WebSocket, requests order/waypoints/deliverPosition immediately
 * and every 2 seconds, and calls onData / onError with incoming messages.
 */
export function useDeliverySocket({ orderCode, onData, onError }) {
  const wsRef = useRef(null);
  const pollTimerRef = useRef(null);
  const activeRef = useRef(orderCode);
  const onDataRef = useRef(onData);
  const onErrorRef = useRef(onError);

  onDataRef.current = onData;
  onErrorRef.current = onError;

  const clearPollTimer = () => {
    if (pollTimerRef.current) {
      clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }
  };

  const connect = useCallback(() => {
    clearPollTimer();
    if (wsRef.current) {
      wsRef.current.close();
    }

    const ws = new WebSocket(WS_URL);
    wsRef.current = ws;

    ws.onopen = () => {
      if (activeRef.current) {
        ws.send(JSON.stringify({ type: 'subscribe', orderId: activeRef.current }));
      }

      pollTimerRef.current = setInterval(() => {
        if (ws.readyState === WebSocket.OPEN && activeRef.current) {
          ws.send(JSON.stringify({ type: 'fetch', orderId: activeRef.current }));
        }
      }, FETCH_INTERVAL_MS);
    };

    ws.onmessage = (ev) => {
      try {
        const msg = JSON.parse(ev.data);
        if (msg.type === 'order_data') onDataRef.current?.(msg);
        if (msg.type === 'error') onErrorRef.current?.(msg.message);
      } catch (_) {}
    };

    ws.onerror = () => onErrorRef.current?.('WebSocket connection error.');

    ws.onclose = () => {
      clearPollTimer();
      // Attempt reconnect after 3s if component still mounted
      setTimeout(() => {
        if (wsRef.current === ws) connect();
      }, 3000);
    };
  }, []);

  useEffect(() => {
    if (!orderCode) return;
    activeRef.current = orderCode;
    connect();

    return () => {
      clearPollTimer();
      if (wsRef.current) {
        wsRef.current.onclose = null; // prevent reconnect on unmount
        wsRef.current.close();
        wsRef.current = null;
      }
    };
  }, [orderCode, connect]);
}
