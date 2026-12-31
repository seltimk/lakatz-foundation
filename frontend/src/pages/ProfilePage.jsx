import { useEffect, useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { Settings, Shield } from "lucide-react";
import { api } from "../api";


export default function ProfilePage() {
    const navigate = useNavigate();
    const [profile, setProfile] = useState(null);
    useEffect(() => { api("/api/auth/me").then(setProfile).catch(() => setProfile(null)); }, []);
    async function logout() {
        try {
            await api("/api/auth/logout", { method: "POST" });
        }
        catch { }
        localStorage.removeItem("lakatz_access");
        localStorage.removeItem("lakatz_refresh");
        localStorage.removeItem("lakatz_role");
        navigate("/");
    }
    return (<div className="page">
        <div className="profile-header">
            <div className="profile-avatar">
                {profile?.name?.slice(0, 1).toUpperCase() || "U"}
            </div>
            <div>
                <p className="eyebrow">@{profile?.username || "member"}</p>
                <h1>{profile?.name || "Christo member"}</h1><p>{profile?.bio || "Faith, family and good music."}</p>
            </div><button className="secondary-button"><Settings size={16} /> Edit profile</button><button className="secondary-button" onClick={() => void logout()}>Sign out</button></div>
        <div className="profile-actions">
            <NavLink to="/library">My Library</NavLink><NavLink to="/church"><Shield size={16} /> Church workspace</NavLink>
        </div>
    </div>);
}
