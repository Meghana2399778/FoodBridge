import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { HeartHandshake } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: "", email: "", phone: "", password: "", role: "donor",
    organizationName: "", registrationNumber: "", organizationAddress: ""
  });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const isNgo = form.role === "ngo";

  function change(e) {
    setForm(prev => ({ ...prev, [e.target.name]: e.target.value }));
  }

  function changeRole(e) {
    const role = e.target.value;
    setForm(prev => ({ ...prev, role, organizationName: role === "ngo" && !prev.organizationName ? prev.name : prev.organizationName }));
  }

  async function submit(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await register(form);
      navigate("/dashboard");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return <div className="auth-page"><div className="auth-art"><div className="auth-brand"><HeartHandshake size={32}/> FoodBridge</div><div className="auth-message"><span className="eyebrow light">BE PART OF THE CHANGE</span><h1>There is enough<br/>food to share.</h1><p>Connect local food donors and NGOs in one coordinated rescue network.</p></div><div className="auth-art-foot">Every rescued meal is a step toward less waste.</div></div>
    <div className="auth-form-wrap"><form className="auth-form" onSubmit={submit}><span className="eyebrow">GET STARTED</span><h2>Create your account</h2><p className="muted">Choose the role that best describes how you'll participate.</p>
      {error && <div className="alert error">{error}</div>}
      <label>Full name<input required name="name" value={form.name} onChange={change} placeholder="Your name"/></label>
      <label>Email address<input type="email" required name="email" value={form.email} onChange={change} placeholder="you@example.com"/></label>
      <label>Phone number<input name="phone" value={form.phone} onChange={change} placeholder="Optional"/></label>
      <label>Account role<select name="role" value={form.role} onChange={changeRole}><option value="donor">Food donor</option><option value="ngo">NGO</option><option value="organisation">Organisation</option></select></label>
      {isNgo && <>
        <label>Organization name<input required name="organizationName" value={form.organizationName} onChange={change} placeholder="Registered NGO name"/></label>
        <label>Registration number<input name="registrationNumber" value={form.registrationNumber} onChange={change} placeholder="Official registration number"/></label>
        <label>Organization address<input required name="organizationAddress" value={form.organizationAddress} onChange={change} placeholder="Street address"/></label>
        <p className="field-note">Your NGO registration will be submitted for admin approval. You can accept donations once approved.</p>
      </>}
      <label>Password<input type="password" minLength="8" required name="password" value={form.password} onChange={change} placeholder="At least 8 characters"/></label>
      <button className="btn btn-wide" disabled={busy}>{busy ? "Creating account..." : "Create account"}</button>
      <p className="auth-switch">Already registered? <Link to="/login">Sign in</Link></p>
    </form></div></div>;
}
