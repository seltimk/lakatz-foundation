import { useEffect, useState } from "react";
import { Download, History, Heart, ListMusic, BookOpen, Mic2 } from "lucide-react";
import { api } from "../api";

const sections = [
  { icon: Heart, title: "Liked songs", count: "0" },
  { icon: ListMusic, title: "Playlists", count: "0" },
  { icon: Mic2, title: "Saved sermons", count: "0" },
  { icon: Download, title: "Downloads", count: "0" },
  { icon: BookOpen, title: "Saved books", count: "0" },
  { icon: History, title: "Recently played", count: "0" }
];

export default function LibraryPage() {
  const [library, setLibrary] = useState<{ downloads: unknown[]; listening: unknown[]; viewing: unknown[]; playlists: unknown[]; saved: unknown[] } | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    api<{ downloads: unknown[]; listening: unknown[]; viewing: unknown[]; playlists: unknown[]; saved: unknown[] }>("/api/community/library")
      .then(setLibrary)
      .catch(caught => setError(caught instanceof Error ? caught.message : "Sign in to view your library"));
  }, []);
  const dynamicSections = library ? [
    { icon: Heart, title: "Liked songs", count: String(library.saved.length) },
    { icon: ListMusic, title: "Playlists", count: String(library.playlists.length) },
    { icon: Mic2, title: "Saved sermons", count: String(library.saved.filter(item => String(item).includes("sermon")).length) },
    { icon: Download, title: "Downloads", count: String(library.downloads.length) },
    { icon: BookOpen, title: "Saved books", count: String(library.saved.length) },
    { icon: History, title: "Recently played", count: String(library.listening.length + library.viewing.length) }
  ] : sections;
  return (
    <div className="page">
      <div className="page-heading"><p className="eyebrow">Your collection</p><h1>My Library</h1></div>
      {error && <div className="empty-state">{error}</div>}
      <div className="library-grid">{dynamicSections.map(({icon: Icon,title,count}) => <button className="library-card" key={title}><Icon/><div><strong>{title}</strong><span>{count} items</span></div></button>)}</div>
    </div>
  );
}
