import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/client";

export default function FoodRequests() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busyId, setBusyId] = useState("");

  async function load() {
    setError("");
    try {
      const { data } = await api.get("/food-requests/mine");
      setItems(data.requests || []);
    } catch (e) {
      setError(e.message || "Failed to load requests");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  async function cancel(id) {
    if (!confirm("Cancel this food request?")) return;
    setBusyId(id); setError(""); setNotice("");
    try {
      await api.patch(`/food-requests/${id}/cancel`);
      setNotice("Request cancelled.");
      await load();
    } catch (e) {
      setError(e.message || "Failed to cancel request");
    } finally {
      setBusyId("");
    }
  }

  return <div className="stack-lg">
    <div className="welcome-row">
      <div>
        <span className="eyebrow">RECIPIENT ORGANIZATION</span>
        <h1>My food requests</h1>
        <p className="muted">Track the food requests you have submitted.</p>
      </div>
      <Link className="btn" to="/request-food">Request food</Link>
    </div>
    {error && <div className="alert error">{error}</div>}
    {notice && <div className="alert success">{notice}</div>}
    <div className="panel table-wrap">
      <table>
        <thead>
          <tr>
            <th>Organization</th>
            <th>Address</th>
            <th>Required quantity</th>
            <th>Status</th>
            <th>Submitted</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>
          {items.map(r => (
            <tr key={r._id}>
              <td><b>{r.organizationName}</b></td>
              <td>{r.organizationAddress}</td>
              <td>{r.requiredFoodQuantity}</td>
              <td><span className={`pill ${r.status === "pending" ? "pill-amber" : ""}`}>{r.status}</span></td>
              <td>{r.createdAt ? new Date(r.createdAt).toLocaleString() : "-"}</td>
              <td>
                {r.status === "pending"
                  ? <button className="link-button" disabled={busyId === r._id} onClick={() => cancel(r._id)}>{busyId === r._id ? "Cancelling..." : "Cancel"}</button>
                  : <small className="muted">-</small>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {!loading && items.length === 0 && <div className="empty-state"><h3>No food requests yet</h3><p>Submit a request to let donors and NGOs know what you need.</p><Link className="btn" to="/request-food">Request food</Link></div>}
      {loading && <div className="empty-state"><p>Loading requests...</p></div>}
    </div>
  </div>;
}
