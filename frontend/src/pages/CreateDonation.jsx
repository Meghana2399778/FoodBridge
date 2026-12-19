import { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/client";

const initial = { donationType:"immediate", title:"",description:"",category:"cooked",quantity:"",unit:"kg",servings:"",preparedAt:"",safeUntil:"",availableFrom:"",pickupWindowStart:"",pickupWindowEnd:"",eventName:"",eventDate:"",allergens:"",storageInstructions:"",imageUrl:"",address:"",longitude:"",latitude:"",packagingIntact:true,contaminationFree:true,temperatureSafe:true,safetyNotes:"" };
export default function CreateDonation() {
  const [form,setForm]=useState(initial); const [error,setError]=useState(""); const [busy,setBusy]=useState(false); const navigate=useNavigate();
  const change=e=>{const {name,value,type,checked}=e.target; setForm({...form,[name]:type==="checkbox"?checked:value});};
  async function submit(e){
    e.preventDefault();setBusy(true);setError("");
    try{
      await api.post("/donations",{...form,quantity:Number(form.quantity),servings:Number(form.servings||0),allergens:form.allergens.split(",").map(x=>x.trim()).filter(Boolean),coordinates:[Number(form.longitude),Number(form.latitude)],foodSafety:{packagingIntact:form.packagingIntact,contaminationFree:form.contaminationFree,temperatureSafe:form.temperatureSafe,notes:form.safetyNotes}});
      navigate("/my-donations");
    }catch(err){setError(err.message);}finally{setBusy(false);}
  }
  return <div className="form-page"><div className="form-intro"><span className="eyebrow">DONATE SURPLUS FOOD</span><h1>Create a food listing</h1><p className="muted">Share accurate food details so an NGO can arrange a safe, timely pickup.</p></div>
    <form className="panel form-grid" onSubmit={submit}>
      {error&&<div className="alert error full">{error}</div>}
      <label>Listing type<select name="donationType" value={form.donationType} onChange={change}><option value="immediate">Available now</option><option value="planned_event">Planned donation / event</option></select></label>
      <label>Category<select name="category" value={form.category} onChange={change}>{["cooked","packaged","produce","bakery","dairy","other"].map(c=><option key={c}>{c}</option>)}</select></label>
      <label className="full">Food title<input name="title" required maxLength="120" value={form.title} onChange={change} placeholder="e.g. Fresh vegetarian meal packets"/></label>
      <label className="full">Description<textarea name="description" value={form.description} onChange={change} placeholder="Describe the food and packaging..."/></label>
      {form.donationType==="planned_event" && <><label>Event name<input name="eventName" value={form.eventName} onChange={change} placeholder="e.g. Office lunch"/></label><label>Event date<input type="datetime-local" name="eventDate" value={form.eventDate} onChange={change}/></label></>}
      <label>Quantity<input type="number" min="0.1" step="0.1" required name="quantity" value={form.quantity} onChange={change}/></label>
      <label>Unit<select name="unit" value={form.unit} onChange={change}>{["kg","packets","boxes","litres","items"].map(x=><option key={x}>{x}</option>)}</select></label>
      <label>Estimated servings<input type="number" min="0" name="servings" value={form.servings} onChange={change}/></label>
      <label>Available from<input type="datetime-local" name="availableFrom" value={form.availableFrom} onChange={change}/></label>
      <label>Prepared at<input type="datetime-local" name="preparedAt" value={form.preparedAt} onChange={change}/></label>
      <label>Safe-use deadline<input type="datetime-local" required name="safeUntil" value={form.safeUntil} onChange={change}/></label>
      <label>Pickup window start<input type="datetime-local" name="pickupWindowStart" value={form.pickupWindowStart} onChange={change}/></label>
      <label>Pickup window end<input type="datetime-local" name="pickupWindowEnd" value={form.pickupWindowEnd} onChange={change}/></label>
      <label className="full">Allergens (comma separated)<input name="allergens" value={form.allergens} onChange={change} placeholder="e.g. peanuts, dairy, gluten"/></label>
      <label className="full">Storage instructions<textarea name="storageInstructions" value={form.storageInstructions} onChange={change} placeholder="e.g. Keep refrigerated; maintain sealed packaging."/></label>
      <label className="full">Image URL<input type="url" name="imageUrl" value={form.imageUrl} onChange={change} placeholder="https://..."/></label>
      <label className="full">Pickup address<input required name="address" value={form.address} onChange={change} placeholder="Full pickup address"/></label>
      <div className="field-note full">Enter map coordinates in decimal degrees. Longitude comes first, then latitude. Example: 78.4867, 17.3850.</div>
      <label>Longitude<input type="number" step="any" required name="longitude" value={form.longitude} onChange={change}/></label>
      <label>Latitude<input type="number" step="any" required name="latitude" value={form.latitude} onChange={change}/></label>
      <div className="full safety-note"><b>Food safety checklist</b><p>Only list food that is safe to share. If a critical safety check is not met, the listing will be rejected.</p>
        <label style={{display:"flex",gap:8,alignItems:"center",marginTop:8}}><input type="checkbox" name="packagingIntact" checked={form.packagingIntact} onChange={change} style={{width:16}}/> Packaging/seals are intact</label>
        <label style={{display:"flex",gap:8,alignItems:"center",marginTop:6}}><input type="checkbox" name="contaminationFree" checked={form.contaminationFree} onChange={change} style={{width:16}}/> No signs of contamination/spoilage</label>
        <label style={{display:"flex",gap:8,alignItems:"center",marginTop:6}}><input type="checkbox" name="temperatureSafe" checked={form.temperatureSafe} onChange={change} style={{width:16}}/> Stored at safe temperature/conditions</label>
        <label style={{marginTop:10}}>Safety notes<textarea name="safetyNotes" value={form.safetyNotes} onChange={change} placeholder="Optional safety note"/></label>
      </div>
      <div className="form-actions full"><button type="button" className="btn btn-outline" onClick={()=>navigate(-1)}>Cancel</button><button className="btn" disabled={busy}>{busy?"Publishing...":"Publish donation"}</button></div>
    </form>
  </div>;
}
