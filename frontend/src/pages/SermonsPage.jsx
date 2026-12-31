
import { useQuery } from "@tanstack/react-query";
import { Filter, Play } from "lucide-react";
import { api } from "../api";

export default function SermonsPage() {
    const { data, isLoading } = useQuery({
        queryKey: ["sermons-page"],
        queryFn: () => api("/api/catalog/sermons")
    });

    return (
        <div className="page">
            <div className="page-heading">
                <p className="eyebrow">The sermon library</p>
                <h1>Sermons</h1>
            </div>

            <div className="filters">
                <button className="filter-button"><Filter size={16}/> Filters</button>
                <button>Latest</button>
                <button>Faith</button>
                <button>Prayer</button>
            </div>

            {isLoading && (
                <div className="list-skeleton">
                    <div /><div /><div />
                </div>
            )}

            {data && (
                <div className="sermon-list">
                    {data.map(sermon => (
                        <article className="sermon-row" key={sermon.id}>
                            <button className="track-play">
                                <Play size={16} fill="currentColor"/>
                            </button>
                            <div>
                                <h3>{sermon.title}</h3>
                                <p>{sermon.preacher?.name} · {sermon.church?.name}</p>
                            </div>
                            <span>
                                {sermon.duration
                                    ? `${Math.round(sermon.duration / 60)} min`
                                    : "Audio"}
                            </span>
                        </article>
                    ))}
                    {!data.length && (
                        <div className="empty-state">
                            No sermons match these filters.
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
