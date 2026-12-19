import { useCallback, useEffect, useState } from "react";
import { Heart, PackageCheck, Users, AlertTriangle, Truck, HandHeart, Clock, BellRing } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import api from "../api/client";
import { useAuth } from "../context/AuthContext";
import StatCard from "../components/StatCard";
import DonationCard from "../components/DonationCard";

function formatTimeLeft(minutes) {
  if (minutes <= 0) return "Expired";
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h <= 0) return `${m} min left`;
  if (m === 0) return `${h} hr left`;
  return `${h} hr ${m} min left`;
}

function ExpiryAlerts({ alerts, role }) {
  if (!alerts.length) return (
    <section className="section-block">
      <div className="section-heading"><div><span className="eyebrow">FOOD EXPIRY ALERTS</span><h2>Expiry alerts</h2></div></div>
      <div className="panel" style={{ padding: 18 }}><p className="muted" style={{ margin: 0 }}>No food donations are nearing expiry right now.</p></div>
    </section>
  );
  const tone = (level) => level === "expired" ? { border: "#f2d0ca", bg: "#fff6f5", badge: "pill-red", label: "Expired - no longer available" }
    : level === "urgent" ? { border: "#f3d7a8", bg: "#fffaf0", badge: "pill-amber", label: "Expires very soon (urgent)" }
    : { border: "#d7e8d8", bg: "#f6fbf6", badge: "pill-green", label: "Expiring soon" };
  return (
    <section className="section-block">
      <div className="section-heading">
        <div><span className="eyebrow">FOOD EXPIRY ALERTS</span><h2>Expiry alerts</h2><p className="muted">{role === "donor" ? "Your donations that need attention before they expire." : "Donations approaching expiry. Prioritize collection for urgent items."}</p></div>
        <span className="pill pill-amber" style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><BellRing size={14}/> {alerts.length} alert{alerts.length === 1 ? "" : "s"}</span>
      </div>
      <div style={{ display: "grid", gap: 12 }}>
        {alerts.map(a => {
          const t = tone(a.level);
          return <div key={a._id} className="panel" style={{ padding: 16, borderColor: t.border, background: t.bg, display: "flex", gap: 14, justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap" }}>
            <div style={{ minWidth: 220, flex: 1 }}>
              <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", marginBottom: 6 }}>
                <b style={{ fontSize: ".95rem" }}>{a.title}</b>
                <span className={`pill ${t.badge}`}>{t.label}</span>
              </div>
              <div className="muted" style={{ fontSize: ".8rem", display: "grid", gap: 4 }}>
                <span><b>Quantity:</b> {a.quantity} {a.unit}</span>
                <span><b>Donor:</b> {a.donorName}{a.donorPhone ? ` (${a.donorPhone})` : ""}</span>
                <span><b>Pickup location:</b> {a.address || "Not specified"}</span>
                <span><b>Expiry:</b> {new Date(a.safeUntil).toLocaleString()}</span>
              </div>
            </div>
            <div style={{ textAlign: "right", minWidth: 140 }}>
              <div style={{ display: "inline-flex", alignItems: "center", gap: 6, fontWeight: 700, color: a.level === "expired" ? "#b84d3a" : a.level === "urgent" ? "#99681b" : "#2e6a49", fontSize: ".9rem" }}>
                <Clock size={16}/> {formatTimeLeft(a.minutesLeft)}
              </div>
              <div style={{ marginTop: 8 }}><Link className="btn btn-small btn-outline" to={`/donations/${a._id}`}>View</Link></div>
            </div>
          </div>;
        })}
      </div>
    </section>
  );
}

export default function Dashboard() {
  const { user } = useAuth(); const navigate = useNavigate();
  const [impact, setImpact] = useState(null);
  const [donations, setDonations] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      setError("");
      const calls = [api.get("/impact/dashboard"), api.get("/donations")];
      const showAlerts = user?.role === "ngo" || user?.role === "donor";
      if (showAlerts) calls.push(api.get("/donations/alerts/expiring"));
      const [a, b, c] = await Promise.all(calls);
      setImpact(a.data.impact || {});
      setDonations((b.data.donations || []).slice(0, 3));
      setAlerts(c?.data?.alerts || []);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [user?.role]);

  useEffect(() => {
    load();
    const onRefresh = () => load();
    window.addEventListener("focus", onRefresh);
    window.addEventListener("foodbridge:data-changed", onRefresh);
    return () => {
      window.removeEventListener("focus", onRefresh);
      window.removeEventListener("foodbridge:data-changed", onRefresh);
    };
  }, [load]);

  const cards = user?.role === "donor" ? [
    { label: "My donations", value: impact?.myDonations, hint: "Total published listings", icon: PackageCheck },
    { label: "Meals rescued", value: impact?.mealsRescued, hint: "From your delivered donations", icon: Heart },
    { label: "Active donations", value: impact?.activeDonations, hint: "Available or in progress", icon: Truck },
    { label: "Food waste avoided", value: impact?.wasteAvoidedKg, hint: "Estimated quantity redistributed", icon: AlertTriangle }
  ] : user?.role === "ngo" ? [
    { label: "Completed donations", value: impact?.completedDonations, hint: "Delivered to your NGO", icon: PackageCheck },
    { label: "Meals rescued", value: impact?.mealsRescued, hint: "From your delivered donations", icon: Heart },
    { label: "Quantity rescued", value: impact?.quantityRescued, hint: "Total delivered to you", icon: HandHeart },
    { label: "Active donations", value: impact?.activeDonations, hint: "Available for you to request", icon: Truck }
  ] : user?.role === "organisation" ? [
    { label: "Confirmed receipts", value: impact?.received, hint: "Distributions accepted", icon: HandHeart },
    { label: "Pending confirmations", value: impact?.pendingConfirmations, hint: "Awaiting your action", icon: Truck },
    { label: "Meals supported", value: impact?.mealsRescued, hint: "Estimated servings", icon: Heart }
  ] : [
    { label: "Meals rescued", value: impact?.mealsRescued, hint: "From delivered donations", icon: Heart },
    { label: "Active donations", value: impact?.activeDonations, hint: "Available right now", icon: PackageCheck },
    { label: "Approved NGOs", value: impact?.verifiedNgos, hint: "Approved NGO partners", icon: Users },
    { label: "Recipient organisations", value: impact?.recipientOrgs, hint: "Registered organisations", icon: HandHeart }
  ];

  const showAlerts = user?.role === "ngo" || user?.role === "donor";

  return <div className="stack-lg">
    <div className="welcome-row">
      <div><span className="eyebrow">YOUR FOOD RESCUE OVERVIEW</span><h1>Hello, {user?.name?.split(" ")[0]}</h1><p className="muted">Here's what's happening across your FoodBridge community.</p></div>
      {user?.role === "donor" && <Link className="btn" to="/create-donation"><PackageCheck size={17} /> Add food donation</Link>}
      {user?.role === "organisation" && <Link className="btn" to="/request-food"><HandHeart size={17} /> Request food</Link>}
    </div>
    {error && <div className="alert error">{error}</div>}
    <div className="stats-grid">{cards.map((c, i) => <StatCard key={i} {...c} />)}</div>

    {showAlerts && <ExpiryAlerts alerts={alerts} role={user?.role} />}

    <section className="section-block">
      <div className="section-heading"><div><span className="eyebrow">MAKE AN IMPACT</span><h2>Recent food donations</h2></div><Link className="text-link" to="/donations">Explore all</Link></div>
      {loading && !donations.length ? <div className="center">Loading donations...</div> : donations.length ? <div className="donation-grid">{donations.map(d => <DonationCard key={d._id} donation={d} action={() => navigate(`/donations/${d._id}`)} />)}</div> : <div className="empty-state"><h3>No active donations yet</h3><p>New food donations will appear here.</p></div>}
    </section>

    {user?.role === "ngo" && user?.approvalStatus === "approved" && <div className="info-banner"><div><b>NGO workflow</b><p>Accept an available donation, schedule pickup, record collection, then record distribution to recipient organisations.</p></div><Link to="/requests" className="btn btn-light">Open reservations</Link></div>}
    {user?.role === "organisation" && <div className="info-banner"><div><b>Need food for your organization?</b><p>Submit a simple food request with the quantity you need. Your organization name and address are taken from your profile.</p></div><Link to="/request-food" className="btn btn-light">Request food</Link></div>}
  </div>;
}
