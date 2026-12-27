# TapFeed

A mini social post app. Sign up, share a post with text, a photo or both, and see everyone's posts in one feed. Like and comment on posts, and the page updates right away without a reload.

## Live demo

| | URL |
| - | --- |
| **App (frontend, Vercel)** | https://tapfeed-pi.vercel.app |
| **API (backend, Render)** | https://tapfeed-api.onrender.com/api/health |

> **Note:** the backend runs on Render's free plan, which goes to sleep after 15 minutes without traffic. The first request after that can take about 50 seconds while the server wakes up; after that the app is fast.

## Screenshots

**Login**

![Login](docs/screenshots/login.png)

<img width="1830" height="897" alt="image" src="https://github.com/user-attachments/assets/5a8b1c77-8fff-41bf-b77a-b22931af27c4" />


**Feed** (a post with a photo uploaded to Cloudinary)

![Feed](docs/screenshots/feed.png)

<img width="650" height="903" alt="image" src="https://github.com/user-attachments/assets/6c11f734-3b22-444b-b6b2-a6b0fe21a30e" />


**Mobile**

<img src="docs/screenshots/mobile.png" alt="Mobile" width="300">

## Features

- **Accounts:** sign up and log in with email and password. Passwords are hashed with bcrypt, and sessions use JWT.
- **Protected pages:** the feed needs a login. The token is kept in `localStorage`, so a page reload keeps you logged in, and Logout clears it. An expired token logs you out automatically.
- **Create posts:** text, an image, or both. At least one is required. You see a preview of the image before posting. Images are uploaded to Cloudinary.
- **Public feed:** posts from all users, newest first, with a "Load more" button.
- **Likes:** tap to like, tap again to unlike. You see the count and who liked the post ("Liked by Asha, Ravi and 3 others").
- **Comments:** comment on any post. Each comment shows the commenter's name. Long threads show the latest two comments, with a "View all" button.
- **Instant updates:** after a like or comment, the post is replaced with the updated post the API returns. No reload.
- **Loading, error and empty states:** skeleton cards while loading, an error with a Retry button, and an empty state when there are no posts.
- **Responsive:** works on phones and desktops, built with Material UI. No Tailwind.

## Tech stack

| Layer    | Tech |
| -------- | ---- |
| Frontend | React 19 (Vite 7), Material UI 9, React Router 7, Axios |
| Backend  | Node.js, Express 5 |
| Database | MongoDB with Mongoose 9 (two collections: `users`, `posts`) |
| Auth     | JWT (`jsonwebtoken`), `bcryptjs` |
| Images   | Multer (memory storage) → Cloudinary |
| Tests    | Jest + Supertest + mongodb-memory-server (backend), Vitest + React Testing Library (frontend) |

## Project structure

```
tapfeed/
├── backend/
│   ├── app.js                 Express app: CORS, JSON, routes, error handling
│   ├── server.js              Entry point: checks env, connects MongoDB, starts the server
│   ├── config/cloudinary.js   Cloudinary setup + uploadImage(buffer)
│   ├── controllers/           Route logic (auth, posts)
│   ├── middleware/            auth (JWT), upload (multer), errorHandler
│   ├── models/                User, Post (likes and comments are stored inside each post)
│   ├── routes/                /api/auth, /api/posts
│   ├── utils/httpError.js     Helper to throw errors with an HTTP status
│   └── tests/                 Jest + Supertest tests (in-memory MongoDB)
└── frontend/
    └── src/
        ├── api/api.js         Axios instance: base URL, auth header, 401 handling
        ├── components/        Navbar, CreatePost, PostCard, CommentSection, route guards…
        ├── context/           AuthContext + AuthProvider (login, signup, logout)
        ├── hooks/useAuth.js
        ├── pages/             Feed, Login, Signup
        ├── utils/             time formatting, validation, localStorage helpers
        └── theme.js           MUI theme
```

## Getting started

### Prerequisites

- Node.js 20 or newer
- MongoDB: a local install or a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster
- A free [Cloudinary](https://cloudinary.com/) account, for image uploads. Without it, text posts still work.

### 1. Backend

```bash
cd backend
npm install
cp .env.example .env     # then fill in the values (see below)
npm run dev              # starts on http://localhost:5000
```

Check it's running: open http://localhost:5000/api/health. It should show `{"status":"ok","db":"connected"}`.

### 2. Frontend

In a second terminal:

```bash
cd frontend
npm install
cp .env.example .env
npm run dev              # opens on http://localhost:5173
```

Open http://localhost:5173, create an account, and post something.

## Environment variables

**backend/.env**

| Variable | Required | Description |
| -------- | -------- | ----------- |
| `MONGO_URI` | yes | MongoDB connection string, e.g. `mongodb://127.0.0.1:27017/tapfeed` or an Atlas URI |
| `JWT_SECRET` | yes | Long random string used to sign tokens. Generate one: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` |
| `CLOUDINARY_CLOUD_NAME` | for images | From your Cloudinary dashboard |
| `CLOUDINARY_API_KEY` | for images | From your Cloudinary dashboard |
| `CLOUDINARY_API_SECRET` | for images | From your Cloudinary dashboard |
| `PORT` | no | API port, default `5000` |
| `CLIENT_URL` | no | Frontend URL allowed by CORS, default `http://localhost:5173`. Separate several with commas. |
| `JWT_EXPIRES_IN` | no | Token lifetime, default `7d` |

If the Cloudinary values are missing, the server still starts and prints a warning. Text posts work, and an image upload returns a clear `503` message.

**frontend/.env**

| Variable | Description |
| -------- | ----------- |
| `VITE_API_URL` | Backend base URL including `/api`, e.g. `http://localhost:5000/api` |

## API

Base URL: `http://localhost:5000/api`. All responses are JSON. Errors look like `{ "message": "...", "errors"?: { "field": "..." } }`.

Routes marked 🔒 need the header `Authorization: Bearer <token>`.

| Method | Endpoint | Auth | Description |
| ------ | -------- | ---- | ----------- |
| GET  | `/health` | | Server and database status |
| POST | `/auth/signup` | | Create an account |
| POST | `/auth/login` | | Log in |
| GET  | `/auth/me` | 🔒 | The logged-in user (used to check a stored token) |
| GET  | `/posts?page=1&limit=10` | | Public feed, newest first (`limit` max 50) |
| POST | `/posts` | 🔒 | Create a post (`multipart/form-data`) |
| POST | `/posts/:id/like` | 🔒 | Toggle your like |
| POST | `/posts/:id/comment` | 🔒 | Add a comment |

### Auth

```http
POST /api/auth/signup
Content-Type: application/json

{ "name": "Asha Patel", "email": "asha@example.com", "password": "secret123" }
```

```json
201 Created
{
  "token": "eyJhbGciOi...",
  "user": { "id": "665f...", "name": "Asha Patel", "email": "asha@example.com", "createdAt": "..." }
}
```

`POST /api/auth/login` takes `{ email, password }` and returns the same shape with `200`.

Validation:
- Name: 2–50 characters.
- Email: must be a valid email. Email matching ignores case.
- Password: 6–72 characters.

Error statuses:
- `400`: invalid input.
- `409`: the email is already registered.
- `401`: wrong email or password. The message is the same for both, so the API doesn't reveal which emails are registered.

### Create a post

```bash
curl -X POST http://localhost:5000/api/posts \
  -H "Authorization: Bearer <token>" \
  -F "text=Sunset at the beach" \
  -F "image=@photo.jpg"
```

- Fields: `text` (up to 1000 characters) and/or `image` (JPEG, PNG, WEBP or GIF, up to 5 MB). Text-only posts can also be sent as JSON.
- Returns `201 { "post": { ... } }`.
- `400` if both are empty, the text is too long, or the file is not an allowed image.
- `503` if Cloudinary isn't configured, and `502` if the upload to Cloudinary fails.

### Feed

```http
GET /api/posts?page=1&limit=10
```

```json
{
  "posts": [
    {
      "id": "6660...",
      "user": "665f...",
      "username": "Asha Patel",
      "text": "Sunset at the beach",
      "imageUrl": "https://res.cloudinary.com/.../tapfeed/abc.jpg",
      "likesCount": 2,
      "commentsCount": 1,
      "likes": [{ "user": "665e...", "username": "Ravi Kumar" }, { "user": "665d...", "username": "Meera" }],
      "comments": [{ "id": "6661...", "user": "665e...", "username": "Ravi Kumar", "text": "Wow!", "createdAt": "..." }],
      "createdAt": "2026-12-26T10:15:00.000Z"
    }
  ],
  "page": 1,
  "limit": 10,
  "total": 23,
  "totalPages": 3,
  "hasMore": true
}
```

### Like and comment

- `POST /api/posts/:id/like` returns `{ "liked": true | false, "post": { ...updated post } }`.
- `POST /api/posts/:id/comment` with `{ "text": "Nice!" }` (1–500 characters) returns `201 { "post": { ...updated post }, "comment": { ... } }`.

Both return `404` for a post that doesn't exist.

## Running tests

```bash
cd backend && npm test     # 62 API tests on an in-memory MongoDB (nothing touches your real DB)
cd frontend && npm test    # 40 component, page and api.js tests
cd frontend && npm run lint
```

Backend tests cover signup and login validation, the JWT middleware (missing, invalid, expired and deleted-user tokens), post creation (text, image, both, neither), image type and size limits, the feed's order and pagination, like toggling (including parallel double-clicks), comments, CORS and error responses. Cloudinary is mocked in tests.

## Design notes

- **Two collections only.** Likes and comments are stored inside each post document, together with the username. The feed is a single query with no joins. The trade-off: if a user could change their name, old likes and comments would keep the old one. This app has no rename feature.
- **Atomic like toggle.** A like is added with one conditional update ("push only if this user isn't in `likes`"), and removed with another. Fast double-clicks can never store two likes from the same user. A test fires parallel requests to check this.
- **Instant UI from the server's answer.** Like and comment requests return the full updated post, and the feed swaps it into its list. Counts and lists always match the database, and nothing reloads.
- **Pagination without repeats.** The feed uses `page`/`limit`. If someone posts while you're scrolling, the next page could repeat one post, so "Load more" skips posts already on screen.
- **Images go straight to Cloudinary.** Multer keeps the file in memory and streams it to Cloudinary. Nothing is written to the server's disk, which suits hosts like Render.
- **One error format.** Every error goes through one handler and comes back as `{ message }`. Unexpected errors are logged, and their details are hidden in production.

## Deployment

The live demo is deployed from this repository:

- **Database: MongoDB Atlas.** A free cluster; its connection string goes in `MONGO_URI`. Under Network Access, allow connections from anywhere (`0.0.0.0/0`), because Render's IP addresses change.
- **Backend: Render web service.**
  - Root directory `backend`, build command `npm install`, start command `npm start`.
  - Set these environment variables: `MONGO_URI`, `JWT_SECRET`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `NODE_ENV=production`, and `CLIENT_URL=https://tapfeed-pi.vercel.app`.
  - Render sets `PORT` itself.
- **Frontend: Vercel project.**
  - Root directory `frontend`, framework preset Vite.
  - Set the environment variable `VITE_API_URL=https://tapfeed-api.onrender.com/api`. Vite builds it into the code, so redeploy after changing it.
  - `frontend/vercel.json` sends every route to `index.html`, so refreshing `/login` or `/signup` works instead of showing a 404.

With auto-deploy on (the default for both hosts), every push to `main` redeploys the frontend and the backend.

## Troubleshooting

- **"Image uploads are not set up on the server yet"**: add your three Cloudinary values to `backend/.env` and restart the backend. On Render, add them under **Environment**, then redeploy.
- **The live app is slow or fails on its first request**: Render's free plan was asleep. Wait about 50 seconds and try again.
- **404 when refreshing a page on Vercel**: `frontend/vercel.json` must be inside the folder Vercel uses as its root directory (`frontend`).
- **MongoDB connection failed on Windows with `localhost`**: use `127.0.0.1` in `MONGO_URI`. A local MongoDB often listens on IPv4 only.
- **CORS error in the browser**: `CLIENT_URL` (in `backend/.env`, or on Render) must match the URL the frontend runs on exactly, with no trailing slash. To allow several frontends, separate them with commas.
- **Backend tests hang**: `tests/helpers.js` passes Node's `os` module to the MongoDB driver (`runtimeAdapters`). Driver 7.9 otherwise loads it with a dynamic `import()`, which Jest's sandbox doesn't support. Keep that option if you change the test setup.
