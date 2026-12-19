import { useEffect, useState } from "react";
import api from "../api/client";
import { useAuth } from "../context/AuthContext";
export default function Pickups(){
 const {user}=useAuth();const [items,setItems]=useState([]);const [error,setError]=useState("");const [busy,setBusy]=useState("");
 async function load(){try{const{data}=await api.get("/pickups");setItems(data.tasks);}catch(e){setError(e.message);}}
 useEffect(()=>{load();},[]);
 async function collect(id){setBusy(id);setError("");try{await api.patch(`/pickups/${id}/status`,{status:"collected"});await load();}catch(e){setError(e.message);}finally{setBusy("");}}
 return <div className="stack-lg"><div><span className="eyebrow">LOGISTICS</span><h1>Pickup coordination</h1><p className="muted">NGOs schedule and record food collection directly with donors.</p></div>{error&&<div className="alert error">{error}</div>}<div className="task-grid">{items.map(t=> <div className="panel task-card" key={t._id}><div className="card-title-row"><span className="category-pill">Pickup schedule</span><span className="pill">{t.status}</span></div><h3>{t.donation?.title||"Food donation"}</h3><p className="muted">{t.donation?.address}</p><p><b>Scheduled:</b> {new Date(t.scheduledAt).toLocaleString()}</p><p><b>NGO:</b> {t.ngo?.name||"Assigned NGO"}</p><p><b>Collected:</b> {t.collectedAt?new Date(t.collectedAt).toLocaleString():"Pending"}</p>{user.role==="ngo"&&t.status==="scheduled"&&<button className="btn" disabled={busy===t._id} onClick={()=>collect(t._id)}>{busy===t._id?"Updating...":"Confirm collection"}</button>}{user.role==="donor"&&<small className="muted">Your NGO will update collection status here.</small>}</div>)}{!items.length&&<div className="empty-state"><p>No pickup schedules yet.</p></div>}</div></div>;
}
