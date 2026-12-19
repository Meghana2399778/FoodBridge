import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/client";
export default function MyDonations(){
 const [items,setItems]=useState([]);const [error,setError]=useState("");
 async function load(){try{const{data}=await api.get("/donations/mine");setItems(data.donations);}catch(e){setError(e.message);}}
 useEffect(()=>{load();},[]);
 async function cancel(id){if(!confirm("Cancel this donation?"))return;try{await api.delete(`/donations/${id}`);await load();}catch(e){setError(e.message);}}
 return <div className="stack-lg"><div className="section-heading"><div><span className="eyebrow">DONOR WORKSPACE</span><h1>My donations</h1><p className="muted">Manage your food listings and track their status.</p></div><Link className="btn" to="/create-donation">Add donation</Link></div>{error&&<div className="alert error">{error}</div>}
 <div className="panel table-wrap"><table><thead><tr><th>Food</th><th>Quantity</th><th>Safe until</th><th>Status</th><th>Actions</th></tr></thead><tbody>{items.map(d=><tr key={d._id}><td><b>{d.title}</b><small>{d.category}</small></td><td>{d.quantity} {d.unit}</td><td>{new Date(d.safeUntil).toLocaleString()}</td><td><span className="pill">{d.status}</span></td><td style={{display:"flex",gap:10}}>{["available","announced","rejected"].includes(d.status) && <Link className="link-button" to={`/donations/${d._id}/edit`}>Edit</Link>}<button className="link-button" onClick={()=>cancel(d._id)} disabled={!["available","announced","accepted"].includes(d.status)}>Cancel</button></td></tr>)}</tbody></table>{!items.length&&<div className="empty-state"><p>You haven't published any donations yet.</p></div>}</div></div>;
}
