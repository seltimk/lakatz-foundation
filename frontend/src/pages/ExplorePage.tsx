import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { api } from "../api";

type SearchResults = { sermons: unknown[]; songs: unknown[]; books: unknown[]; artists: unknown[]; churches: unknown[] };

export default function ExplorePage() {
  const [params] = useSearchParams();
  const [results, setResults] = useState<SearchResults | null>(null);
  const [loading, setLoading] = useState(false);
  const query = params.get("q")?.trim();
  useEffect(() => {
    if (!query) { setResults(null); return; }
    setLoading(true);
    api<SearchResults>(`/api/catalog/search?q=${encodeURIComponent(query)}`)
      .then(setResults)
      .catch(() => setResults(null))
      .finally(() => setLoading(false));
  }, [query]);
  const topics = ["Worship", "Prayer", "Spiritual Growth", "Family", "Purpose", "Bible Study"];
  return (
    <div className="page">
      <div className="page-heading"><p className="eyebrow">Discover</p><h1>Explore by theme</h1></div>
      {query && <div className="search-summary"><p>Results for <strong>{query}</strong></p>{loading && <span>Searching…</span>}</div>}
      {results && <div className="search-results">{(["sermons","songs","books","artists","churches"] as const).map(type => (
        <section key={type}><h2>{type[0].toUpperCase() + type.slice(1)}</h2><div className="empty-state">{results[type].length ? `${results[type].length} result${results[type].length === 1 ? "" : "s"} found` : "No results"}</div></section>
      ))}</div>}
      <div className="topic-grid">{topics.map(topic => <button className="topic-card" key={topic}><span>{topic.slice(0,1)}</span><strong>{topic}</strong></button>)}</div>
    </div>
  );
}
