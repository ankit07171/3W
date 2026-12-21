# Pulse - Mini Social Post Application

A TaskPlanet-style social feed: sign up, post text and/or a photo, browse a public feed, like and comment — with instant UI updates.

**Stack:** React (Vite) · Node.js + Express (ES modules, `import`/`export`) · MongoDB (Mongoose) · Plain CSS (no Tailwind)

```text
pulse-social/
├── backend/       # Express REST API -> deploy to Render
├── frontend/      # React app -> deploy to Vercel or Netlify
├── render.yaml    # Optional Render blueprint
└── README.md
```

---

## 1. Features

### Core Requirements

| Requirement | Implementation |
| :--- | :--- |
| **Signup / login with email + password** | `bcrypt`-hashed passwords, JWT session, stored in the `users` collection |
| **Create post: text, image, or both** | Either is accepted; the server rejects empty posts |
| **Public feed with user info & counts** | Visible without logging in; username, content, like, and comment counts shown on every card |
| **Like and comment on any post** | Usernames of likers and commenters are embedded directly on the post |
| **Instant like/comment updates** | Optimistic UI: updates immediately on screen and rolls back automatically if the request fails |
| **Strict two-collection schema** | Only `users` and `posts` collections (likes and comments are embedded in `posts`) |

### Additional Highlights

- **Keyset (cursor) pagination + infinite scroll:** Remains stable even when new posts arrive while scrolling, and stays fast at any depth (no `skip`).
- **TaskPlanet-style Social UI:** "Social" header with points chip and progress-ring avatar, search bar, *Daily Social Rewards* card, *Create Post* card, filter chips (*All Post* / *Most Liked* / *Most Commented* / *My Posts*), floating **+** button, and bottom tab bar. Dark mode by default with a light theme toggle.
- **Computed daily rewards:** `+100` for the first post of the day and `+5` per post both liked and commented on (max 15). Derived dynamically from the `posts` collection to preserve the two-collection architecture.
- **URL-synced search & filters:** Search users/posts (`?q=`) and filter states persist in the URL so refreshing or sharing links preserves the view. *Most Liked* and *Most Commented* leverage denormalized counters with matching indexes.
- **"N new posts" banner:** Polls every 30s (only while the browser tab is visible) instead of shifting content under your cursor.
- **Interactive likers summary:** Displays *"Liked by sam, riya and 3 others"*; tapping opens a modal listing everyone who liked the post.
- **Idempotent likes:** `PUT /like { liked: true | false }` prevents accidental state flips on double-taps or network retries; counters update via atomic MongoDB operators.
- **Client-side image compression:** Compresses images to max `1600px` at `82%` JPEG quality (a 6 MB phone photo uploads at ~300 KB). Supports drag-and-drop and clipboard screenshot pasting.
- **Flexible image storage:** Uses Cloudinary when `CLOUDINARY_URL` is provided; otherwise stores images in MongoDB and serves them with long-lived cache headers for zero-setup free hosting.
- **Polish & Security:** Delete own posts/comments, native share sheet / link copy, hashtag highlighting, safe React-element auto-linking (no `dangerouslySetInnerHTML`), character counter, skeleton loaders, toasts, accessible modals, wake-up banner for sleeping free-tier servers, `helmet`, CORS allow-list, rate limiting, input validation, and ownership checks.

---

## 2. Run Locally

### Prerequisites

- **Node.js 20.19+** (Node 22 recommended) — check with `node -v`
- **MongoDB:** Either a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster or a local instance at `mongodb://127.0.0.1:27017`

### Step 1 — Backend

```bash
cd backend
npm install
cp .env.example .env   # Windows PowerShell: copy .env.example .env
```

Open `backend/.env` and configure at minimum:

```env
MONGODB_URI=mongodb://127.0.0.1:27017/pulse
JWT_SECRET=<long-random-string>
```

Generate a secure secret:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Start the API server:

```bash
npm run dev   # auto-restarts on file changes (or use: npm start)
```

Verify the server is running by visiting `http://localhost:5000/api/health`.

*(Optional)* Seed demo users and posts:

```bash
npm run seed
```
*(Demo login: `aarav@pulse.demo` / `Password123`)*

### Step 2 — Frontend (new terminal)

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`. Leave `VITE_API_URL` empty during local development—Vite automatically proxies `/api` requests to port `5000`.

### Quick Verification Flow

1. Sign up to land on the feed with the post composer.
2. Create a text-only post, an image-only post, and a combined post. Verify that empty submissions remain disabled.
3. Open a private/incognito window, register a second user, and like/comment on the first user's posts.
4. Return to the first window: the **"N new posts"** banner will appear within 30 seconds, and tapping the **"Liked by"** text will display the full list of likers.

---

## 3. Environment Variables

### `backend/.env`

| Variable | Required | Description |
| :--- | :--- | :--- |
| `MONGODB_URI` | Yes | MongoDB connection string |
| `JWT_SECRET` | Yes | Secret key for signing JWTs (16+ characters) |
| `CLIENT_URL` | Production | Comma-separated allowed frontend origins (no trailing slash). Defaults to `http://localhost:5173` |
| `PORT` | No | Defaults to `5000` (automatically assigned by Render) |
| `JWT_EXPIRES_IN` | No | Token lifespan. Defaults to `7d` |
| `CLOUDINARY_URL` | No | Format: `cloudinary://<key>:<secret>@<cloud_name>`. If omitted, images are stored in MongoDB |

### `frontend/.env` *(only required for production builds)*

| Variable | Description |
| :--- | :--- |
| `VITE_API_URL` | Deployed backend origin (e.g., `https://pulse-api.onrender.com`) — **no trailing slash, no `/api`** |

---

## 4. Data Model (Two Collections)

```javascript
// users collection
{
  username: String, // unique, case-insensitive
  email: String,    // unique
  password: String, // bcrypt hash
  createdAt: Date
}

// posts collection
{
  user: ObjectId,
  username: String,
  text: String,
  image: {
    url: String,
    publicId: String, // optional (Cloudinary)
    contentType: String,
    data: Buffer      // optional (MongoDB fallback)
  },
  likes: [{ user: ObjectId, username: String, createdAt: Date }],
  likesCount: Number,
  comments: [{ _id: ObjectId, user: ObjectId, username: String, text: String, createdAt: Date }],
  commentsCount: Number,
  createdAt: Date
}
```

**Indexes:**
- `{ createdAt: -1, _id: -1 }` — latest feed & cursor pagination
- `{ likesCount: -1, commentsCount: -1, createdAt: -1 }` — popular sorting
- `{ user: 1 }` — user-specific queries

---

## 5. Deployment (Free Tiers)

Follow these steps **in order**, as each service requires the live URL from the previous step.

### 5.1 Push to GitHub

```bash
cd pulse-social
git init
git add .
git commit -m "Pulse: mini social post app"
git branch -M main
git remote add origin https://github.com/<your-username>/<your-repo>.git
git push -u origin main
```

> **Note:** `.env` files are git-ignored. Never commit secrets to version control.

### 5.2 Backend — Render

1. Go to [Render](https://render.com) → **New +** → **Web Service** and connect your GitHub repository.
2. Configure the service:
   - **Root Directory:** `backend`
   - **Runtime:** `Node`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Instance Type:** `Free`
3. Add **Environment Variables**:
   - `MONGODB_URI` = your MongoDB Atlas connection string
   - `JWT_SECRET` = a long random string
   - `NODE_ENV` = `production`
   - `NODE_VERSION` = `22`
   - `CLIENT_URL` = `http://localhost:5173` *(placeholder; update in Step 5.4)*
   - `CLOUDINARY_URL` = *(optional)*
4. Click **Deploy**. Once live, verify `https://<your-service>.onrender.com/api/health` returns `{"status":"ok",...}`. *(Alternatively, use the included `render.yaml` Blueprint.)*
 

### 5.4 Connect Frontend & Backend (CORS)

1. Return to your service dashboard on **Render** → **Environment**.
2. Update `CLIENT_URL` to your deployed frontend URL (e.g., `https://pulse-yourname.vercel.app` — no trailing slash; comma-separate multiple URLs if needed).
3. Render will automatically redeploy with the updated CORS allow-list.

> **Free-Tier Cold Starts:** Render's free tier spins down after ~15 minutes of inactivity. The first request may take 30–60 seconds, during which the UI displays a *"Waking the server up"* notice.

--- 