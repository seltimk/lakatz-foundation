import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { MessageCircle, ThumbsDown, ThumbsUp } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import { api } from "../api";

export default function MediaFeedback({ resourceType, resourceId, resourceIds = [resourceId], variant = "inline" }) {
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [replyTo, setReplyTo] = useState(null);
  const [replyDraft, setReplyDraft] = useState("");
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();
  const authenticated = Boolean(localStorage.getItem("lakatz_access"));
  const reactionKey = ["reactions", resourceType, resourceIds];
  const commentsKey = ["comments", resourceType, resourceId];

  const reactions = useQuery({
    queryKey: reactionKey,
    queryFn: () => api(`/api/community/reactions?resourceType=${resourceType}&resourceIds=${encodeURIComponent(resourceIds.join(","))}`),
    enabled: authenticated,
    retry: false
  });
  const comments = useQuery({
    queryKey: commentsKey,
    queryFn: () => api(`/api/community/comments?resourceType=${resourceType}&resourceId=${encodeURIComponent(resourceId)}`),
    enabled: commentsOpen && authenticated,
    retry: false
  });
  const reactionMutation = useMutation({
    mutationFn: input => api("/api/community/reactions", { method: "POST", body: JSON.stringify(input) }),
    onSuccess: (result, input) => {
      if (input.resourceType === "comment") {
        void queryClient.invalidateQueries({ queryKey: commentsKey });
      } else {
        queryClient.setQueryData(reactionKey, current => ({ ...current, [input.resourceId]: result }));
      }
    }
  });
  const commentMutation = useMutation({
    mutationFn: input => api("/api/community/comments", {
      method: "POST",
      body: JSON.stringify({ ...input, resourceType, resourceId })
    }),
    onSuccess: (_comment, input) => {
      if (input.parentId) {
        setReplyDraft("");
        setReplyTo(null);
      } else {
        setDraft("");
      }
      void queryClient.invalidateQueries({ queryKey: commentsKey });
    }
  });

  function requireAccount() {
    if (!authenticated) {
      navigate("/auth", { state: { from: location.pathname } });
      return false;
    }
    return true;
  }

  function toggleComments() {
    if (!requireAccount()) return;
    setCommentsOpen(open => !open);
  }

  function submitComment(event, parentId) {
    event.preventDefault();
    const body = (parentId ? replyDraft : draft).trim();
    if (!body || !requireAccount()) return;
    commentMutation.mutate({ body, ...(parentId ? { parentId } : {}) });
  }

  function vote(targetId, current, selected, type) {
    if (!requireAccount()) return;
    reactionMutation.mutate({
      resourceType: type,
      resourceId: targetId,
      reaction: current === selected ? null : selected
    });
  }

  const mediaReaction = reactions.data?.[resourceId];

  function commentActions(comment) {
    return (
      <div className="comment-actions">
        <button type="button" aria-label="Like comment" aria-pressed={comment.myReaction === "like"} onClick={() => vote(comment.id, comment.myReaction, "like", "comment")}>
          <ThumbsUp size={14} /> {comment.likes}
        </button>
        <button type="button" aria-label="Dislike comment" aria-pressed={comment.myReaction === "dislike"} onClick={() => vote(comment.id, comment.myReaction, "dislike", "comment")}>
          <ThumbsDown size={14} /> {comment.dislikes}
        </button>
        {!comment.parentId && (
          <button type="button" onClick={() => { setReplyTo(replyTo === comment.id ? null : comment.id); setReplyDraft(""); }}>
            Reply
          </button>
        )}
      </div>
    );
  }

  return (
    <div className={`media-feedback ${variant === "reel" ? "media-feedback-reel" : ""}`}>
      <div className="media-feedback-actions">
        <button type="button" aria-label="Like" aria-pressed={mediaReaction?.myReaction === "like"} onClick={() => vote(resourceId, mediaReaction?.myReaction ?? null, "like", resourceType)} disabled={reactionMutation.isPending}>
          <ThumbsUp size={17} /> <span>{mediaReaction?.likes ?? 0}</span>
        </button>
        <button type="button" aria-label="Dislike" aria-pressed={mediaReaction?.myReaction === "dislike"} onClick={() => vote(resourceId, mediaReaction?.myReaction ?? null, "dislike", resourceType)} disabled={reactionMutation.isPending}>
          <ThumbsDown size={17} /> <span>{mediaReaction?.dislikes ?? 0}</span>
        </button>
        <button type="button" aria-expanded={commentsOpen} onClick={toggleComments}>
          <MessageCircle size={17} /> <span>Comment</span>
        </button>
      </div>
      {(reactions.error || reactionMutation.error || commentMutation.error) && (
        <p className="feedback-error" role="alert">
          {(reactions.error || reactionMutation.error || commentMutation.error)?.message}
        </p>
      )}
      {commentsOpen && (
        <section className="comments-panel" aria-label="Comments">
          <h3>Comments</h3>
          {comments.isLoading && <p className="feedback-muted">Loading comments…</p>}
          {comments.error && <p className="feedback-error" role="alert">{comments.error.message}</p>}
          {comments.data?.map(comment => (
            <article className="comment" key={comment.id}>
              <strong>{comment.author.name}</strong>
              <p>{comment.body}</p>
              {commentActions(comment)}
              {replyTo === comment.id && (
                <form className="comment-form reply-form" onSubmit={event => submitComment(event, comment.id)}>
                  <textarea aria-label="Write a reply" value={replyDraft} onChange={event => setReplyDraft(event.target.value)} maxLength={2000} required />
                  <button className="secondary-button" type="submit" disabled={commentMutation.isPending}>Reply</button>
                </form>
              )}
              {comment.replies.map(reply => (
                <article className="comment comment-reply" key={reply.id}>
                  <strong>{reply.author.name}</strong>
                  <p>{reply.body}</p>
                  {commentActions(reply)}
                </article>
              ))}
            </article>
          ))}
          {!comments.isLoading && !comments.error && comments.data?.length === 0 && <p className="feedback-muted">Be the first to comment.</p>}
          <form className="comment-form" onSubmit={event => submitComment(event)}>
            <textarea aria-label="Write a comment" placeholder="Write a comment…" value={draft} onChange={event => setDraft(event.target.value)} maxLength={2000} required />
            <button className="primary-button" type="submit" disabled={commentMutation.isPending}>Post</button>
          </form>
        </section>
      )}
    </div>
  );
}
