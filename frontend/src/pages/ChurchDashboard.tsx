import { useEffect, useState } from "react";
import { BarChart3, BookOpen, Mic2, Music2, Settings, Users, Video } from "lucide-react";
import { api } from "../api";

export default function ChurchDashboard() {
  const [churches, setChurches] = useState<Array<{ id: string; name: string; status: string; _count?: Record<string, number> }>>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showApplication, setShowApplication] = useState(false);

  useEffect(() => {
    api<Array<{ id: string; name: string; status: string; _count?: Record<string, number> }>>("/api/churches/mine")
      .then(setChurches)
      .catch(caught => setError(caught instanceof Error ? caught.message : "Could not load your churches"))
      .finally(() => setLoading(false));
  }, []);

  async function apply(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    try {
      await api("/api/churches/applications", {
        method: "POST",
        body: JSON.stringify({ name: form.get("name"), officialEmail: form.get("email"), phone: form.get("phone"), country: form.get("country"), location: form.get("location"), description: form.get("description") })
      });
      setShowApplication(false);
      setChurches(await api<Array<{ id: string; name: string; status: string }>>("/api/churches/mine"));
    } catch (caught) { setError(caught instanceof Error ? caught.message : "Application failed"); }
  }

  const selected = churches[0];
  const stats = [
    ["Sermons", String(selected?._count?.sermons || 0)], ["Music", String(selected?._count?.songs || 0)], ["Reels", String(selected?._count?.reels || 0)], ["Books", String(selected?._count?.books || 0)]
  ];
  const sections = [
    [BarChart3,"Overview"], [Mic2,"Sermons"], [Music2,"Music"], [Video,"Reels"], [BookOpen,"Books"], [Users,"Team"], [Settings,"Settings"]
  ];
  return (
    <div className="page dashboard">
      <div className="page-heading"><p className="eyebrow">Church workspace</p><h1>{selected?.name || "Organisation workspace"}</h1>{selected && <p>Status: {selected.status}</p>}</div>
      {error && <div className="form-error" role="alert">{error}</div>}
      <div className="dashboard-layout">
        <aside className="dashboard-nav">{sections.map(([Icon,title]) => <button key={String(title)}><span>{typeof Icon === "function" ? <Icon size={18}/> : null}</span>{title as string}</button>)}</aside>
        <section>
          <div className="stat-grid">{stats.map(([label,value]) => <article className="stat-card" key={label}><span>{label}</span><strong>{value}</strong></article>)}</div>
          {loading ? <div className="empty-state">Loading organisation data...</div> : selected ? (
            <div className="dashboard-panel"><div className="section-heading"><div><p className="eyebrow">Content</p><h2>Publishing overview</h2></div><button className="primary-button" onClick={() => setShowApplication(false)}>Create sermon</button></div><div className="empty-state">{selected.status === "VERIFIED" ? "Use the API-backed content management endpoints to publish media." : "Content publishing becomes available after verification."}</div></div>
          ) : (
            <div className="dashboard-panel"><div className="section-heading"><div><p className="eyebrow">Get started</p><h2>Register your organisation</h2></div><button className="primary-button" onClick={() => setShowApplication(true)}>Apply for verification</button></div>
              {showApplication && <form className="application-form" onSubmit={apply}>
                <label>Church name<input name="name" required /></label><label>Official email<input name="email" type="email" required /></label><label>Phone<input name="phone" /></label><label>Country<input name="country" required /></label><label>Location<input name="location" /></label><label>Description<textarea name="description" /></label><button className="primary-button" type="submit">Submit application</button>
              </form>}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
