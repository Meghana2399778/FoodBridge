import { useCallback, useEffect, useState } from "react";
import api from "../api/client";

const TABS = [
  { key: "pending", label: "Pending", pill: "pill-amber" },
  { key: "approved", label: "Approved", pill: "pill-green" },
  { key: "rejected", label: "Rejected", pill: "pill-red" }
];

export default function Admin() {
  const [users, setUsers] = useState([]);
  const [ngos, setNgos] = useState([]);
  const [counts, setCounts] = useState({ all: 0, pending: 0, approved: 0, rejected: 0 });
  const [activeTab, setActiveTab] = useState("pending");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [busyId, setBusyId] = useState("");
  const [reasons, setReasons] = useState({});

  const load = useCallback(async () => {
    try {
      const [usersRes, ngosRes] = await Promise.all([
        api.get("/admin/users"),
        api.get(`/admin/organizations?status=${activeTab}`)
      ]);
      setUsers(usersRes.data.users || []);
      setNgos(ngosRes.data.ngos || []);
      setCounts(ngosRes.data.counts || { all: 0, pending: 0, approved: 0, rejected: 0 });
      setError("");
    } catch (e) {
      setError(e.message);
    }
  }, [activeTab]);

  useEffect(() => {
    load();
    const interval = setInterval(load, 15000);
    window.addEventListener("focus", load);
    return () => {
      clearInterval(interval);
      window.removeEventListener("focus", load);
    };
  }, [load]);

  async function review(id, status) {
    setBusyId(id);
    setError("");
    setSuccess("");
    try {
      const reason = status === "rejected" ? reasons[id] || "" : "";
      if (status === "rejected" && !reason.trim()) {
        setError("Enter a reason before rejecting an NGO.");
        setBusyId("");
        return;
      }
      await api.patch(`/admin/organizations/${id}/review`, { status, reason });
      setSuccess(`NGO ${status}.`);
      setReasons(prev => ({ ...prev, [id]: "" }));
      await load();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusyId("");
    }
  }

  return (
    <div className="stack-lg">
      <div>
        <span className="eyebrow">PLATFORM OPERATIONS</span>
        <h1>Administration</h1>
        <p className="muted">Review NGO registrations and registered users. Approved NGOs can access NGO features and accept donations.</p>
      </div>
      {error && <div className="alert error">{error}</div>}
      {success && <div className="alert success">{success}</div>}

      <section className="section-block">
        <div className="section-heading">
          <div>
            <span className="eyebrow">NGO APPROVALS</span>
            <h2>Registration review</h2>
            <p className="muted">Approve verified registrations or reject incomplete ones with a reason.</p>
          </div>
        </div>
        <div className="tabs">
          <button className={`tab ${activeTab === "all" ? "active" : ""}`} onClick={() => setActiveTab("all")}>All <span className="tab-count">{counts.all}</span></button>
          {TABS.map(tab => (
            <button key={tab.key} className={`tab ${activeTab === tab.key ? "active" : ""}`} onClick={() => setActiveTab(tab.key)}>
              {tab.label} <span className="tab-count">{counts[tab.key] || 0}</span>
            </button>
          ))}
        </div>
        <div className="panel table-wrap">
          <table>
            <thead><tr><th>NGO</th><th>Contact</th><th>Address</th><th>Registration</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              {ngos.map(ngo => (
                <tr key={ngo._id || ngo.id}>
                  <td><b>{ngo.name}</b>{ngo.description && <small>{ngo.description}</small>}</td>
                  <td>{ngo.contact?.name}<small>{ngo.contact?.email}</small><small>{ngo.contact?.phone || "No phone"}</small></td>
                  <td>{ngo.address}</td>
                  <td>{ngo.registrationNumber || "Not provided"}<small>Submitted {new Date(ngo.createdAt).toLocaleDateString()}</small></td>
                  <td>
                    <span className={`pill ${ngo.approvalStatus === "approved" ? "pill-green" : ngo.approvalStatus === "rejected" ? "pill-red" : "pill-amber"}`}>{ngo.approvalStatus}</span>
                    {ngo.rejectionReason && <small>{ngo.rejectionReason}</small>}
                  </td>
                  <td>
                    <div className="approval-actions">
                      <button className="btn btn-small" disabled={busyId === ngo._id} onClick={() => review(ngo._id, "approved")}>
                        {busyId === ngo._id ? "Saving..." : "Approve"}
                      </button>
                      <button className="btn btn-small btn-outline" disabled={busyId === ngo._id} onClick={() => review(ngo._id, "rejected")}>
                        Reject
                      </button>
                      {ngo.approvalStatus !== "pending" && activeTab !== "pending" && (
                        <button className="link-button" disabled={busyId === ngo._id} onClick={() => review(ngo._id, "pending")}>Reset to pending</button>
                      )}
                      <input
                        className="reject-reason"
                        placeholder="Reason (required to reject)"
                        value={reasons[ngo._id] || ""}
                        onChange={e => setReasons(prev => ({ ...prev, [ngo._id]: e.target.value }))}
                      />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!ngos.length && <div className="empty-state"><p>No NGOs in this category.</p></div>}
        </div>
      </section>

      <section className="section-block">
        <div className="section-heading"><div><span className="eyebrow">ACCOUNTS</span><h2>Registered users</h2></div></div>
        <div className="panel table-wrap">
          <table>
            <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Account</th></tr></thead>
            <tbody>
              {users.map(u => <tr key={u._id}><td>{u.name}</td><td>{u.email}</td><td>{u.role}</td><td>{u.isActive ? "Active" : "Disabled"}</td></tr>)}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
