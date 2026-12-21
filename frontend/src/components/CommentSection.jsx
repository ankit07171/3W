import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { timeAgo } from '../utils/time';
import Avatar from './Avatar';
import { SendIcon, TrashIcon } from './Icons';

const MAX = 300;

export default function CommentSection({ post, onUpdate, composerOpen }) {
  const { user } = useAuth();
  const toast = useToast();
  const [all, setAll] = useState(null);
  const [loadingAll, setLoadingAll] = useState(false);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const input = useRef(null);

  useEffect(() => {
    if (composerOpen) input.current?.focus();
  }, [composerOpen]);

  const list = all ?? post.commentsPreview ?? [];
  const hidden = post.commentsCount - list.length;

  const mutate = (fn, delta = 0) => {
    setAll((a) => (a === null ? null : fn(a)));
    onUpdate(post._id, (p) => ({
      commentsPreview: fn(p.commentsPreview || []).slice(-2),
      commentsCount: p.commentsCount + delta,
    }));
  };

  const loadAll = async () => {
    setLoadingAll(true);
    try {
      const d = await api.getComments(post._id);
      setAll(d.comments);
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setLoadingAll(false);
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    const value = text.trim();
    if (!value || sending) return;

    const temp = { _id: `tmp-${Date.now()}`, user: user.id, username: user.username, text: value, createdAt: new Date().toISOString(), pending: true };
    setSending(true);
    setText('');
    mutate((l) => [...l, temp], 1);
    try {
      const { comment, commentsCount } = await api.addComment(post._id, value);
      mutate((l) => l.map((c) => (c._id === temp._id ? comment : c)));
      onUpdate(post._id, { commentsCount });
    } catch (err) {
      mutate((l) => l.filter((c) => c._id !== temp._id), -1);
      setText(value);
      toast(err.message, 'error');
    } finally {
      setSending(false);
    }
  };

  const remove = async (comment) => {
    try {
      const { commentsCount } = await api.deleteComment(post._id, comment._id);
      mutate((l) => l.filter((c) => c._id !== comment._id));
      onUpdate(post._id, { commentsCount });
    } catch (err) {
      toast(err.message, 'error');
    }
  };

  if (!list.length && !composerOpen) return null;

  return (
    <div className="comments">
      {hidden > 0 && (
        <button className="link-btn" onClick={loadAll} disabled={loadingAll}>
          {loadingAll ? 'Loading...' : `View ${hidden} earlier comment${hidden > 1 ? 's' : ''}`}
        </button>
      )}

      <ul>
        {list.map((c) => (
          <li key={c._id} className={c.pending ? 'pending' : ''}>
            <Avatar name={c.username} size={28} />
            <div className="bubble">
              <div className="bubble-head">
                <strong>{c.username}</strong>
                <span className="muted">{timeAgo(c.createdAt)}</span>
                {user?.id === c.user && !c.pending && (
                  <button className="icon-btn tiny" onClick={() => remove(c)} aria-label="Delete comment">
                    <TrashIcon width={14} height={14} />
                  </button>
                )}
              </div>
              <p>{c.text}</p>
            </div>
          </li>
        ))}
      </ul>

      {composerOpen &&
        (user ? (
          <form className="comment-form" onSubmit={submit}>
            <input
              ref={input}
              value={text}
              maxLength={MAX}
              placeholder="Write a comment..."
              aria-label="Write a comment"
              onChange={(e) => setText(e.target.value)}
            />
            <button className="icon-btn send" disabled={!text.trim() || sending} aria-label="Send comment">
              <SendIcon />
            </button>
          </form>
        ) : (
          <p className="muted login-hint">
            <Link to="/login">Log in</Link> or <Link to="/signup">sign up</Link> to comment.
          </p>
        ))}
    </div>
  );
}
