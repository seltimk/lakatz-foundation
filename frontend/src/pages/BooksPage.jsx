import { useQuery } from "@tanstack/react-query";
import { Download, Search } from "lucide-react";
import { api } from "../api";
import MediaFeedback from "../components/MediaFeedback";
export default function BooksPage() {
    const { data, isLoading } = useQuery({ queryKey: ["books"], queryFn: () => api("/api/catalog/books") });
    return (<div className="page">
      <div className="page-heading"><p className="eyebrow">Christian library</p><h1>Books</h1></div>
      <label className="inline-search"><Search size={18}/><input placeholder="Search title or author" aria-label="Search books"/></label>
      {isLoading && <div className="card-grid">{[1, 2, 3, 4].map(i => <div className="book-skeleton skeleton" key={i}/>)}</div>}
      {data && <div className="book-grid">
        {data.map(book => (<article className="book-card" key={book.id}>
            <div className="book-cover"><span>{book.title.slice(0, 1)}</span></div>
            <div><p className="eyebrow">{book.fileFormat}</p><h3>{book.title}</h3><p>{book.author}</p><a href={book.fileUrl} className="secondary-button" download><Download size={16}/> Download</a><MediaFeedback resourceType="book" resourceId={book.id} resourceIds={data.map(item => item.id)} /></div>
          </article>))}
        {!data.length && <div className="empty-state">No authorised books are available yet.</div>}
      </div>}
    </div>);
}
