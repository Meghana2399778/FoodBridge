import { Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "./context/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";
import NgoFeatureRoute from "./components/NgoFeatureRoute";
import Layout from "./components/Layout";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import Donations from "./pages/Donations";
import CreateDonation from "./pages/CreateDonation";
import DonationDetail from "./pages/DonationDetail";
import MyDonations from "./pages/MyDonations";
import EditDonation from "./pages/EditDonation";
import Requests from "./pages/Requests";
import Pickups from "./pages/Pickups";
import Organization from "./pages/Organization";
import Impact from "./pages/Impact";
import Notifications from "./pages/Notifications";
import Admin from "./pages/Admin";
import Profile from "./pages/Profile";
import OrganisationDistributions from "./pages/OrganisationDistributions";
import RequestFood from "./pages/RequestFood";
import FoodRequests from "./pages/FoodRequests";
import NotFound from "./pages/NotFound";

function HomeRedirect(){const{user,loading}=useAuth();if(loading)return <div className="center">Loading...</div>;return <Navigate to={user?"/dashboard":"/login"} replace/>;}
export default function App(){
 return <Routes>
  <Route path="/" element={<HomeRedirect/>}/><Route path="/login" element={<Login/>}/><Route path="/register" element={<Register/>}/>
  <Route element={<ProtectedRoute/>}><Route element={<Layout/>}>
   <Route path="/dashboard" element={<Dashboard/>}/>
   <Route path="/donations" element={<Donations/>}/>
   <Route path="/donations/:id" element={<DonationDetail/>}/>
   <Route path="/impact" element={<Impact/>}/>
   <Route path="/notifications" element={<Notifications/>}/>
   <Route path="/profile" element={<Profile/>}/>
   <Route element={<ProtectedRoute roles={["donor"]}/>}>
    <Route path="/create-donation" element={<CreateDonation/>}/><Route path="/my-donations" element={<MyDonations/>}/><Route path="/donations/:id/edit" element={<EditDonation/>}/>
   </Route>
   <Route element={<ProtectedRoute roles={["donor","ngo","admin"]}/>}>
    <Route element={<NgoFeatureRoute/>}>
     <Route path="/requests" element={<Requests/>}/>
    </Route>
   </Route>
   <Route element={<ProtectedRoute roles={["ngo","organisation"]}/>}>
    <Route path="/organization" element={<Organization/>}/>
   </Route>
   <Route element={<ProtectedRoute roles={["ngo","donor"]}/>}>
    <Route element={<NgoFeatureRoute/>}>
     <Route path="/pickups" element={<Pickups/>}/>
    </Route>
   </Route>
   <Route element={<ProtectedRoute roles={["organisation"]}/>}>
    <Route path="/distributions" element={<OrganisationDistributions/>}/>
    <Route path="/request-food" element={<RequestFood/>}/>
    <Route path="/food-requests" element={<FoodRequests/>}/>
   </Route>
   <Route element={<ProtectedRoute roles={["admin"]}/>}>
    <Route path="/admin" element={<Admin/>}/>
   </Route>
  </Route></Route>
  <Route path="*" element={<NotFound/>}/>
 </Routes>;
}