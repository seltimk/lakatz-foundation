import { useEffect, useState } from "react";
import { Church, FileText, Flag, History, Settings, Users } from "lucide-react";
import { api } from "../api";

export default function AdminDashboard() {
  const [overview, setOverview] = useState<Record<string, number> | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    api<Record<string, number>>("/api/admin/overview").then(setOverview).catch(caught => setError(caught instanceof Error ? caught.message : "Could not load overview"));
  }, []);
  const stats = [["Users",String(overview?.users || 0)],["Churches",String(overview?.churches || 0)],["Pending verification",String(overview?.pendingChurches || 0)],["Published sermons",String(overview?.sermons || 0)]];
  return (
    <div className="page dashboard admin-dashboard">
      <div className="page-heading"><p className="eyebrow">Platform control</p><h1>Administration</h1></div>
      {error && <div className="form-error" role="alert">{error}</div>}
      <div className="dashboard-layout">
        <aside className="dashboard-nav">
          {[[Users,"Users"],[Church,"Churches"],[FileText,"Content"],[Flag,"Reports"],[History,"Audit log"],[Settings,"Settings"]].map(([Icon,title]) => <button key={String(title)}>{typeof Icon === "function" ? <Icon size={18}/> : null}{title as string}</button>)}
        </aside>
        <section>
          <div className="stat-grid">{stats.map(([label,value]) => <article className="stat-card" key={label}><span>{label}</span><strong>{value}</strong></article>)}</div>
          <div className="dashboard-panel"><h2>Recent activity</h2><div className="empty-state">Administrative activity will appear here.</div></div>
        </section>
      </div>
    </div>
  );
}
