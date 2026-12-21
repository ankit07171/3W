const ORIGIN = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');
const BASE = `${ORIGIN}/api`;
const TOKEN_KEY = 'pulse_token';

let token = localStorage.getItem(TOKEN_KEY);
let onUnauthorized = null;

export class ApiError extends Error {
  constructor(message, status, errors) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
}

export const getToken = () => token;
export const setToken = (t) => {
  token = t;
  if (t) localStorage.setItem(TOKEN_KEY, t);
  else localStorage.removeItem(TOKEN_KEY);
};
export const setUnauthorizedHandler = (fn) => {
  onUnauthorized = fn;
};

export const mediaUrl = (url) => (!url ? '' : /^(https?:|data:|blob:)/.test(url) ? url : `${ORIGIN}${url}`);

async function request(path, { method = 'GET', body, signal } = {}) {
  const isForm = body instanceof FormData;
  let res;
  try {
    res = await fetch(`${BASE}${path}`, {
      method,
      signal,
      headers: {
        ...(token && { Authorization: `Bearer ${token}` }),
        ...(body && !isForm && { 'Content-Type': 'application/json' }),
      },
      body: body ? (isForm ? body : JSON.stringify(body)) : undefined,
    });
  } catch (err) {
    if (err.name === 'AbortError') throw err;
    throw new ApiError("Can't reach the server. Check your connection and try again.", 0);
  }

  let data = null;
  try {
    data = await res.json();
  } catch {
  }

  if (!res.ok) {
    if (res.status === 401 && token && onUnauthorized) onUnauthorized();
    throw new ApiError(data?.message || 'Something went wrong. Please try again.', res.status, data?.errors);
  }
  return data;
}

const announce = (data) => {
  window.dispatchEvent(new Event('pulse:activity'));
  return data;
};

export const api = {
  signup: (body) => request('/auth/signup', { method: 'POST', body }),
  login: (body) => request('/auth/login', { method: 'POST', body }),
  me: () => request('/auth/me'),

  getPosts: ({ sort = 'latest', cursor, limit = 10, search, mine, signal } = {}) => {
    const q = new URLSearchParams({ sort, limit });
    if (cursor) q.set('cursor', cursor);
    if (search) q.set('q', search);
    if (mine) q.set('mine', '1');
    return request(`/posts?${q}`, { signal });
  },
  rewards: (since) => request(`/posts/rewards?since=${encodeURIComponent(since)}`),
  newCount: (since) => request(`/posts/new-count?since=${encodeURIComponent(since)}`),
  createPost: (formData) => request('/posts', { method: 'POST', body: formData }).then(announce),
  deletePost: (id) => request(`/posts/${id}`, { method: 'DELETE' }),

  setLike: (id, liked) => request(`/posts/${id}/like`, { method: 'PUT', body: { liked } }).then(announce),
  getLikes: (id) => request(`/posts/${id}/likes`),

  getComments: (id) => request(`/posts/${id}/comments`),
  addComment: (id, text) => request(`/posts/${id}/comments`, { method: 'POST', body: { text } }).then(announce),
  deleteComment: (id, commentId) => request(`/posts/${id}/comments/${commentId}`, { method: 'DELETE' }),
};
