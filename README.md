# Commonplace Journal

A full-stack blogging application built with React, Vite, Express, and JSON-file storage.

## Requirements

- Node.js 20.19 or newer, or 22.12 or newer
- npm

## Run locally

1. Install dependencies:

   ```sh
   npm install
   ```

2. Copy `.env.example` to `.env`. Change `JWT_SECRET` to a long, random value before using the app beyond local development.

   To enable the journal chat without a paid API plan, create a Gemini API key in [Google AI Studio](https://aistudio.google.com/apikey) and add it to `GEMINI_API_KEY`. The default model is `gemini-3.1-flash-lite`, which currently has free-tier access and supports function calling. Free-tier quotas apply and may vary by model and region; Google may use free-tier data to improve its products. Set `GEMINI_MODEL` to another available Gemini model or `CHAT_TIMEOUT_MS` to adjust the provider timeout (default 45,000 ms). The key stays on the server and must not use a `VITE_` prefix.

3. Start the frontend and API together:

   ```sh
   npm run dev
   ```

4. Open the Vite URL printed in the terminal (normally `http://localhost:5173`). The API runs on `http://localhost:3000` and is proxied by Vite.

The API creates `data/users.json` and `data/posts.json` on first start, then seeds the demo content when a data file is missing or empty. Existing non-empty files are never replaced during startup. To deliberately restore the demo data:

```sh
npm run reset-data
```

**Reset warning:** this command replaces both JSON data files with the demo accounts and stories.

## Demo accounts

| Name | Email | Password |
| --- | --- | --- |
| Avery Morgan | `avery@example.com` | `AveryPass123!` |
| Jordan Lee | `jordan@example.com` | `JordanPass123!` |
| Sam Rivera | `sam@example.com` | `SamPass123!` |

## Tests and checks

```sh
npm test
npm run lint
npm run build
```

The API tests cover signup, signin, session persistence, signout, validation, post CRUD, pagination, and server-side post ownership checks.
They also cover legacy-post migration, view tracking, each read-only chat tool, model tool-call rounds, chat rate limits, timeouts, and provider failures.

## Project structure

```text
server/
  controllers/       HTTP request/response handlers
  middleware/        Authentication and centralized errors
  repositories/      The only layer that reads/writes JSON files
  routes/            REST endpoint definitions
  scripts/           Explicit data reset command
  services/          Authentication, posts, and seeding logic
  llm/               Swappable Gemini API adapter
  tests/             API integration tests
src/
  auth/              Authentication pages and context
  components/        Shared layout, form, notice, and card components
  hooks/             Shared request lifecycle hook
  posts/             Public, detail, editor, and personal post pages
  services/          Frontend API client
  utils/             Shared date formatting
```

## API

- `POST /api/auth/signup`
- `POST /api/auth/signin`
- `POST /api/auth/signout`
- `GET /api/auth/me`
- `GET /api/posts?page=1&limit=6`
- `GET /api/posts/mine` (authenticated)
- `GET /api/posts/:id`
- `POST /api/posts/:id/like` (authenticated, one like per account)
- `POST /api/posts` (authenticated)
- `PUT /api/posts/:id` (owner only)
- `DELETE /api/posts/:id` (owner only)
- `POST /api/chat` with `{ "message": "...", "messages": [] }` (10 requests per minute per client IP)

Authentication uses bcrypt-hashed passwords and a signed JWT in an `httpOnly`, `SameSite=Strict` cookie. JSON mutations are serialized per file and persisted using temporary-file renames.
Likes require a signed-in account. Each account can increase a post's like count only once; the server stores liker IDs privately in `posts.json` and returns only the current viewer's liked state.

Chat requests accept a 1–500 character message and up to 10 recent user/assistant messages. The assistant uses read-only blog tools, a five-round call limit, and returns source post IDs/titles from tool results. Each single-post page open increments its view count. Existing posts are migrated at startup with missing view, like, and tag defaults; seeded demo posts have varied metrics and tags.

## Production notes

Set a strong `JWT_SECRET`, set `NODE_ENV=production` to enable secure cookies, and serve the frontend and API over HTTPS. JSON files are intended for a small demo or single-server deployment; use a database and shared session infrastructure for multi-instance production use.

### Deploying the frontend to Vercel

Vercel builds the Vite frontend as a static site; it does not start `server/index.js` as a persistent Express server. The `api/[...path].js` function forwards Vercel `/api/*` requests and session cookies to the Express API.

1. Deploy this repository to a Node host that supports a persistent disk. Use `npm start` as the start command.
2. Mount a persistent disk on the API host and set `DATA_DIRECTORY` to its mount path. Also configure the API's `JWT_SECRET`, `NODE_ENV=production`, and `GEMINI_API_KEY` if chat should be enabled.
3. In Vercel project settings, add `BACKEND_API_URL` with the API host's origin, for example `https://your-api-host.example.com`. Do not add `/api` to the end.
4. Redeploy the Vercel project. Its `/api/*` paths will proxy to Express on the API host.

Without a persistent disk or other persistent storage, JSON user and post data can be lost when the API host restarts or replaces an instance.
