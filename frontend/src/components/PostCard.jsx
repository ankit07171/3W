import { memo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, mediaUrl } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { renderRichText } from '../utils/richText';
import { timeAgo } from '../utils/time';
import Avatar from './Avatar';
import CommentSection from './CommentSection';
import { CommentIcon, HeartIcon, ShareIcon, TrashIcon } from './Icons';
import LikersModal from './LikersModal';
import Modal from './Modal';

function likersLine({ likers = [], likesCount }) {
  if (!likesCount) return null;
  const names = [...likers].reverse().slice(0, 2);
  if (!names.length) return `${likesCount} like${likesCount > 1 ? 's' : ''}`;
  const others = likesCount - names.length;
  return `Liked by ${names.join(', ')}${others > 0 ? ` and ${others} other${others > 1 ? 's' : ''}` : ''}`;
}

function PostCard({ post, onUpdate, onDelete }) {
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [showLikers, setShowLikers] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [pop, setPop] = useState(false);
  const liking = useRef(false);

  const requireLogin = (what) => {
    toast(`Log in to ${what}.`, 'info');
    navigate('/login');
  };

  const toggleLike = async () => {
    if (!user) return requireLogin('like posts');
    if (liking.current) return;
    liking.current = true;

    const next = !post.likedByMe;
    const previous = { likedByMe: post.likedByMe, likesCount: post.likesCount, likers: post.likers };
    onUpdate(post._id, {
      likedByMe: next,
      likesCount: post.likesCount + (next ? 1 : -1),
      likers: next ? [...post.likers.slice(-2), user.username] : post.likers.filter((n) => n !== user.username),
    });
    if (next) {
      setPop(true);
      setTimeout(() => setPop(false), 350);
    }
    try {
      const res = await api.setLike(post._id, next);
      onUpdate(post._id, { likedByMe: res.liked, likesCount: res.likesCount, likers: res.likers });
    } catch (err) {
      onUpdate(post._id, previous);
      toast(err.message, 'error');
    } finally {
      liking.current = false;
    }
  };

  const share = async () => {
    const payload = { title: `${post.username} on Pulse`, text: post.text || 'Check out this post on Pulse', url: window.location.origin };
    try {
      if (navigator.share) await navigator.share(payload);
      else {
        await navigator.clipboard.writeText(`${payload.text} - ${payload.url}`);
        toast('Copied to clipboard.', 'success');
      }
    } catch {
    }
  };

  const remove = async () => {
    setDeleting(true);
    try {
      await api.deletePost(post._id);
      onDelete(post._id);
      toast('Post deleted.', 'success');
    } catch (err) {
      toast(err.message, 'error');
      setDeleting(false);
      setConfirmDelete(false);
    }
  };

  const summary = likersLine(post);

  return (
    <article className="card post">
      <header className="post-head">
        <Avatar name={post.username} />
        <div className="post-meta">
          <strong>{post.username}</strong>
          <time dateTime={post.createdAt} title={new Date(post.createdAt).toLocaleString()}>{timeAgo(post.createdAt)}</time>
        </div>
        {user?.id === post.user && (
          <button className="icon-btn" onClick={() => setConfirmDelete(true)} aria-label="Delete post">
            <TrashIcon width={18} height={18} />
          </button>
        )}
      </header>

      {post.text && <p className="post-text">{renderRichText(post.text)}</p>}

      {post.image?.url && (
        <img className="post-image" src={mediaUrl(post.image.url)} alt={`Photo posted by ${post.username}`} loading="lazy" decoding="async" />
      )}

      {summary && (
        <button className="likers" onClick={() => setShowLikers(true)}>
          <HeartIcon filled width={14} height={14} /> {summary}
        </button>
      )}

      <div className="actions">
        <button className={`action${post.likedByMe ? ' liked' : ''}${pop ? ' pop' : ''}`} onClick={toggleLike} aria-pressed={post.likedByMe} aria-label={post.likedByMe ? 'Unlike' : 'Like'}>
          <HeartIcon filled={post.likedByMe} /> <span>{post.likesCount}</span>
        </button>
        <button className={`action${commentsOpen ? ' active' : ''}`} onClick={() => setCommentsOpen((o) => !o)} aria-expanded={commentsOpen} aria-label="Comments">
          <CommentIcon /> <span>{post.commentsCount}</span>
        </button>
        <button className="action" onClick={share} aria-label="Share">
          <ShareIcon /> <span>Share</span>
        </button>
      </div>

      <CommentSection post={post} onUpdate={onUpdate} composerOpen={commentsOpen} />

      {showLikers && <LikersModal postId={post._id} onClose={() => setShowLikers(false)} />}

      {confirmDelete && (
        <Modal title="Delete this post?" onClose={() => !deleting && setConfirmDelete(false)}>
          <p className="pad muted">This removes the post, its likes and its comments. It can't be undone.</p>
          <div className="modal-actions">
            <button className="btn btn-ghost" onClick={() => setConfirmDelete(false)} disabled={deleting}>Cancel</button>
            <button className="btn btn-danger" onClick={remove} disabled={deleting}>{deleting ? 'Deleting...' : 'Delete post'}</button>
          </div>
        </Modal>
      )}
    </article>
  );
}

export default memo(PostCard);
