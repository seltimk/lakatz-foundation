import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useState } from "react";
import { Bell, BookOpen, Compass, Headphones, Home, Library, Mic2, Search, Shield, UserRound, Video } from "lucide-react";
import { usePlayer } from "../store/player";
import { useQuery } from "@tanstack/react-query";
import { api } from "../api";
const navigation = [
  { to: "/", label: "Home", icon: Home },
  { to: "/music", label: "Music", icon: Headphones },
  { to: "/reels", label: "Reels", icon: Video },
  { to: "/sermons", label: "Sermons", icon: Mic2 },
  { to: "/books", label: "Books", icon: BookOpen },
  { to: "/explore", label: "Explore", icon: Compass },
  { to: "/library", label: "My Library", icon: Library }
];
export default function Layout() {
  const signedIn = Boolean(localStorage.getItem("lakatz_access"));
  const profile = useQuery({
    queryKey: ["profile"],
    queryFn: () => api("/api/auth/me"),
    enabled: signedIn,
    retry: false
  });

  const userInitial = profile.data?.name?.trim()?.charAt(0).toUpperCase() || "U";
  const player = usePlayer();
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const current = player.queue[player.currentIndex];
  const signedIn = Boolean(localStorage.getItem("lakatz_access"));
  return (<div className="app-shell">
    <aside className="sidebar">
      <NavLink to="/" className="brand" aria-label="Christo home">
        <span className="brand-mark">C</span>
        <span>Christo</span>
      </NavLink>
      <nav className="side-nav" aria-label="Primary navigation">
        {navigation.map(({ to, label, icon: Icon }) => (<NavLink key={to} to={to} end={to === "/"}>
          <Icon size={19} />
          <span>{label}</span>
        </NavLink>))}
      </nav>
      <nav className="side-nav secondary" aria-label="Account navigation">
        <NavLink to="/church"><Shield size={19} /><span>Church</span></NavLink>
        <NavLink to="/profile"><UserRound size={19} /><span>Profile</span></NavLink>
      </nav>
    </aside>

    <main className="main-area">
      <header className="topbar">
        <label className="search-box">
          <Search size={18} />
          <input aria-label="Search Christo" placeholder="Search music, sermons, books..." value={search} onChange={event => setSearch(event.target.value)} onKeyDown={event => {
            if (event.key === "Enter" && search.trim())
              navigate(`/explore?q=${encodeURIComponent(search.trim())}`);
          }} />
        </label>
        {signedIn ? (<>
          <NavLink to="/profile" className="icon-button" aria-label="Notifications"><Bell size={19} /></NavLink>
          <NavLink to="/profile" className="avatar" aria-label="Account"> <NavLink to="/profile" className="avatar" aria-label="Account">
            {userInitial}
          </NavLink></NavLink>
        </>) : (<NavLink to="/auth" className="sign-in-button">Sign in</NavLink>)}
      </header>
      <Outlet />
    </main>

    {current && (<div className="mini-player" role="region" aria-label="Now playing">
      <div className="track-art">{current.title.slice(0, 1)}</div>
      <div className="track-meta"><strong>{current.title}</strong><span>{current.artist}</span></div>
      <button onClick={player.isPlaying ? player.pause : player.play} aria-label={player.isPlaying ? "Pause" : "Play"}>
        {player.isPlaying ? "Ⅱ" : "▶"}
      </button>
      <button onClick={player.previous} aria-label="Previous">|‹</button>
      <button onClick={player.next} aria-label="Next">›|</button>
    </div>)}

    <nav className="mobile-nav" aria-label="Mobile navigation">
      {navigation.slice(0, 5).map(({ to, label, icon: Icon }) => (<NavLink key={to} to={to} end={to === "/"}>
        <Icon size={20} />
        <span>{label}</span>
      </NavLink>))}
    </nav>
  </div>);
}
