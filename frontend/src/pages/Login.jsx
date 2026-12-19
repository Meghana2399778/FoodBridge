import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { HeartHandshake } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function Login() {
  const { login } = useAuth(); const navigate = useNavigate();
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState(""); const [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault(); setError(""); setBusy(true);
    try { await login(form); navigate("/dashboard"); }
    catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }
  return <div className="auth-page"><div className="auth-art"><div className="auth-brand"><HeartHandshake size={32}/> FoodBridge</div><div className="auth-message"><span className="eyebrow light">GOOD FOOD SHOULD REACH PEOPLE</span><h1>Small actions.<br/>Meaningful impact.</h1><p>Join a community that rescues surplus food and gets it where it matters most.</p></div><div className="auth-art-foot">Rescue food. Share hope. Build a better tomorrow.</div></div>
    <div className="auth-form-wrap"><form className="auth-form" onSubmit={submit}><span className="eyebrow">WELCOME BACK</span><h2>Sign in to FoodBridge</h2><p className="muted">Continue making a difference in your community.</p>
      {error && <div className="alert error">{error}</div>}
      <label>Email address<input type="email" required value={form.email} onChange={e=>setForm({...form,email:e.target.value})} placeholder="you@example.com"/></label>
      <label>Password<input type="password" required value={form.password} onChange={e=>setForm({...form,password:e.target.value})} placeholder="Enter your password"/></label>
      <button className="btn btn-wide" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button>
      <p className="auth-switch">New to FoodBridge? <Link to="/register">Create an account</Link></p>
    </form></div></div>;
}
