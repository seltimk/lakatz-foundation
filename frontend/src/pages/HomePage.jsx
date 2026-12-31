
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Play } from "lucide-react";
import { api } from "../api";
import { usePlayer } from "../store/player";

export default function HomePage() {
  const songs = useQuery({
    queryKey: ["songs"],
    queryFn: () => api("/api/catalog/songs")
  });

  const sermons = useQuery({
    queryKey: ["sermons"],
    queryFn: () => api("/api/catalog/sermons")
  });

  const profile = useQuery({
    queryKey: ["profile"],
    queryFn: () => api("/api/auth/me"),
    retry: false
  });

  const hour = new Date().getHours();

  const greeting =
    hour < 12 ? "Good morning" :
    hour < 18 ? "Good afternoon" :
    "Good evening";

  const firstName = profile.data?.name?.trim().split(/\s+/)[0] || "there";

  return (
    <div className="page">
      <section className="welcome">
        <div>
          <p className="eyebrow">Your daily quiet place</p>
          <h1>{greeting}, {firstName}.</h1>
          <p>Find something that strengthens your spirit today.</p>
        </div>
        <button className="primary-button">
          <Play size={17} fill="currentColor" /> Continue listening
        </button>
      </section>

      <section className="section">
        <div className="section-heading">
          <div>
            <p className="eyebrow">New this week</p>
            <h2>Music for the moment</h2>
          </div>
          <button className="text-button">View all <ArrowRight size={16} /></button>
        </div>

        {songs.isLoading && <div className="card-grid">{[1, 2, 3, 4].map(i => <div className="skeleton" key={i} />)}</div>}
        {songs.isError && <div className="empty-state">Music could not be loaded. Check that the API is running.</div>}

        {songs.data && <div className="card-grid">
          {songs.data.map((song, index) => (
            <article className="media-card" key={song.id}>
              <button className="cover artwork" onClick={() => usePlayer.getState().setQueue(songs.data.map(track => ({ id: track.id, title: track.title, artist: track.artist?.name || "Lakatz artist", audioUrl: track.audioUrl })), index)} aria-label={`Play ${song.title}`}>
                <span>{song.title.slice(0, 1)}</span>
                <span className="cover-play"><Play size={16} fill="currentColor" /></span>
              </button>
              <h3>{song.title}</h3>
              <p>{song.artist?.name || "Lakatz artist"}</p>
            </article>
          ))}
          {!songs.data.length && <div className="empty-state">No published music yet.</div>}
        </div>}
      </section>

      <section className="section">
        <div className="section-heading">
          <div>
            <p className="eyebrow">Featured teaching</p>
            <h2>Sermons worth carrying with you</h2>
          </div>
        </div>
        <div className="sermon-feature">
          <div className="sermon-art">Grace</div>
          <div>
            <p className="eyebrow">Recent message</p>
            <h3>Rooted in Grace</h3>
            <p>Explore remaining grounded in grace through every season.</p>
            <button className="secondary-button"><Play size={16} /> Listen now</button>
          </div>
        </div>
      </section>
    </div>
  );
}
