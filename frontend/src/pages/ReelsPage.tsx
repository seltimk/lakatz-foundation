import { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Heart, MessageCircle, Send, Bookmark } from "lucide-react";
import { api } from "../api";

type Reel = { id: string; title: string; description?: string; videoUrl: string; creator?: { name: string } };

export default function ReelsPage() {
  const navigate = useNavigate();
  const reelRoot = useRef<HTMLDivElement>(null);
  const { data, isLoading } = useQuery({ queryKey: ["reels"], queryFn: () => api<Reel[]>("/api/catalog/reels") });
  useEffect(() => {
    if (!reelRoot.current) return;
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        const video = entry.target.querySelector("video");
        if (!video) return;
        if (entry.isIntersecting) void video.play().catch(() => undefined);
        else video.pause();
      });
    }, { root: null, threshold: 0.72 });
    reelRoot.current.querySelectorAll(".reel-stage").forEach(stage => observer.observe(stage));
    return () => observer.disconnect();
  }, [data]);

  function requireAccount() {
    if (!localStorage.getItem("lakatz_access")) navigate("/auth");
  }

  async function shareReel(reel: Reel) {
    const shareData = { title: reel.title, text: reel.description, url: `${window.location.origin}/reels` };
    if (navigator.share) await navigator.share(shareData).catch(() => undefined);
    else await navigator.clipboard?.writeText(shareData.url).catch(() => undefined);
  }

  return (
    <div className="page reels-page" ref={reelRoot}>
      {isLoading && <div className="reel-stage skeleton"/>}
      {data?.map(reel => (
        <article className="reel-stage" key={reel.id}>
          <video src={reel.videoUrl} muted loop playsInline aria-label={reel.title} onMouseEnter={event => event.currentTarget.play()} onMouseLeave={event => event.currentTarget.pause()} />
          <div className="reel-copy"><strong>{reel.creator?.name || "Lakatz Community"}</strong><h2>{reel.title}</h2><p>{reel.description}</p></div>
          <div className="reel-actions">
            <button aria-label="Like" onClick={requireAccount}><Heart/><span>Like</span></button><button aria-label="Comments" onClick={requireAccount}><MessageCircle/><span>Comment</span></button><button aria-label="Share" onClick={() => void shareReel(reel)}><Send/><span>Share</span></button><button aria-label="Save" onClick={requireAccount}><Bookmark/><span>Save</span></button>
          </div>
        </article>
      ))}
      {data && !data.length && <div className="empty-state">No reels have been published yet.</div>}
    </div>
  );
}
