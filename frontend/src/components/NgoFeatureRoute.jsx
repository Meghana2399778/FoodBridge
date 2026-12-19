import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function NgoFeatureRoute() {
  const { user, loading } = useAuth();
  if (loading) return <div className="center">Loading FoodBridge…</div>;
  if (user?.role === "ngo" && user.approvalStatus !== "approved") {
    return <Navigate to="/organization" replace state={{ approvalRequired: true }} />;
  }
  return <Outlet />;
}
