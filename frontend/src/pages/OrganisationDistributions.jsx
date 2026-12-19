import { useEffect, useState } from "react";
import api from "../api/client";
import StatCard from "../components/StatCard";
import { HandHeart, CheckCircle2, Clock3 } from "lucide-react";

export default function OrganisationDistributions(){
 const [items,setItems]=useState([]);const [impact,setImpact]=useState(null);const [error,setError]=useState("");const [busy,setBusy]=useState("");
 async function load(){ try{const [d,i]=await Promise.all([api.get("/distributions/mine"),api.get("/impact/dashboard")]);setItems(d.data.distributions||[]);setImpact(i.data.impact);} catch(e){setError(e.message);} }
 useEffect(()=>{load();},[]);
 async function confirm(donationId, distributionId){ setBusy(distributionId);setError(""); try{await api.patch(`/distributions/${donationId}/${distributionId}/confirm`);await load();} catch(e){setError(e.message);}finally{setBusy("");} }
 return <div className="stack-lg"><div><span className="eyebrow">RECIPIENT ORGANISATION</span><h1>Food distributions</h1><p className="muted">Review food assigned by NGOs and confirm receipt.</p></div>
  {error&&<div className="alert error">{error}</div>}
  <div className="stats-grid"><StatCard label="Confirmed receipts" value={impact?.received} hint="Distributions received" icon={CheckCircle2}/><StatCard label="Pending confirmations" value={impact?.pendingConfirmations} hint="Awaiting your action" icon={Clock3}/><StatCard label="Meals supported" value={impact?.mealsRescued} hint="Estimated servings" icon={HandHeart}/></div>
  <div className="panel table-wrap"><table><thead><tr><th>Food</th><th>From NGO</th><th>Quantity</th><th>Distributed</th><th>Receipt</th><th>Action</th></tr></thead><tbody>
   {items.map(x=><tr key={x.distributionId}><td><b>{x.title}</b><small>{x.category}</small></td><td>{x.ngo?.name||"NGO"}<small>{x.donorName?`Donor: ${x.donorName}`:""}</small></td><td>{x.quantity} {x.unit}</td><td>{x.distributedAt?new Date(x.distributedAt).toLocaleString():"-"}</td><td><span className={`pill ${x.receivedConfirmedAt?"pill-green":"pill-amber"}`}>{x.receivedConfirmedAt?"Confirmed":"Pending"}</span></td><td>{x.receivedConfirmedAt?"-":<button className="btn btn-small" disabled={busy===x.distributionId} onClick={()=>confirm(x.donationId,x.distributionId)}>{busy===x.distributionId?"Confirming...":"Confirm receipt"}</button>}</td></tr>)}
  </tbody></table>{!items.length&&<div className="empty-state"><p>No distributions assigned to your organisation yet.</p></div>}</div>
 </div>;
}
