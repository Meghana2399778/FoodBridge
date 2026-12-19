import { useEffect, useState } from "react";
import api from "../api/client";
import { useAuth } from "../context/AuthContext";

export default function Requests(){
 const { user } = useAuth();
 const isNgo = user?.role === "ngo";
 const [items,setItems]=useState([]);const [orgs,setOrgs]=useState([]);const [pickups,setPickups]=useState([]);
 const [error,setError]=useState("");const [busyId,setBusyId]=useState("");const [form,setForm]=useState({});
 async function load(){
  try{
   const [reqRes, orgRes, pickupRes] = await Promise.all([
     api.get("/requests"),
     isNgo ? api.get("/distributions/recipients") : Promise.resolve({data:{organizations:[]}}),
     user?.role === "admin" ? Promise.resolve({data:{tasks:[]}}) : api.get("/pickups")
   ]);
   setItems(reqRes.data.requests || []);
   setOrgs(orgRes.data.organizations || []);
   setPickups(pickupRes.data.tasks || []);
  }catch(e){setError(e.message);}
 }
 useEffect(()=>{load();},[isNgo,user?.role]);
 function setValue(id,key,val){setForm(f=>({...f,[id]:{...f[id],[key]:val}}));}
 async function createPickup(requestId){
  const v=form[requestId]||{}; if(!v.scheduledAt){setError("Pick a pickup time first.");return;}
  setBusyId(requestId); setError("");
  try{ await api.post("/pickups",{requestId, scheduledAt:v.scheduledAt, pickupNote:v.pickupNote||""}); await load(); }
  catch(e){setError(e.message);} finally{setBusyId("");}
 }
 async function collect(id){setBusyId(id);setError("");try{await api.patch(`/pickups/${id}/status`,{status:"collected"});await load();}catch(e){setError(e.message);}finally{setBusyId("");}}
 async function distribute(requestId, donation){
  const v=form[requestId]||{};
  if(!v.recipientOrgId){setError("Select a recipient organisation.");return;}
  if(!v.distributionQuantity || Number(v.distributionQuantity)<=0){setError("Enter a valid distribution quantity.");return;}
  setBusyId(requestId);setError("");
  try{ await api.post(`/requests/${requestId}/distributions`,{recipientOrgId:v.recipientOrgId, quantity:Number(v.distributionQuantity), unit:v.distributionUnit||(donation?.servings?"servings":donation?.unit||"kg"), notes:v.notes||""}); await load(); }
  catch(e){setError(e.message);}finally{setBusyId("");}
 }
 async function cancelRequest(requestId){ if(!confirm("Cancel this reservation?")) return; setBusyId(requestId); setError(""); try{ await api.patch(`/requests/${requestId}`, { action: "cancel" }); await load(); } catch(e){setError(e.message);} finally{setBusyId("");} }
 async function completeRequest(requestId){ setBusyId(requestId); setError(""); try{ await api.patch(`/requests/${requestId}`, { action: "complete" }); await load(); } catch(e){setError(e.message);} finally{setBusyId("");} }
 return <div className="stack-lg"><div><span className="eyebrow">{isNgo?"NGO WORKSPACE":"DONOR UPDATES"}</span><h1>{isNgo?"Accepted donations":"Reservations"}</h1><p className="muted">{isNgo?"Schedule pickup, collect, and record distribution to recipient organisations.":"Track which NGO is handling your donation."}</p></div>{error&&<div className="alert error">{error}</div>}
 <div className="panel table-wrap"><table><thead><tr><th>Donation</th><th>{isNgo?"Donor / location":"NGO / location"}</th><th>Status</th><th>{isNgo?"Actions":"Action"}</th></tr></thead><tbody>
 {items.map(r=>{ const v=form[r._id]||{}; const task=pickups.find(t=>String(t.request?._id||t.request)===String(r._id) && t.status!=="cancelled"); const d=r.donation||{}; const canComplete=isNgo && r.status==="accepted" && d.status==="distributed";
  return <tr key={r._id}><td><b>{d.title||"Donation"}</b><small>{d.quantity} {d.unit} ? {d.servings||0} servings</small></td><td>{isNgo ? <>{d.donor?.name||"Donor"}<small>{d.address}</small></> : <>{r.ngo?.name||"NGO"}<small>{d.address}</small></>}</td><td><span className="pill">{r.status}</span><small>Donation: {d.status?.replaceAll("_"," ")}</small>{task && <small>Pickup: {task.status}</small>}</td><td>{isNgo ? (r.status!=="accepted" ? <small className="muted">Closed</small> : <div style={{display:"grid",gap:8,minWidth:240}}>
    {!task && <><input type="datetime-local" value={v.scheduledAt||""} onChange={e=>setValue(r._id,"scheduledAt",e.target.value)}/><input placeholder="Pickup note (optional)" value={v.pickupNote||""} onChange={e=>setValue(r._id,"pickupNote",e.target.value)}/><button className="btn btn-small" disabled={busyId===r._id} onClick={()=>createPickup(r._id)}>{busyId===r._id?"Saving...":"Schedule pickup"}</button></>}
    {task?.status==="scheduled"&&<button className="btn btn-small" disabled={busyId===r._id} onClick={()=>collect(task._id)}>{busyId===r._id?"Saving...":"Mark collected"}</button>}
    {["picked_up","partially_distributed","distributed"].includes(d.status) && <><select value={v.recipientOrgId||""} onChange={e=>setValue(r._id,"recipientOrgId",e.target.value)}><option value="">Select recipient organisation</option>{orgs.map(x=><option key={x._id} value={x._id}>{x.name}</option>)}</select><input type="number" min="0.1" step="0.1" placeholder={`Quantity (${d.servings?"servings":d.unit})`} value={v.distributionQuantity||""} onChange={e=>setValue(r._id,"distributionQuantity",e.target.value)}/><input placeholder="Note (optional)" value={v.notes||""} onChange={e=>setValue(r._id,"notes",e.target.value)}/><button className="btn btn-small" disabled={busyId===r._id} onClick={()=>distribute(r._id,d)}>{busyId===r._id?"Saving...":"Record distribution"}</button></>}
    {canComplete && <button className="btn btn-small btn-outline" disabled={busyId===r._id} onClick={()=>completeRequest(r._id)}>Mark completed</button>}
    {(d.status==="accepted" && !task) && <button className="link-button" disabled={busyId===r._id} onClick={()=>cancelRequest(r._id)}>Cancel reservation</button>}
  </div>) : (r.status==="accepted" ? <button className="link-button" disabled={busyId===r._id} onClick={()=>cancelRequest(r._id)}>{busyId===r._id?"Cancelling...":"Cancel"}</button> : <small className="muted">-</small>)}</td></tr>;})}
 </tbody></table>{!items.length&&<div className="empty-state"><p>{isNgo?"No accepted donations yet.":"No reservations yet."}</p></div>}</div></div>;
}
