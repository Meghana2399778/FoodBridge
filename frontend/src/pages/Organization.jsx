import { useEffect, useState } from "react";
import api from "../api/client";
import { useAuth } from "../context/AuthContext";

export default function Organization() {
  const { refreshUser } = useAuth();
  const [form, setForm] = useState({ name: "", registrationNumber: "", description: "", address: "", longitude: "", latitude: "" });
  const [approvalStatus, setApprovalStatus] = useState("none");
  const [rejectionReason, setRejectionReason] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    api.get("/organizations/me").then(({ data }) => {
      setApprovalStatus(data.approvalStatus || "none");
      setRejectionReason(data.rejectionReason || "");
      if (data.organization) {
        const o = data.organization;
        setForm({
          name: o.name,
          registrationNumber: o.registrationNumber,
          description: o.description,
          address: o.address,
          longitude: o.location.coordinates[0],
          latitude: o.location.coordinates[1]
        });
      }
    }).catch(e => setError(e.message));
  }, []);

  async function submit(e) {
    e.preventDefault();
    setError("");
    setMessage("");
    try {
      const { data } = await api.put("/organizations/me", { ...form, coordinates: [Number(form.longitude), Number(form.latitude)] });
      const status = data.organization?.approvalStatus || "pending";
      setApprovalStatus(status);
      setRejectionReason(data.organization?.rejectionReason || "");
      await refreshUser();
      setMessage(status === "approved"
        ? "Organization profile saved. Your NGO approval remains active."
        : status === "rejected"
          ? "Organization profile saved. Your registration is still rejected; edit details to resubmit."
          : "Organization profile saved and submitted for admin approval. NGO features unlock once approved.");
    } catch (e) {
      setError(e.message);
    }
  }

  const change = e => setForm({ ...form, [e.target.name]: e.target.value });

  return <div className="form-page">
    <div className="form-intro">
      <span className="eyebrow">NGO PROFILE</span>
      <h1>Organization details</h1>
      <p className="muted">Complete your organization profile to apply for NGO approval. An admin must approve it before you can accept donations.</p>
      <span className={`pill ${approvalStatus === "approved" ? "pill-green" : approvalStatus === "rejected" ? "pill-red" : "pill-amber"}`}>
        {approvalStatus === "approved" ? "Approved NGO" : approvalStatus === "rejected" ? "Registration rejected" : approvalStatus === "none" ? "Create profile to apply" : "Awaiting admin approval"}
      </span>
    </div>
    <form className="panel form-grid" onSubmit={submit}>
      {error && <div className="alert error full">{error}</div>}
      {message && <div className="alert success full">{message}</div>}
      {approvalStatus === "rejected" && rejectionReason && <div className="alert error full"><b>Admin note:</b> {rejectionReason}</div>}
      <label className="full">Organization name<input required name="name" value={form.name} onChange={change}/></label>
      <label>Registration number<input name="registrationNumber" value={form.registrationNumber} onChange={change}/></label>
      <label>Address<input required name="address" value={form.address} onChange={change}/></label>
      <label className="full">Description<textarea name="description" value={form.description} onChange={change}/></label>
      <label>Longitude<input type="number" step="any" required name="longitude" value={form.longitude} onChange={change}/></label>
      <label>Latitude<input type="number" step="any" required name="latitude" value={form.latitude} onChange={change}/></label>
      <div className="form-actions full"><button className="btn">Save organization</button></div>
    </form>
  </div>;
}
