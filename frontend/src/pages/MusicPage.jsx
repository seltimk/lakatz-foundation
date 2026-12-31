import { useQuery } from "@tanstack/react-query";
import { Play } from "lucide-react";
import { api } from "../api";
import { usePlayer } from "../store/player";
import MediaFeedback from "../components/MediaFeedback";
export default function MusicPage() {
    const { data, isLoading, isError } = useQuery({ queryKey: ["music"], queryFn: () => api("/api/catalog/songs") });
    return (<div className="page">
      <div className="page-heading"><p className="eyebrow">Gospel music</p><h1>Music</h1></div>
      {isLoading && <div className="list-skeleton"><div /><div /><div /></div>}
      {isError && <div className="empty-state">Unable to load music.</div>}
      {data && <div className="track-list">
        {data.map((song, index) => (<article className="track-entry" key={song.id}>
            <div className="track-row">
            <button className="track-play" onClick={() => usePlayer.getState().setQueue(data.map(item => ({ id: item.id, title: item.title, artist: item.artist?.name || "Christo artist", audioUrl: item.audioUrl, duration: item.duration })), index)} aria-label={`Play ${song.title}`}><Play size={16} fill="currentColor"/></button>
            <div className="track-art">{song.title.slice(0, 1)}</div>
            <div className="track-name"><strong>{song.title}</strong><span>{song.artist?.name || "Christo artist"}</span></div>
            <span>{Math.floor(song.duration / 60)}:{String(song.duration % 60).padStart(2, "0")}</span>
            </div>
            <MediaFeedback resourceType="song" resourceId={song.id} resourceIds={data.map(item => item.id)} />
          </article>))}
        {!data.length && <div className="empty-state">No songs have been published yet.</div>}
      </div>}
    </div>);
}
