
import { useCallback, useEffect, useState } from "react";
import {
    BarChart3, Church, FileText, Flag, History, Settings, Users,
    CheckCircle, XCircle, ArrowLeft, RefreshCw
} from "lucide-react";
import { api } from "../api";

export default function AdminDashboard() {
    const [overview, setOverview] = useState(null);
    const [activeSection, setActiveSection] = useState("Overview");
    const [churches, setChurches] = useState([]);
    const [statusFilter, setStatusFilter] = useState("PENDING");
    const [selectedChurch, setSelectedChurch] = useState(null);
    const [reason, setReason] = useState("");
    const [loading, setLoading] = useState(true);
    const [churchLoading, setChurchLoading] = useState(false);
    const [processing, setProcessing] = useState(false);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    const loadOverview = useCallback(async () => {
        try {
            const data = await api("/api/admin/overview");
            setOverview(data);
        } catch (caught) {
            setError(caught.message || "Could not load dashboard");
        } finally {
            setLoading(false);
        }
    }, []);

    const loadChurches = useCallback(async (status = statusFilter) => {
        setChurchLoading(true);
        setError("");
        try {
            const data = await api(
                `/api/admin/churches?status=${status}&page=1&pageSize=100`
            );
            setChurches(data);
        } catch (caught) {
            setError(caught.message || "Could not load church applications");
        } finally {
            setChurchLoading(false);
        }
    }, [statusFilter]);

    useEffect(() => {
        loadOverview();
    }, [loadOverview]);

    useEffect(() => {
        if (activeSection === "Churches") {
            loadChurches();
        }
    }, [activeSection, loadChurches]);

    function openChurch(church) {
        setSelectedChurch(church);
        setReason("");
        setMessage("");
    }

    async function updateChurchStatus(status) {
        if (!selectedChurch) return;

        if (reason.trim().length < 3) {
            setError("Please provide a reason of at least 3 characters.");
            return;
        }

        const action = status === "VERIFIED" ? "approve" : "reject";

        if (!window.confirm(`Are you sure you want to ${action} ${selectedChurch.name}?`)) {
            return;
        }

        setProcessing(true);
        setError("");
        setMessage("");

        try {
            await api(`/api/admin/churches/${selectedChurch.id}/status`, {
                method: "POST",
                body: JSON.stringify({
                    status,
                    reason: reason.trim()
                })
            });

            setMessage(
                `${selectedChurch.name} has been ${status === "VERIFIED" ? "approved" : "rejected"}.`
            );
            setSelectedChurch(null);
            setReason("");
            await loadChurches(statusFilter);
            await loadOverview();
        } catch (caught) {
            setError(caught.message || "Could not update church status");
        } finally {
            setProcessing(false);
        }
    }

    const stats = [
        ["Users", overview?.users || 0],
        ["Churches", overview?.churches || 0],
        ["Pending verification", overview?.pendingChurches || 0],
        ["Verified churches", overview?.verifiedChurches || 0]
    ];

    const sections = [
        [BarChart3, "Overview"],
        [Church, "Churches"],
        [Users, "Users"],
        [FileText, "Content"],
        [Flag, "Reports"],
        [History, "Audit log"],
        [Settings, "Settings"]
    ];

    return (
        <div className="page dashboard admin-dashboard">
            <div className="page-heading">
                <p className="eyebrow">Platform control</p>
                <h1>Administration</h1>
                <p>Manage the platform and review organisation applications.</p>
            </div>

            {error && <div className="form-error" role="alert">{error}</div>}
            {message && <div className="admin-success" role="status">{message}</div>}

            <div className="dashboard-layout">
                <aside className="dashboard-nav">
                    {sections.map(([Icon, title]) => (
                        <button
                            key={title}
                            className={activeSection === title ? "active" : ""}
                            onClick={() => {
                                setActiveSection(title);
                                setSelectedChurch(null);
                                setError("");
                                setMessage("");
                            }}
                        >
                            <Icon size={18} />
                            {title}
                        </button>
                    ))}
                </aside>

                <section>
                    {activeSection === "Overview" && (
                        <>
                            <div className="stat-grid">
                                {stats.map(([label, value]) => (
                                    <article className="stat-card" key={label}>
                                        <span>{label}</span>
                                        <strong>{loading ? "..." : value}</strong>
                                    </article>
                                ))}
                            </div>

                            <div className="dashboard-panel">
                                <div className="section-heading">
                                    <h2>Recent activity</h2>
                                    <button
                                        className="secondary-button"
                                        onClick={loadOverview}
                                    >
                                        <RefreshCw size={15} /> Refresh
                                    </button>
                                </div>
                                <p className="feedback-muted">
                                    Select Churches to review organisation applications.
                                </p>
                                <button
                                    className="primary-button"
                                    onClick={() => setActiveSection("Churches")}
                                >
                                    <Church size={17} /> Review churches
                                </button>
                            </div>
                        </>
                    )}

                    {activeSection === "Churches" && (
                        <div className="dashboard-panel">
                            {selectedChurch ? (
                                <>
                                    <button
                                        className="text-button"
                                        onClick={() => {
                                            setSelectedChurch(null);
                                            setError("");
                                        }}
                                    >
                                        <ArrowLeft size={16} /> Back to applications
                                    </button>

                                    <div className="church-review-heading">
                                        <p className="eyebrow">Church application</p>
                                        <h2>{selectedChurch.name}</h2>
                                        <span className={`status-badge ${selectedChurch.status.toLowerCase()}`}>
                                            {selectedChurch.status}
                                        </span>
                                    </div>

                                    <div className="church-details">
                                        <div><span>Official email</span><strong>{selectedChurch.officialEmail}</strong></div>
                                        <div><span>Phone</span><strong>{selectedChurch.phone || "Not provided"}</strong></div>
                                        <div><span>Country</span><strong>{selectedChurch.country}</strong></div>
                                        <div><span>Location</span><strong>{selectedChurch.location || "Not provided"}</strong></div>
                                        <div><span>Website</span><strong>{selectedChurch.website || "Not provided"}</strong></div>
                                        <div><span>Leader</span><strong>{selectedChurch.leaderName || "Not provided"}</strong></div>
                                        <div><span>Application date</span><strong>{new Date(selectedChurch.createdAt).toLocaleDateString()}</strong></div>
                                    </div>

                                    <div className="church-description">
                                        <h3>Description</h3>
                                        <p>{selectedChurch.description || "No description provided."}</p>
                                    </div>

                                    <div className="church-description">
                                        <h3>Verification documents</h3>
                                        {selectedChurch.verificationDocs ? (
                                            <pre>{JSON.stringify(selectedChurch.verificationDocs, null, 2)}</pre>
                                        ) : (
                                            <p className="feedback-muted">
                                                No verification documents were submitted.
                                            </p>
                                        )}
                                    </div>

                                    {selectedChurch.status === "PENDING" && (
                                        <div className="verification-actions">
                                            <label htmlFor="verification-reason">
                                                Review reason (required)
                                            </label>
                                            <textarea
                                                id="verification-reason"
                                                value={reason}
                                                onChange={event => setReason(event.target.value)}
                                                placeholder="Explain your verification decision..."
                                                rows={4}
                                            />

                                            <div className="verification-buttons">
                                                <button
                                                    className="primary-button"
                                                    disabled={processing}
                                                    onClick={() => updateChurchStatus("VERIFIED")}
                                                >
                                                    <CheckCircle size={17} />
                                                    {processing ? "Processing..." : "Approve church"}
                                                </button>

                                                <button
                                                    className="reject-button"
                                                    disabled={processing}
                                                    onClick={() => updateChurchStatus("REJECTED")}
                                                >
                                                    <XCircle size={17} />
                                                    Reject application
                                                </button>
                                            </div>
                                        </div>
                                    )}
                                </>
                            ) : (
                                <>
                                    <div className="section-heading">
                                        <div>
                                            <p className="eyebrow">Organisation management</p>
                                            <h2>Church applications</h2>
                                        </div>
                                        <button
                                            className="secondary-button"
                                            onClick={() => loadChurches(statusFilter)}
                                            disabled={churchLoading}
                                        >
                                            <RefreshCw size={15} /> Refresh
                                        </button>
                                    </div>

                                    <div className="filters">
                                        {["PENDING", "VERIFIED", "REJECTED", "SUSPENDED"].map(status => (
                                            <button
                                                key={status}
                                                className={statusFilter === status ? "filter-button" : ""}
                                                onClick={() => {
                                                    setStatusFilter(status);
                                                    setSelectedChurch(null);
                                                    setError("");
                                                }}
                                            >
                                                {status}
                                            </button>
                                        ))}
                                    </div>

                                    {churchLoading ? (
                                        <div className="empty-state">Loading applications...</div>
                                    ) : churches.length === 0 ? (
                                        <div className="empty-state">
                                            No {statusFilter.toLowerCase()} church applications found.
                                        </div>
                                    ) : (
                                        <div className="church-list">
                                            {churches.map(church => (
                                                <article className="church-list-item" key={church.id}>
                                                    <div>
                                                        <h3>{church.name}</h3>
                                                        <p>{church.officialEmail}</p>
                                                        <span>{church.country} · {church.location || "Location not provided"}</span>
                                                    </div>
                                                    <button
                                                        className="secondary-button"
                                                        onClick={() => openChurch(church)}
                                                    >
                                                        Review
                                                    </button>
                                                </article>
                                            ))}
                                        </div>
                                    )}
                                </>
                            )}
                        </div>
                    )}

                    {!["Overview", "Churches"].includes(activeSection) && (
                        <div className="dashboard-panel">
                            <p className="eyebrow">Administration</p>
                            <h2>{activeSection}</h2>
                            <p className="feedback-muted">
                                This section has not been implemented yet.
                            </p>
                        </div>
                    )}
                </section>
            </div>
        </div>
    );
}
