# JobTrackr

**A full-stack MERN app for tracking job and internship applications, from "wishlist" to "offer".**

When you apply to many companies at once, applications get scattered across emails, job portals and spreadsheets. It becomes easy to forget where you applied, which stage each application is in, and when to follow up. JobTrackr keeps every application in one place, with a status pipeline, search and filters, and live statistics such as your response rate.

![Dashboard](docs/screenshots/dashboard.png)

---

## Features

| Area | What it does |
|---|---|
| **Authentication** | Register and log in with email and password. Passwords are hashed with bcrypt, and sessions use stateless JWTs. Login attempts are rate-limited. |
| **Applications CRUD** | Create, view, edit and delete applications. Each one stores the company, role, status, location, job URL, salary, date applied and notes. |
| **Status pipeline** | Wishlist → Applied → Interview → Offer / Rejected. You can change the status inline from the table. The UI updates immediately and rolls back if the request fails. |
| **Dashboard stats** | Counts per status plus a **response rate**: the share of submitted applications that reached interview, offer or rejection. Click a stat card to filter by that status. |
| **Search, filter, sort, paginate** | Debounced search across company, role and location. Filter by status, sort by date or company, and page through results 10 at a time. Filters are kept in the URL, so they survive a refresh and can be bookmarked. |
| **Data isolation** | Every query is scoped to the logged-in user. Requesting another user's record returns `404`, so the API never confirms that the record exists. |
| **Validation and errors** | The client and server both validate input. The server returns field-level errors, and the UI shows each one next to its field. A network failure shows a clear message with a retry option. |
| **Responsive and accessible** | Works on mobile. Fields have proper labels, `aria-invalid` and `aria-describedby` attributes, and errors are announced to screen readers. |

## Tech stack

- **Frontend:** React 19, React Router 7, Axios, Vite 8, plain CSS (no UI framework)
- **Backend:** Node.js, Express 5, Mongoose 9, Zod (validation), JSON Web Tokens, bcryptjs, Helmet, CORS, express-rate-limit
- **Database:** MongoDB 7 (local through Docker Compose, or MongoDB Atlas)
- **Testing:** Vitest, Supertest and mongodb-memory-server (API); React Testing Library (UI); Playwright (end-to-end smoke test)

## Architecture

```
┌──────────────────────┐   HTTP/JSON    ┌──────────────────────────────────────────┐    ┌──────────┐
│  React SPA (Vite)    │  /api/*  ───►  │  Express API                             │    │          │
│                      │  Bearer JWT    │  routes → validate(zod) → requireAuth →  │───►│ MongoDB  │
│  pages / components  │  ◄───          │  controllers → Mongoose models           │    │          │
│  AuthContext + axios │                │  errorHandler (uniform JSON errors)      │    │          │
└──────────────────────┘                └──────────────────────────────────────────┘    └──────────┘
```

```
jobtrackr/
├── server/
│   ├── src/
│   │   ├── config/        # env loading (fails fast if config is missing), DB connection
│   │   ├── models/        # User (bcrypt pre-save hook), Application (+ compound index)
│   │   ├── validators/    # Zod schemas for body, query and params
│   │   ├── middleware/    # validate, requireAuth, notFound, errorHandler
│   │   ├── controllers/   # request handlers, no Express routing inside
│   │   ├── routes/        # URL → middleware chain → controller
│   │   ├── utils/         # ApiError, asyncHandler
│   │   ├── app.js         # builds the Express app (imported by tests)
│   │   └── server.js      # connects to the DB, listens, shuts down gracefully
│   ├── scripts/seed.js    # demo data
│   └── tests/             # API integration tests
├── client/
│   └── src/
│       ├── api/           # axios instance + interceptors, API functions
│       ├── context/       # AuthContext (user, login, register, logout)
│       ├── components/    # Navbar, StatsBar, ApplicationTable, FormField, …
│       ├── pages/         # AuthPage, Dashboard, ApplicationForm, NotFound
│       └── test/          # component and unit tests
└── docker-compose.yml     # local MongoDB
```

**Key design decisions**

- **`createApp()` is separate from `server.js`.** Tests import the app and call it through Supertest without opening a port or a production DB connection.
- **Validation happens once, at the edge.** The `validate(schema, source)` middleware parses `body`, `query` or `params` with Zod and replaces them with the cleaned values, so controllers can trust their input. Unknown fields in updates are rejected (`.strict()`), so a client can't reassign `user` on a record.
- **One error format.** Every error returns `{ error: { message, details? } }`. `errorHandler` translates Mongoose `ValidationError` and `CastError`, duplicate-key `11000` and malformed-JSON errors into the right 4xx codes. In production, 5xx details are hidden.
- **Ownership is enforced in the query** (`findOne({ _id, user })`), not checked after the record is loaded. This avoids leaking whether a record exists.
- **Regex search is escaped.** User input is never interpreted as a regular expression, which prevents ReDoS and injection.
- **Single source of truth for filters.** The dashboard reads status, sort, page and search from the URL query string.

## API reference

All `/api/applications` routes require `Authorization: Bearer <token>`.

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/health` | Liveness check and DB connection state |
| `POST` | `/api/auth/register` | `{ name, email, password }` → `{ user, token }` |
| `POST` | `/api/auth/login` | `{ email, password }` → `{ user, token }` |
| `GET` | `/api/auth/me` | Current user |
| `GET` | `/api/applications` | Query params: `status`, `search`, `sort` (`-appliedDate`\|`appliedDate`\|`company`\|`-company`\|…), `page`, `limit` (≤100) → `{ items, pagination }` |
| `GET` | `/api/applications/stats` | `{ total, byStatus, responseRate }` |
| `POST` | `/api/applications` | Create (`company`, `role` required) |
| `GET` | `/api/applications/:id` | Get one |
| `PATCH` | `/api/applications/:id` | Partial update |
| `DELETE` | `/api/applications/:id` | Delete → `204` |

Example error response:

```json
{ "error": { "message": "Validation failed", "details": [{ "field": "jobUrl", "message": "Job URL must be a valid URL" }] } }
```

## Setup and installation

**Prerequisites:** Node.js 18+ (developed on Node 22) and MongoDB, either through Docker or a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster.

```bash
git clone https://github.com/Pratik-Singh-01/jobtrackr.git
cd jobtrackr

# 1. Install dependencies for both apps
npm run install:all

# 2. Start MongoDB (skip this if you use Atlas)
docker compose up -d

# 3. Configure the API
cp server/.env.example server/.env
#    then set JWT_SECRET to a long random string, and MONGO_URI if you use Atlas

# 4. (Optional) Load demo data: demo@jobtrackr.dev / Demo1234
npm run seed
```

## Running the application

Run the API and the client in two terminals:

```bash
npm run dev:server   # API on http://localhost:5000
npm run dev:client   # UI on http://localhost:5173 (proxies /api to :5000)
```

Open http://localhost:5173 and either register or log in with the demo account.

**Production build:** run `npm run build --prefix client` to produce static files in `client/dist`. Set `VITE_API_URL` to your API's origin at build time, and set `CLIENT_ORIGIN` on the server to your front-end origin for CORS.

## Testing

```bash
npm test                      # API and UI tests

# API tests use an in-memory MongoDB by default, which downloads a MongoDB binary on the first run.
# To use the Docker MongoDB instead (much faster), set MONGO_TEST_URI:
MONGO_TEST_URI=mongodb://localhost:27017/jobtrackr_test npm test --prefix server
```

**What is covered**

- **API (29 integration tests, real MongoDB):** registration (password hashing, duplicate email `409`, field-level validation, malformed JSON), login (identical `401` for a wrong password and an unknown email), token handling (missing, invalid, or belonging to a deleted user); CRUD with defaults; **cross-user access returns `404` and leaves the data unchanged**; a client-supplied `user` field is ignored on create and rejected on update; status filter, case-insensitive search with regex characters escaped, sort and pagination; query validation; stats aggregation and response rate; unknown routes.
- **UI (8 tests):** form validation logic, API error parsing, and the login/register page (client validation blocks the request, the token is stored on success, the server error is shown on failure).
- **End-to-end ([`e2e/smoke.mjs`](e2e/smoke.mjs), Playwright against the full stack):** redirect to login, failed login, register validation, login, stat-card filter, debounced search, create (with validation), inline status change updating the stats, edit, delete, session kept after reload, 404 page, mobile layout, logout. All of these passed with no browser console errors.

**Bugs found and fixed during testing**

1. **Dates shifted by one day.** `appliedDate` is stored as UTC midnight but was displayed in local time, so users west of UTC saw the previous day. The default "today" also used `toISOString()`, which returns the UTC date. Fixed by formatting with `timeZone: 'UTC'` and building the default from the local date.
2. **The seed script left orphaned data.** It deleted the old demo user but not their applications, so each re-run added 8 orphaned documents. Fixed by deleting the user's applications first, and verified by running the seed twice and counting the documents.
3. **Mongoose 9 breaking change.** `pre('save')` hooks no longer receive `next`. The password-hashing hook was rewritten as a plain `async` function.
4. **Express 5 breaking change.** `req.query` is a read-only getter. Validated query values are stored on `req.validatedQuery` instead of overwriting `req.query`.
5. **Missing favicon.** It caused a `404` console error, found by the end-to-end run.

## Screenshots

| Login | Status filter |
|---|---|
| ![Login](docs/screenshots/login.png) | ![Filtered](docs/screenshots/filtered.png) |

| Form validation | Mobile |
|---|---|
| ![Validation](docs/screenshots/form-validation.png) | <img src="docs/screenshots/mobile.png" width="260" alt="Mobile view" /> |

## Known limitations

- **JWT stored in `localStorage`.** This is simple and works across tabs, but an XSS bug could expose the token. A production version would use `httpOnly` cookies with CSRF protection, plus refresh tokens. Logging out only clears the token on the client; there is no server-side revocation list.
- **No password reset or email verification.**
- **The in-memory rate limiter** resets when the server restarts and is not shared between instances. A Redis store would fix that.
- **Search uses a case-insensitive regex**, which can't use an index. That is fine for one user's few hundred records, but a MongoDB text or Atlas Search index would scale better.
- **No reminders or follow-up dates yet.** Possible next features: a Kanban board view, CSV import and export, and interview-date reminders.
- **The end-to-end smoke test isn't in CI.** It needs the full stack running locally (see the header of `e2e/smoke.mjs`). Only the unit and integration suites run with `npm test`.

## AI development experience: Code0

> **TODO (complete this yourself, honestly):** describe 3–5 real activities where you used the
> Code0 VS Code extension on this codebase. For each, say what you asked, how it helped, what you
> checked yourself, and the outcome. Use the template below and delete the suggestions afterwards.

### Activity 1: <title>
- **What I asked Code0:** …
- **How it helped:** …
- **What I verified independently:** …
- **Outcome:** …

<!--
Suggested activities to actually do with Code0 on this repo:
1. Codebase understanding: ask Code0 to explain the request lifecycle (route → validate → requireAuth → controller → errorHandler) and check its answer by stepping through a request.
2. API creation: ask it to add a new endpoint (e.g. GET /api/applications/export as CSV, or a `followUpDate` field), then write or extend the tests yourself.
3. Debugging: ask it why dates showed one day early (the UTC-midnight issue) or why `next is not a function` appears in Mongoose 9 hooks; compare its answer with the fix in this repo.
4. Refactoring: ask it to extract the Dashboard's data fetching into a `useApplications` hook; run `npm test` and the app to confirm behaviour is unchanged.
5. Testing: ask it to generate extra test cases (e.g. pagination edge cases, the expired-token path) and review each assertion before keeping it.
-->

## License

MIT
