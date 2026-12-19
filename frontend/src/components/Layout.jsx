import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { HeartHandshake, LogOut, Bell, LayoutDashboard, Utensils, ClipboardList, Truck, BarChart3, Users, UserCircle, HandHeart } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const isNgo = user?.role === "ngo";
  const approvedNgo = isNgo && user?.approvalStatus === "approved";
  const links = [
    { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { to: "/donations", label: "Food donations", icon: Utensils },
    ...(user?.role === "donor" ? [
      { to: "/my-donations", label: "My donations", icon: ClipboardList },
      { to: "/requests", label: "Reservations", icon: ClipboardList },
      { to: "/pickups", label: "Pickups", icon: Truck }
    ] : []),
    ...(isNgo ? [
      { to: "/organization", label: "Organization", icon: Users },
      ...(approvedNgo ? [
        { to: "/requests", label: "Reservations", icon: ClipboardList },
        { to: "/pickups", label: "Pickups", icon: Truck }
      ] : [])
    ] : []),
    ...(user?.role === "organisation" ? [
      { to: "/request-food", label: "Request Food", icon: HandHeart },
      { to: "/food-requests", label: "My Food Requests", icon: ClipboardList },
      { to: "/distributions", label: "Distributions", icon: HandHeart },
      { to: "/organization", label: "Organization", icon: Users }
    ] : []),
    { to: "/impact", label: "Impact", icon: BarChart3 },
    { to: "/notifications", label: "Notifications", icon: Bell },
    { to: "/profile", label: "Profile", icon: UserCircle },
    ...(user?.role === "admin" ? [{ to: "/admin", label: "Admin", icon: Users }] : [])
  ];
  async function handleLogout() { await logout(); navigate("/login"); }
  return <div className="app-shell">
    <aside className="sidebar">
      <Link to="/" className="brand"><span className="brand-icon"><HeartHandshake size={23}/></span><span>FoodBridge<small>Rescue food. Share hope.</small></span></Link>
      <div className="side-label">WORKSPACE</div>
      <nav>{links.map(({to,label,icon:Icon}) => <NavLink key={to} to={to} className={({isActive}) => isActive ? "nav-link active" : "nav-link"}><Icon size={18}/>{label}</NavLink>)}</nav>
      <div className="sidebar-bottom">
        <div className="user-mini"><div className="avatar">{user?.name?.[0]?.toUpperCase()}</div><div><b>{user?.name}</b><small>{user?.role}</small></div></div>
        <button className="logout" onClick={handleLogout}><LogOut size={17}/> Sign out</button>
      </div>
    </aside>
    <main className="main-area">
      <header className="topbar"><div><span className="eyebrow">COMMUNITY FOOD RESCUE</span><h2>Good things happen when food is shared.</h2></div><div className="top-user"><span className="status-dot"/>{user?.name}</div></header>
      <div className="page-content">
        {isNgo && !approvedNgo && <div className="alert approval-alert">
          <b>{user?.approvalStatus === "rejected" ? "NGO registration rejected" : "NGO approval pending"}</b>
          <span>{user?.approvalStatus === "rejected" ? "Your registration was rejected. Review your organization details or contact an administrator." : "Complete your organization profile and wait for admin approval to access NGO features and accept donations."}</span>
          <Link to="/organization" className="btn btn-small">Open organization profile</Link>
        </div>}
        <Outlet/>
      </div>
    </main>
  </div>;
}