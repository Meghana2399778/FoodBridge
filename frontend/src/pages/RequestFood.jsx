import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/client";
import { useAuth } from "../context/AuthContext";

export default function RequestFood() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [org, setOrg] = useState(null);
  const [quantity, setQuantity] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    api.get("/organizations/me")
      .then(({ data }) => {
        if (!data.organization) {
          setError("Please complete your organization profile first so we can use your registered name and address.");
        } else {
          setOrg(data.organization);
        }
      })
      .catch(e => setError(e.message || "Failed to load organization profile"))
      .finally(() => setLoading(false));
  }, []);

  async function submit(e) {
    e.preventDefault();
    setError("");
    setSuccess("");
    const qty = quantity.trim();
    if (!qty) { setError("Please enter the required food quantity."); return; }
    setBusy(true);
    try {
      await api.post("/food-requests", { requiredFoodQuantity: qty });
      setSuccess("Food request submitted successfully.");
      setQuantity("");
      setTimeout(() => navigate("/food-requests"), 800);
    } catch (e) {
      setError(e.message || "Failed to submit request");
    } finally {
      setBusy(false);
    }
  }

  return <div className="form-page">
    <div className="form-intro">
      <span className="eyebrow">RECIPIENT ORGANIZATION</span>
      <h1>Request food</h1>
      <p className="muted">Submit a food request for your organization. Your name and address are taken from your profile.</p>
    </div>
    <form className="panel form-grid" onSubmit={submit}>
      {error && <div className="alert error full">{error}</div>}
      {success && <div className="alert success full">{success}</div>}
      {loading ? <p className="muted full">Loading organization details...</p> : <>
        <label className="full">Organization name
          <input value={org?.name || ""} readOnly disabled placeholder="Complete your organization profile" />
        </label>
        <label className="full">Organization address
          <input value={org?.address || ""} readOnly disabled placeholder="Complete your organization profile" />
        </label>
        <label className="full">Required food quantity
          <input
            required
            name="requiredFoodQuantity"
            value={quantity}
            onChange={e => setQuantity(e.target.value)}
            placeholder="e.g. 50 meals or 20 kg"
          />
        </label>
        <div className="form-actions full">
          <button className="btn" disabled={busy || !org}>{busy ? "Submitting..." : "Submit request"}</button>
        </div>
        {!org && <p className="field-note full">You need an organization profile before you can request food. <button type="button" className="link-button" onClick={() => navigate("/organization")}>Go to organization profile</button></p>}
      </>}
    </form>
  </div>;
}
