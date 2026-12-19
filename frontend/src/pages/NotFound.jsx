import { Link } from "react-router-dom";
export default function NotFound(){return <div className="empty-state"><h1>Page not found</h1><p>The page you're looking for doesn't exist.</p><Link to="/dashboard" className="btn">Go to dashboard</Link></div>}
