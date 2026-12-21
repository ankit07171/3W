import { useEffect, useState } from 'react';
import { api } from '../api/client';
import { timeAgo } from '../utils/time';
import Avatar from './Avatar';
import Modal from './Modal';

export default function LikersModal({ postId, onClose }) {
  const [likes, setLikes] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.getLikes(postId).then((d) => setLikes(d.likes)).catch((e) => setError(e.message));
  }, [postId]);

  return (
    <Modal title="Liked by" onClose={onClose}>
      {error && <p className="muted pad">{error}</p>}
      {!error && !likes && <p className="muted pad">Loading...</p>}
      {likes && likes.length === 0 && <p className="muted pad">No likes yet.</p>}
      <ul className="people">
        {likes?.map((l) => (
          <li key={l.username}>
            <Avatar name={l.username} size={36} />
            <strong>{l.username}</strong>
            <span className="muted">{timeAgo(l.createdAt)}</span>
          </li>
        ))}
      </ul>
    </Modal>
  );
}
