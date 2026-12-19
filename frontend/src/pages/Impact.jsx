import { useCallback, useEffect, useState } from "react";
import { Heart, Package, Scale, Clock, Building2 } from "lucide-react";
import api from "../api/client";
import StatCard from "../components/StatCard";
import { useAuth } from "../context/AuthContext";

export default function Impact() {
  const { user } = useAuth();
  const [impact, setImpact] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      setError("");
      const r = await api.get("/impact/dashboard");
      setImpact(r.data.impact || {});
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    const onFocus = () => load();
    window.addEventListener("focus", onFocus);
    window.addEventListener("foodbridge:data-changed", onFocus);
    return () => {
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("foodbridge:data-changed", onFocus);
    };
  }, [load]);

  const isNgo = user?.role === "ngo";
  const isDonor = user?.role === "donor";
  const cards = isNgo ? [
    { label: "Completed donations", value: impact?.completedDonations, hint: "Delivered to your NGO", icon: Package },
    { label: "Meals rescued", value: impact?.mealsRescued, hint: "From your delivered donations", icon: Heart },
    { label: "Quantity rescued", value: impact?.quantityRescued, hint: "Total quantity delivered to you", icon: Scale },
    { label: "Active donations", value: impact?.activeDonations, hint: "Available for NGOs to request", icon: Clock },
    { label: "Approved NGOs", value: impact?.verifiedNgos, hint: "Approved NGO partners (platform-wide)", icon: Building2 }
  ] : isDonor ? [
    { label: "Completed donations", value: impact?.completedDonations, hint: "Your donations delivered", icon: Package },
    { label: "Meals rescued", value: impact?.mealsRescued, hint: "From your delivered donations", icon: Heart },
    { label: "Quantity rescued", value: impact?.quantityRescued, hint: "Total quantity delivered", icon: Scale },
    { label: "Active donations", value: impact?.activeDonations, hint: "Your active/in-progress donations", icon: Clock },
    { label: "My total donations", value: impact?.myDonations, hint: "All donations you created", icon: Building2 }
  ] : [
    { label: "Completed donations", value: impact?.completedDonations, hint: "Successfully delivered", icon: Package },
    { label: "Meals rescued", value: impact?.mealsRescued, hint: "From delivered donations", icon: Heart },
    { label: "Quantity rescued", value: impact?.quantityRescued, hint: "Total delivered quantity", icon: Scale },
    { label: "Active donations", value: impact?.activeDonations, hint: "Available now (not expired)", icon: Clock },
    { label: "Approved NGOs", value: impact?.verifiedNgos, hint: "Approved NGO partners", icon: Building2 }
  ];

  const howText = isNgo
    ? "Completed donations, meals rescued, and quantity rescued count only donations that were successfully delivered to the logged-in NGO (your organisation). Active donations shows currently available, non-expired food donation opportunities across the platform. Approved NGOs is the platform-wide count of admin-approved NGO partners."
    : isDonor
    ? "Completed donations, meals rescued, and quantity rescued count only your donations that were successfully delivered. Active donations shows your donations that are still available or in progress."
    : "Completed donations, meals rescued, and quantity rescued count only donations that were successfully delivered. Active donations shows food donations that are currently available and not expired. Approved NGOs is the count of admin-approved NGO partners.";

  return <div className="stack-lg">
    <div>
      <span className="eyebrow">MEASURE THE DIFFERENCE</span>
      <h1>Community impact</h1>
      <p className="muted">A transparent view of food rescue activity on FoodBridge.</p>
    </div>
    {error && <div className="alert error">{error}</div>}
    {loading && !impact ? <div className="center">Loading impact statistics...</div> : (
      <div className="stats-grid">
        {cards.map((c) => <StatCard key={c.label} {...c} />)}
      </div>
    )}
    <div className="info-banner">
      <div>
        <b>How impact is calculated</b>
        <p>{howText}</p>
      </div>
    </div>
  </div>;
}
