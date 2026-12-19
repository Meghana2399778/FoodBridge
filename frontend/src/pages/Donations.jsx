import { useEffect, useState } from "react";
import { Search, PlusCircle } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import api from "../api/client";
import { useAuth } from "../context/AuthContext";
import DonationCard from "../components/DonationCard";

export default function Donations() {
  const { user } = useAuth(); const navigate = useNavigate();
  const [items,setItems] = useState([]); const [search,setSearch] = useState(""); const [category,setCategory] = useState(""); const [error,setError] = useState(""); const [loading,setLoading] = useState(true);
  async function load() {
    setLoading(true); setError("");
    try { const {data}=await api.get("/donations",{params:{status:"available",search:search||undefined,category:category||undefined}}); setItems(data.donations); }
    catch(e){setError(e.message);} finally{setLoading(false);}
  }
  useEffect(()=>{load();},[category]);
  return <div className="stack-lg"><div className="section-heading"><div><span className="eyebrow">DISCOVER SURPLUS FOOD</span><h1>Food donations</h1><p className="muted">Find available food that needs to be rescued.</p></div>{user?.role==="donor"&&<Link className="btn" to="/create-donation"><PlusCircle size={17}/> Add donation</Link>}</div>
    <div className="filter-bar"><div className="search-box"><Search size={18}/><input placeholder="Search food donations…" value={search} onChange={e=>setSearch(e.target.value)} onKeyDown={e=>e.key==="Enter"&&load()}/></div><select value={category} onChange={e=>setCategory(e.target.value)}><option value="">All categories</option>{["cooked","packaged","produce","bakery","dairy","other"].map(c=><option key={c}>{c}</option>)}</select><button className="btn btn-outline" onClick={load}>Search</button></div>
    {error&&<div className="alert error">{error}</div>}
    {loading?<div className="center">Loading donations…</div>:items.length?<div className="donation-grid">{items.map(d=><DonationCard key={d._id} donation={d} action={()=>navigate(`/donations/${d._id}`)} actionLabel="View donation"/>)}</div>:<div className="empty-state"><span>🔎</span><h3>No donations found</h3><p>Try another search or category.</p></div>}
  </div>;
}
