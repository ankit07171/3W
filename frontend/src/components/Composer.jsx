import { useEffect, useRef, useState } from 'react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useRewards } from '../context/RewardsContext';
import { useToast } from '../context/ToastContext';
import { compressImage } from '../utils/image';
import { CameraIcon, CloseIcon, SendIcon, SmileIcon, StarIcon } from './Icons';

const MAX = 1000;
const MAX_INPUT_BYTES = 12 * 1024 * 1024;
const MAX_UPLOAD_BYTES = 3 * 1024 * 1024;
const EMOJIS = ['😀', '😂', '😍', '🔥', '👏', '🎉', '🙏', '❤️', '😎', '🤔', '😢', '👍'];

export default function Composer({ onCreated }) {
  const { user } = useAuth();
  const { rewards } = useRewards();
  const toast = useToast();
  const [text, setText] = useState('');
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState('');
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [emojiOpen, setEmojiOpen] = useState(false);
  const input = useRef(null);
  const area = useRef(null);

  useEffect(() => {
    if (!file) return setPreview('');
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  useEffect(() => {
    const el = area.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 260)}px`;
  }, [text]);

  const pick = async (picked) => {
    if (!picked) return;
    if (!picked.type.startsWith('image/')) return toast('Please choose an image file.', 'error');
    if (picked.size > MAX_INPUT_BYTES) return toast('That image is over 12 MB. Try a smaller one.', 'error');
    try {
      const ready = await compressImage(picked);
      if (ready.size > MAX_UPLOAD_BYTES) return toast('Image is still over 3 MB after compression.', 'error');
      setFile(ready);
    } catch (err) {
      toast(err.message, 'error');
    }
  };

  const remaining = MAX - text.length;
  const canPost = (text.trim() || file) && remaining >= 0 && !busy;

  const submit = async () => {
    if (!canPost) return;
    setBusy(true);
    try {
      const form = new FormData();
      form.append('text', text.trim());
      if (file) form.append('image', file);
      const { post } = await api.createPost(form);
      setText('');
      setFile(null);
      setEmojiOpen(false);
      onCreated(post);
      toast('Posted!', 'success');
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section
      className={`card composer${dragging ? ' dragging' : ''}`}
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        pick(e.dataTransfer.files?.[0]);
      }}
    >
      <h2 className="composer-title">Create Post</h2>

      {rewards && !rewards.postedToday && (
        <div className="bonus">
          <StarIcon filled width={20} height={20} /> First post of the day gets +100 Points!
        </div>
      )}

      <textarea
        id="composer-text"
        ref={area}
        value={text}
        rows={2}
        placeholder="What's on your mind?"
        aria-label={`Post text, writing as ${user.username}`}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => (e.ctrlKey || e.metaKey) && e.key === 'Enter' && submit()}
        onPaste={(e) => {
          const img = [...e.clipboardData.files].find((f) => f.type.startsWith('image/'));
          if (img) {
            e.preventDefault();
            pick(img);
          }
        }}
      />
      <hr className="rule" />

      {preview && (
        <div className="preview">
          <img src={preview} alt="Selected upload preview" />
          <button className="preview-remove" onClick={() => setFile(null)} aria-label="Remove image">
            <CloseIcon width={16} height={16} />
          </button>
        </div>
      )}

      {emojiOpen && (
        <div className="emoji-tray">
          {EMOJIS.map((em) => (
            <button key={em} type="button" onClick={() => setText((t) => t + em)} aria-label={`Insert ${em}`}>{em}</button>
          ))}
        </div>
      )}

      <div className="composer-bar">
        <button className="tool" onClick={() => input.current?.click()} disabled={busy} aria-label="Add photo">
          <CameraIcon width={30} height={30} />
        </button>
        <button className={`tool${emojiOpen ? ' on' : ''}`} onClick={() => setEmojiOpen((o) => !o)} aria-label="Add emoji" aria-expanded={emojiOpen}>
          <SmileIcon width={30} height={30} />
        </button>
        <input
          ref={input}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          hidden
          onChange={(e) => {
            pick(e.target.files?.[0]);
            e.target.value = '';
          }}
        />
        <span className={`counter${remaining < 0 ? ' over' : remaining < 100 ? ' warn' : ''}`}>
          {text.length > 0 && `${remaining}`}
        </span>
        <button className="btn btn-post" onClick={submit} disabled={!canPost}>
          <SendIcon width={22} height={22} /> {busy ? 'Posting...' : 'Post'}
        </button>
      </div>
    </section>
  );
}
