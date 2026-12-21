# Pulse - Mini Social Post Application

A TaskPlanet-style social feed: sign up, post text and/or a photo, browse a public
feed, like and comment - with instant UI updates.

**Stack:** React (Vite) - Node.js + Express (ES modules, `import`/`export`) - MongoDB (Mongoose) - plain CSS (no Tailwind)

```
pulse-social/
├── backend/    Express REST API  -> deploy to Render
├── frontend/   React app         -> deploy to Vercel or Netlify
├── render.yaml optional Render blueprint
└── README.md
```

---

## 1. Features

**Required by the assignment**

| Requirement | How it is done |
|---|---|
| Signup / login with email + password | bcrypt-hashed passwords, JWT session, stored in the `users` collection |
| Create post: text, image or both | Either is enough; the server rejects an empty post |
| Public feed with username, content, like and comment counts | Visible without logging in; counts shown on every card |
| Like and comment on any post | Usernames of likers and commenters are saved on the post |
| Instant like/comment updates | Optimistic UI: the screen changes immediately, rolls back if the request fails |
| Only two MongoDB collections | `users` and `posts` (likes and comments are embedded in the post) |

**Extras that go beyond the brief**

- **Keyset (cursor) pagination + infinite scroll** - stable even when new posts arrive while you scroll, and fast at any depth (no `skip`).
- **TaskPlanet-style Social screen** - "Social" header with points chip and progress-ring avatar, search bar, *Daily Social Rewards* card, *Create Post* card, filter chips (All Post / Most Liked / Most Commented / My Posts), floating **+** button and bottom tab bar. Dark by default, light theme via the moon button.
- **Daily rewards computed, not stored** - +100 for the first post of the day, +5 per post you both liked and commented on (max 15). Derived from the `posts` collection on demand, so the two-collection rule still holds.
- **Search** users/posts (`?q=`), and filters kept in the URL so refresh/share keeps them.
- Most Liked / Most Commented use denormalised counters with matching indexes.
- **"N new posts" banner** - polls every 30 s (only while the tab is visible) instead of shoving content under your thumb.
- **"Liked by sam, riya and 3 others"** line; tap it to see every username who liked.
- **Idempotent likes** - `PUT /like {liked:true|false}` can never flip by accident on a double-tap or retry; counters are updated with atomic operators.
- **Client-side image compression** (max 1600 px, JPEG 82 %) - a 6 MB phone photo uploads as roughly 300 KB. Drag & drop and paste-a-screenshot also work.
- **Flexible image storage** - Cloudinary when `CLOUDINARY_URL` is set, otherwise stored in MongoDB and served with long-lived cache headers. Works on free hosting with zero extra setup.
- Delete your own posts and comments, share button (native share sheet or copy), hashtag highlighting, safe auto-linking, character counter, dark mode, skeleton loaders, toasts, accessible modals.
- **Free-tier friendly** - if the API is asleep, the UI says so instead of showing a blank page.
- Security basics: helmet, CORS allow-list, rate limiting, input validation, password hashing, ownership checks on every delete.

---

## 2. Run it locally

### Prerequisites
- **Node.js 20.19+** (22 recommended) - check with `node -v`
- A MongoDB database: either [MongoDB Atlas](https://www.mongodb.com/atlas) (free) or a local MongoDB on `mongodb://127.0.0.1:27017`

### Step 1 - Backend
```bash
cd backend
npm install
cp .env.example .env        # Windows PowerShell: copy .env.example .env
```
Open `backend/.env` and set at least:
```
MONGODB_URI=mongodb://127.0.0.1:27017/pulse     # or your Atlas connection string
JWT_SECRET=<long random string>
```
Generate a secret with: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`

Start the API:
```bash
npm run dev                 # auto-restarts on change   (or: npm start)
```
You should see `MongoDB connected` and `Pulse API listening on port 5000`.
Check it: open <http://localhost:5000/api/health>.

*(Optional)* load demo users and posts: `npm run seed` (log in with `aarav@pulse.demo` / `Password123`).

### Step 2 - Frontend (new terminal)
```bash
cd frontend
npm install
npm run dev
```
Open <http://localhost:5173>. Leave `VITE_API_URL` empty locally: Vite proxies `/api` to port 5000, so no CORS setup is needed.

### Quick test script
1. Sign up -> you land on the feed with the composer.
2. Write a post with text, another with only a photo, another with both. Try posting nothing (the button stays disabled).
3. Open the site in a private window (or second browser), sign up as another user, like and comment on the first user's posts.
4. Back in the first window, the "new posts" banner appears within 30 s; tap the "Liked by" line to see usernames.

---

## 3. Environment variables

**backend/.env**

| Variable | Required | Description |
|---|---|---|
| `MONGODB_URI` | yes | MongoDB connection string |
| `JWT_SECRET` | yes | Secret for signing tokens (16+ chars) |
| `CLIENT_URL` | in production | Frontend origin(s) allowed by CORS, comma-separated, no trailing slash. Default `http://localhost:5173` |
| `PORT` | no | Default 5000 (Render sets it automatically) |
| `JWT_EXPIRES_IN` | no | Default `7d` |
| `CLOUDINARY_URL` | no | `cloudinary://<key>:<secret>@<cloud_name>`. Empty = images are stored in MongoDB |

**frontend/.env** (only needed when deployed)

| Variable | Description |
|---|---|
| `VITE_API_URL` | Backend origin, e.g. `https://pulse-api.onrender.com` - **no trailing slash, no `/api`** |

---

 
 
### Data model (two collections)

```js
users: { username (unique, case-insensitive), email (unique), password (bcrypt hash), createdAt }

posts: {
  user, username, text, image: { url, publicId?, contentType, data? },
  likes:    [{ user, username, createdAt }],     likesCount,
  comments: [{ _id, user, username, text, createdAt }], commentsCount,
  createdAt
}
```
Indexes: `{createdAt:-1,_id:-1}` (latest feed), `{likesCount:-1,commentsCount:-1,createdAt:-1}` (popular), `{user:1}`.

---

## 5. Deployment (all free tiers)

Do these **in order**, because each step needs a URL from the previous one.
  
### 5.3 Push to GitHub (public repo)
```bash
cd pulse-social
git init
git add .
git commit -m "Pulse: mini social post app"
git branch -M main
git remote add origin https://github.com/<you>/<repo>.git
git push -u origin main
```
`.env` files are git-ignored - never commit secrets. The repo has separate `frontend/` and `backend/` folders as required.

### 5.4 Backend - Render
1. <https://render.com> -> **New +** -> **Web Service** -> connect your GitHub repo.
2. Settings:
   - **Root Directory:** `backend`
   - **Runtime:** Node
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Instance type:** Free
3. **Environment** variables:
   - `MONGODB_URI` = your Atlas string
   - `JWT_SECRET` = a long random string
   - `NODE_ENV` = `production`
   - `NODE_VERSION` = `22`
   - `CLIENT_URL` = *(add after step 5.5; for now put `http://localhost:5173`)*
   - `CLOUDINARY_URL` = *(optional)*
4. Deploy. When it is live, open `https://<your-service>.onrender.com/api/health` - you should see `{"status":"ok"...}`.

(Alternative: `render.yaml` in the repo root defines the same service as a Blueprint.)

### 5.5 Frontend - Vercel (or Netlify)

**Vercel**
1. <https://vercel.com> -> **Add New** -> **Project** -> import the repo.
2. **Root Directory:** `frontend`. Framework preset: Vite (auto-detected; build `npm run build`, output `dist`).
3. **Environment Variables:** `VITE_API_URL` = `https://<your-service>.onrender.com`
4. Deploy. `vercel.json` already makes page refreshes work.

**Netlify**
1. <https://netlify.com> -> **Add new site** -> **Import from Git**.
2. **Base directory:** `frontend` - Build command `npm run build` - Publish directory `frontend/dist` (`netlify.toml` and `public/_redirects` are included).
3. **Site configuration -> Environment variables:** `VITE_API_URL` = your Render URL. Deploy.

### 5.6 Connect them (CORS) - do not skip
Go back to Render -> your service -> **Environment** -> set
`CLIENT_URL` = your frontend URL, e.g. `https://pulse-yourname.vercel.app` (no trailing slash; add several separated by commas, e.g. a custom domain).
Render redeploys automatically. Open the frontend, sign up, post - done.

> **Free-tier note:** Render's free service sleeps after ~15 minutes idle; the first request can take 30-60 s. The app shows a "Waking the server up" message. Open the site once before sharing the link with reviewers.

### 5.7 Submission checklist
- [ ] Public GitHub repo with `frontend/` and `backend/` folders
- [ ] Frontend live URL (Vercel/Netlify) - opens and shows the feed
- [ ] Backend live URL (Render) - `/api/health` returns ok
- [ ] Sign up, post (text / image / both), like, comment all work on the **deployed** site
- [ ] Submit the Round 1 form: <https://forms.gle/eriRaMuN8Tu6t4Rs7> - **deadline 21 Dec 2026**

---

## 6. Code tour (for reviewers)

```
backend/src
  app.js, server.js        app wiring (helmet, CORS, rate limit) / boot + graceful shutdown
  models/                  User.js, Post.js  (the two collections)
  controllers/             authController.js, postController.js (feed aggregation lives here)
  middleware/              auth (JWT), upload (multer), error (central error handler)
  routes/ utils/ seed.js   routing, ApiError/asyncHandler/cloudinary helpers, demo data

frontend/src
  api/client.js            fetch wrapper + one function per endpoint
  context/                 AuthContext (session), ToastContext
  pages/                   Feed.jsx (pagination, polling), AuthPage.jsx (login + signup)
  components/              PostCard, CommentSection, Composer, LikersModal, Modal, Navbar, ...
  hooks/ utils/ styles/    useInfiniteScroll, useTheme / time, richText, image compression / CSS
```

Key decisions
- **Embedded likes/comments** satisfy the two-collection rule and make a post card a single read. The feed uses an aggregation that returns only counts, the last 3 likers, the last 2 comments and `likedByMe`; the full lists load on demand. (Embedding is ideal at this scale; a production system with viral posts would move comments to their own collection.)
- **Keyset pagination** avoids duplicates/skips that offset pagination causes when the list changes mid-scroll.
- **Stable callbacks + `React.memo`** on `PostCard` so liking one post does not re-render the whole feed.
- **No raw HTML** is ever injected: hashtags and links are produced as React elements, so user content cannot run scripts.

---

## 7. Troubleshooting

| Symptom | Fix |
|---|---|
| Backend exits with "MONGODB_URI is not set" | Create `backend/.env` from `.env.example` |
| `MongooseServerSelectionError` | Atlas: allow your IP / `0.0.0.0/0`, check user/password, URL-encode special characters |
| Browser console shows a CORS error | `CLIENT_URL` on Render must exactly match the frontend origin (https, no trailing slash) |
| Frontend calls `localhost` or returns 404 on `/api` after deploy | Set `VITE_API_URL` and **redeploy** (Vite bakes env vars in at build time) |
| Images do not appear on the deployed site | Make sure `VITE_API_URL` is set; with Cloudinary, check `CLOUDINARY_URL` |
| First request is very slow | Render free instance was asleep; wait ~1 minute |
| "Image is too large" | Server limit is 3 MB after in-browser compression; use a smaller image |
| Refreshing `/login` gives 404 on Netlify/Vercel | Keep `netlify.toml` / `vercel.json` (SPA fallback) in `frontend/` |

MIT licensed. Built for the 3W Full Stack Internship assignment.
#   3 W  
 