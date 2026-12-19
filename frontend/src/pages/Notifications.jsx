import { useEffect, useState } from "react";
import api from "../api/client";
export default function Notifications(){
 const [items,setItems]=useState([]);const [error,setError]=useState("");
 async function load(){try{const{data}=await api.get("/notifications");setItems(data.notifications);}catch(e){setError(e.message);}}
 useEffect(()=>{load();},[]);
 async function read(id){try{await api.patch(`/notifications/${id}/read`);load();}catch(e){setError(e.message);}}
 return <div className="stack-lg"><div><span className="eyebrow">STAY UP TO DATE</span><h1>Notifications</h1></div>{error&&<div className="alert error">{error}</div>}<div className="notification-list">{items.map(n=><div className={`panel notification ${n.read?"read":""}`} key={n._id}><div className="notification-dot"/><div className="grow"><b>{n.title}</b><p>{n.message}</p><small>{new Date(n.createdAt).toLocaleString()}</small></div>{!n.read&&<button className="link-button" onClick={()=>read(n._id)}>Mark read</button>}</div>)}{!items.length&&<div className="empty-state"><p>You're all caught up.</p></div>}</div></div>;
}
