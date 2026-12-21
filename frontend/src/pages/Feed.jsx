import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../api/client';
import Composer from '../components/Composer';
import { SearchIcon } from '../components/Icons';
import PostCard from '../components/PostCard';
import RewardsCard from '../components/RewardsCard';
import SkeletonCard from '../components/Skeleton';
import { useAuth } from '../context/AuthContext';
import useInfiniteScroll from '../hooks/useInfiniteScroll';

const POLL_MS = 30000;

const FILTERS = [
  { key: 'latest', label: 'All Post', query: { sort: 'latest' } },
  { key: 'liked', label: 'Most Liked', query: { sort: 'liked' } },
  { key: 'commented', label: 'Most Commented', query: { sort: 'commented' } },
  { key: 'mine', label: 'My Posts', query: { sort: 'latest', mine: true }, authOnly: true },
];

export default function Feed() {
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const requested = params.get('f');
  const filter = FILTERS.find((f) => f.key === requested && (!f.authOnly || user)) || FILTERS[0];
  const search = (params.get('q') || '').trim();

  const [searchText, setSearchText] = useState(search);
  const [posts, setPosts] = useState([]);
  const [cursor, setCursor] = useState(null);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');
  const [slow, setSlow] = useState(false);
  const [newCount, setNewCount] = useState(0);

  const newestRef = useRef(new Date().toISOString());
  const requestId = useRef(0);
  const busyMore = useRef(false);

  const query = { ...filter.query, search: search || undefined };
  const queryKey = JSON.stringify(query);

  const loadFirst = useCallback(async () => {
    const id = ++requestId.current;
    setLoading(true);
    setError('');
    setNewCount(0);
    try {
      const data = await api.getPosts(JSON.parse(queryKey));
      if (id !== requestId.current) return;
      setPosts(data.posts);
      setCursor(data.nextCursor);
      setHasMore(data.hasMore);
      newestRef.current = data.posts[0]?.createdAt || new Date().toISOString();
    } catch (err) {
      if (id === requestId.current) setError(err.message);
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }, [queryKey]);

  useEffect(() => {
    loadFirst();
  }, [loadFirst]);

  useEffect(() => setSearchText(search), [search]);

  useEffect(() => {
    if (!loading) return setSlow(false);
    const timer = setTimeout(() => setSlow(true), 3500);
    return () => clearTimeout(timer);
  }, [loading]);

  const loadMore = useCallback(async () => {
    if (busyMore.current || !hasMore || !cursor) return;
    busyMore.current = true;
    setLoadingMore(true);
    const id = requestId.current;
    try {
      const data = await api.getPosts({ ...JSON.parse(queryKey), cursor });
      if (id !== requestId.current) return;
      setPosts((prev) => {
        const seen = new Set(prev.map((p) => p._id));
        return [...prev, ...data.posts.filter((p) => !seen.has(p._id))];
      });
      setCursor(data.nextCursor);
      setHasMore(data.hasMore);
    } catch (err) {
      setError(err.message);
      setHasMore(false);
    } finally {
      busyMore.current = false;
      setLoadingMore(false);
    }
  }, [queryKey, cursor, hasMore]);

  const sentinel = useInfiniteScroll(loadMore, hasMore && !loading && !error, posts.length);

  const pollable = filter.key === 'latest' && !search;
  useEffect(() => {
    if (!pollable || loading || error) return undefined;
    const timer = setInterval(async () => {
      if (document.hidden) return;
      try {
        const { count } = await api.newCount(newestRef.current);
        setNewCount(count);
      } catch {
      }
    }, POLL_MS);
    return () => clearInterval(timer);
  }, [pollable, loading, error]);

  const showNew = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    loadFirst();
  };

  const setFilter = (key) => {
    const next = new URLSearchParams(params);
    if (key === 'latest') next.delete('f');
    else next.set('f', key);
    setParams(next);
  };

  const submitSearch = (e) => {
    e.preventDefault();
    const next = new URLSearchParams(params);
    if (searchText.trim()) next.set('q', searchText.trim());
    else next.delete('q');
    setParams(next);
  };

  const updatePost = useCallback((id, patch) => {
    setPosts((list) => list.map((p) => (p._id === id ? { ...p, ...(typeof patch === 'function' ? patch(p) : patch) } : p)));
  }, []);
  const removePost = useCallback((id) => setPosts((list) => list.filter((p) => p._id !== id)), []);
  const addPost = useCallback((post) => {
    setPosts((list) => [post, ...list]);
    newestRef.current = post.createdAt;
  }, []);

  return (
    <div className="feed">
      <form className="search" onSubmit={submitSearch} role="search">
        <input
          type="search"
          value={searchText}
          placeholder="Search users, posts..."
          aria-label="Search users and posts"
          onChange={(e) => setSearchText(e.target.value)}
        />
        <button className="search-btn" aria-label="Search"><SearchIcon width={24} height={24} /></button>
      </form>

      {user ? (
        <>
          <RewardsCard />
          <Composer onCreated={addPost} />
        </>
      ) : (
        <section className="card join">
          <h1>See what people are sharing.</h1>
          <p>Create a free account to post, like, comment and earn daily points.</p>
          <div className="join-actions">
            <Link className="btn btn-primary" to="/signup">Create account</Link>
            <Link className="btn btn-ghost" to="/login">Log in</Link>
          </div>
        </section>
      )}

      <div className="chips" role="tablist" aria-label="Filter posts">
        {FILTERS.filter((f) => !f.authOnly || user).map((f) => (
          <button key={f.key} role="tab" aria-selected={filter.key === f.key} className={filter.key === f.key ? 'chip-tab active' : 'chip-tab'} onClick={() => setFilter(f.key)}>
            {f.label}
          </button>
        ))}
      </div>

      {search && <p className="notice">Results for "{search}"</p>}

      {newCount > 0 && pollable && (
        <button className="new-banner" onClick={showNew}>
          {newCount >= 100 ? '99+' : newCount} new post{newCount > 1 ? 's' : ''} - show
        </button>
      )}

      {loading && (
        <>
          {slow && <p className="notice">Waking the server up. The first load can take up to a minute on free hosting.</p>}
          <SkeletonCard />
          <SkeletonCard />
        </>
      )}

      {!loading && error && posts.length === 0 && (
        <div className="card empty">
          <h2>Couldn't load the feed</h2>
          <p>{error}</p>
          <button className="btn btn-primary" onClick={loadFirst}>Try again</button>
        </div>
      )}

      {!loading && !error && posts.length === 0 && (
        <div className="card empty">
          <h2>{search ? 'No matches' : filter.key === 'mine' ? "You haven't posted yet" : 'No posts yet'}</h2>
          <p>{search ? 'Try a different word or username.' : user ? 'Write one above and earn +100 points.' : 'Sign up and be the first to post.'}</p>
        </div>
      )}

      {posts.map((post) => (
        <PostCard key={post._id} post={post} onUpdate={updatePost} onDelete={removePost} />
      ))}

      {hasMore && <div ref={sentinel} className="sentinel" />}
      {loadingMore && <SkeletonCard />}
      {error && posts.length > 0 && (
        <p className="notice">
          {error} <button className="link-btn" onClick={() => { setError(''); setHasMore(true); }}>Retry</button>
        </p>
      )}
      {!loading && !hasMore && posts.length > 0 && !error && <p className="end">You're all caught up.</p>}
    </div>
  );
}
