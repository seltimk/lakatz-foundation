import { Navigate, useLocation } from "react-router-dom";
export default function ProtectedRoute({ children, roles }) {
    const location = useLocation();
    const token = localStorage.getItem("lakatz_access");
    const role = localStorage.getItem("lakatz_role");
    if (!token)
        return <Navigate to="/auth" replace state={{ from: location.pathname }}/>;
    if (roles?.length && (!role || !roles.includes(role)))
        return <Navigate to="/" replace/>;
    return children;
}
