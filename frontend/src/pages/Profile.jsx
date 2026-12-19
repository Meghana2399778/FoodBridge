import { useEffect, useState } from "react";
import api from "../api/client";
import { useAuth } from "../context/AuthContext";

export default function Profile(){
  const { user, refreshUser } = useAuth();
  const [form,setForm]=useState({name:"", phone:""});
  const [msg,setMsg]=useState(""); const [error,setError]=useState(""); const [busy,setBusy]=useState(false);
  useEffect(()=>{ if(user) setForm({name:user.name||"", phone:user.phone||""}); },[user]);
  async function submit(e){ e.preventDefault(); setBusy(true); setError(""); setMsg(""); try{ await api.patch("/auth/profile", form); await refreshUser(); setMsg("Profile updated."); } catch(err){ setError(err.message); } finally{ setBusy(false); } }
  return <div className="form-page"><div className="form-intro"><span className="eyebrow">ACCOUNT</span><h1>Your profile</h1><p className="muted">Manage your account details.</p></div>
    <form className="panel form-grid" onSubmit={submit}>
      {error&&<div className="alert error full">{error}</div>}{msg&&<div className="alert success full">{msg}</div>}
      <label className="full">Name<input required value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/></label>
      <label>Email<input value={user?.email||""} disabled /></label>
      <label>Role<input value={user?.role||""} disabled /></label>
      <label className="full">Phone<input value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})} placeholder="Optional"/></label>
      <div className="form-actions full"><button className="btn" disabled={busy}>{busy?"Saving...":"Save profile"}</button></div>
    </form></div>;
}
