import { formatDate, statusIcon } from "../utils";
import { CheckIcon } from "./Icons";

// ─── StatusTimeline ───────────────────────────────────────────────────────────
export function StatusTimeline({ allStatuses = [], currentStatus, history = [] }) {
  const historyMap = {};
  history.forEach((h) => { historyMap[h.status_label] = h; });

  const currentIndex = allStatuses.findIndex((s) => s.label === currentStatus);

  return (
    <div className="timeline">
      {allStatuses.map((s, i) => {
        const isDone   = i < currentIndex;
        const isActive = i === currentIndex;
        const cls      = isDone ? 'done' : isActive ? 'active' : 'future';
        const h        = historyMap[s.label];
        const note     = h?.branch_name ? `${h.branch_name} (${h.city}, ${h.town})` : null;

        return (
          <div key={s.status_id ?? s.label} className={`timeline-step ${cls}`}>
            <div className={`step-dot ${cls}`}>
              {isDone ? <CheckIcon size={16} /> : statusIcon(s.label)}
            </div>
            <div className="step-content">
              <div className="step-label">{s.label}</div>
              {h && <div className="step-time">{formatDate(h.created_at)}</div>}
              {note && <div className="step-note">{note}</div>}
            </div>
          </div>
        );
      })}
    </div>
  );
}