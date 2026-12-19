export default function StatCard({ label, value, hint, icon: Icon }) {
  const display = value === null || value === undefined || value === "" ? 0 : value;
  return <div className="stat-card"><div className="stat-top"><span>{label}</span><span className="stat-icon"><Icon size={19}/></span></div><strong>{display}</strong><small>{hint}</small></div>;
}
