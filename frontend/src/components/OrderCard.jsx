import { formatDate, badgeClass, statusIcon } from '../utils';
import { StatusTimeline } from './StatusTimeline';
import { ClipboardIcon, TruckIcon, ClockIcon } from './Icons';


// ─── OrderCard ────────────────────────────────────────────────────────────────
export function OrderCard({ data }) {
  const { order, allStatuses, history } = data;
  return (
    <div className="card">
      <div className="card-header">
        <span className="card-header-title">
          <span className="card-header-icon">
            <ClipboardIcon size={18} />
          </span>
          Order Details
        </span>
      </div>
      <div className="card-body">
        <div className="order-summary-top">
          <div>
            <div className="order-code-label">Tracking Code</div>
            <div className="order-code">{order.order_id}</div>
          </div>
          <span className={badgeClass(order.status_label)}>
            {statusIcon(order.status_label)} {order.status_label}
          </span>
        </div>

        <div className="info-grid">
          <div className="info-item">
            <label>Sender</label>
            <span>{order.sender_name}</span>
          </div>
          <div className="info-item">
            <label>Receiver</label>
            <span>{order.receiver_name}</span>
          </div>
          <div className="info-item">
            <label>Phone</label>
            <span>{order.receiver_phone || '—'}</span>
          </div>
          <div className="info-item">
            <label>Weight</label>
            <span>{order.weight_kg ? `${order.weight_kg} kg` : '—'}</span>
          </div>
          <div className="info-item info-item-full">
            <label>Description</label>
            <span>{order.descrpt || '—'}</span>
          </div>
          <div className="info-item">
            <label>Created</label>
            <span>{formatDate(order.created_at)}</span>
          </div>
          <div className="info-item">
            <label>Last Update</label>
            <span>{formatDate(order.updated_at)}</span>
          </div>
        </div>

        <hr className="section-divider" />

        <div className="section-heading">
          <span className="section-heading-icon">
            <TruckIcon size={18} />
          </span>
          Delivery Progress
        </div>
        <StatusTimeline
          allStatuses={allStatuses}
          currentStatus={order.status_label}
          history={history}
        />

        {/* Status History */}
        {history.length > 0 && (
          <>
            <hr className="section-divider" />
            <div className="section-heading">
              <span className="section-heading-icon">
                <ClockIcon size={18} />
              </span>
              History Log
            </div>
            <ul className="history-list">
              {[...history].reverse().map((h, i) => {
                const note = h.branch_name ? `${h.branch_name} (${h.city}, ${h.town})` : null;
                return (
                  <li key={h.history_id ?? i} className="history-item">
                    <div className="history-dot" />
                    <div className="history-body">
                      <div className="history-label">
                        {statusIcon(h.status_label)} {h.status_label}
                      </div>
                      {note && <div className="history-note">{note}</div>}
                      <div className="history-time">{formatDate(h.created_at)}</div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </div>
    </div>
  );
}