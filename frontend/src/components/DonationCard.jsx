import { useCallback, useEffect, useState } from "react";
import { MapPin, Clock, Users } from "lucide-react";

function timeLeftLabel(safeUntil) {
  const ms = new Date(safeUntil).getTime() - Date.now();
  if (ms <= 0) return "Expired";
  const totalMin = Math.round(ms / 60000);
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  if (h >= 24) { const d = Math.floor(h / 24); const rh = h % 24; return rh ? `${d}d ${rh}h left` : `${d}d left`; }
  if (h <= 0) return `${m} min left`;
  return m ? `${h}h ${m}m left` : `${h}h left`;
}

export default function DonationCard({ donation, action, actionLabel = "View details" }) {
  const compute = useCallback(() => {
    const ms = new Date(donation.safeUntil).getTime() - Date.now();
    return { expired: ms <= 0, urgent: ms > 0 && ms <= 6 * 60 * 60 * 1000, soon: ms > 6 * 60 * 60 * 1000 && ms <= 24 * 60 * 60 * 1000, label: timeLeftLabel(donation.safeUntil) };
  }, [donation.safeUntil]);

  const [state, setState] = useState(compute);
  useEffect(() => { setState(compute()); const t = setInterval(() => setState(compute()), 60000); return () => clearInterval(t); }, [compute]);

  const { expired, urgent, soon, label } = state;
  const statusPill = expired ? <span className="pill pill-red">Expired</span>
    : urgent ? <span className="pill pill-amber">Urgent: expires very soon</span>
    : soon ? <span className="pill pill-amber">Expiring soon</span>
    : <span className="pill pill-green">{donation.status}</span>;

  return <article className="donation-card" style={urgent && !expired ? { borderColor: "#f0d39a" } : expired ? { opacity: 0.85 } : undefined}>
    {donation.imageUrl ? <img className="donation-image" src={donation.imageUrl} alt={donation.title} /> : <div className="donation-placeholder">FB</div>}
    <div className="donation-body">
      <div className="card-title-row"><span className="category-pill">{donation.category}</span>{statusPill}</div>
      <h3>{donation.title}</h3><p className="muted clamp">{donation.description || "Surplus food available for collection."}</p>
      <div className="donation-meta">
        <span><Users size={15} />{donation.servings || 0} servings</span>
        <span><MapPin size={15} />{donation.address}</span>
        <span style={{ color: expired ? "#b84d3a" : urgent ? "#99681b" : undefined, fontWeight: (expired || urgent || soon) ? 600 : undefined }}>
          <Clock size={15} />{new Date(donation.safeUntil).toLocaleString()} ({label})
        </span>
      </div>
      <div className="card-footer"><b>{donation.quantity} {donation.unit}</b><button className="btn btn-small" onClick={() => action(donation)}>{actionLabel}</button></div>
    </div>
  </article>;
}
