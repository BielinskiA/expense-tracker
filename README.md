# 💸 Expense Tracker

Personal expense tracker. Each user registers, records expenses with a status (pending / paid / cancelled),
filters and sorts them, creates their own categories, sets a monthly budget per category and sees monthly statistics with budget warnings.

**Stack:** Angular 22 (frontend) · Node.js + Express 5 (REST API) · MongoDB + Mongoose (persistence) · JWT (authentication) · GitHub Actions (CI)

## Architecture

Client-server architecture. The Angular SPA is the client; it talks to a stateless REST API over HTTP with JSON.

```
┌──────────────┐   HTTP + JSON    ┌──────────────────┐   Mongoose   ┌──────────┐
│  Angular SPA │ ───────────────▶ │  Express REST API│ ───────────▶ │ MongoDB  │
│  :4200       │ ◀─────────────── │  :3000           │ ◀─────────── │ :27017   │
└──────────────┘  Bearer <JWT>    └──────────────────┘              └──────────┘
```

The backend follows a **layered (MVC-style) architecture**: each layer has one job.

```
request → middleware (helmet, cors, json, auth) → route → controller → model (Mongoose) → MongoDB
                                                                  ↓
response ← errorHandler (if something failed) ← ─ ─ ─ ─ ─ ─ ─ JSON
```

```
backend/
  src/server.js            connects to MongoDB and starts the server
  src/app.js               Express app: middleware, routes, error handler
  src/routes/              URL + HTTP method → controller function (no logic)
  src/controllers/         request logic: read params, query the model, send the response
  src/models/              Mongoose schemas (User, Expense, Budget, Category)
  src/middleware/          auth.js (JWT check), errorHandler.js
  test/api.test.js         API tests (node:test + supertest + in-memory MongoDB)
frontend/src/app/
  models.ts                TypeScript interfaces (same shape as the API)
  services/                ExpenseService, BudgetService, CategoryService, AuthService (one method per endpoint),
                           FilterStateService (application state)
  auth.interceptor.ts      adds the JWT to every request, logs out on 401
  auth.guard.ts            protects pages for logged-in users only
  pages/                   auth, expense-list, expense-create, expense-detail, stats, budgets
.github/workflows/ci.yml   CI pipeline
```

## Running it

Requirements: Node.js 20+ and a MongoDB database (local, or a free MongoDB Atlas cluster in the cloud).

```bash
# 1. API
cd backend
cp .env.example .env      # then set MONGO_URI and JWT_SECRET
npm install
npm run dev               # http://localhost:3000
npm test                  # runs the API tests (no database needed)

# 2. Frontend (in another terminal)
cd frontend
npm install
npx ng serve              # http://localhost:4200
```

## Data models

**User**

| Field        | Type     | Rules                         |
|--------------|----------|-------------------------------|
| _id          | ObjectId | generated                     |
| email        | String   | required, unique, lowercase   |
| passwordHash | String   | required (bcrypt hash)        |
| createdAt / updatedAt | Date | automatic (`timestamps`) |

**Expense**

| Field       | Type       | Rules                                                              |
|-------------|------------|--------------------------------------------------------------------|
| _id         | ObjectId   | generated                                                          |
| description | String     | required, max 100 chars                                            |
| amount      | Number     | required, ≥ 0.01                                                   |
| category    | String     | required, lowercase; must be one of the user's categories          |
| status      | String     | enum: pending, paid, cancelled — default `paid`                    |
| date        | Date       | required, default: now                                             |
| notes       | [String]   | default `[]`                                                       |
| user        | ObjectId   | ref `User`, required — owner of the expense                        |
| createdAt / updatedAt | Date | automatic (`timestamps`)                                 |

Index: `{ user: 1, date: -1 }` (the most common query: "my expenses, newest first").

**Budget**

| Field    | Type     | Rules                                   |
|----------|----------|-----------------------------------------|
| _id      | ObjectId | generated                               |
| user     | ObjectId | ref `User`, required                    |
| category | String   | one of the user's categories            |
| limit    | Number   | required, ≥ 0.01 (monthly limit in €)   |

Unique index `{ user: 1, category: 1 }`: one budget per category per user.

**Category**

| Field | Type     | Rules                                     |
|-------|----------|-------------------------------------------|
| _id   | ObjectId | generated                                 |
| user  | ObjectId | ref `User`, required                      |
| name  | String   | required, trimmed, lowercase, max 30 chars |

Unique index `{ user: 1, name: 1 }`. Every user has their own list of categories. On registration
the user gets 6 **starter** categories (food, transport, housing, entertainment, health, other), which
they can delete like any other. The category of an expense or budget is checked in the controller
(`isValidCategory`) instead of a schema `enum`, because the list is different for every user.
`npm run migrate` gives the starter categories to users created before categories were stored.

**Relations:** one User → many Expenses, Budgets and Categories (references by `user` id).
Notes are **embedded** in the expense (small, always read together); expenses are **referenced**
(they grow without limit and are queried on their own).

## API contract

Base URL: `http://localhost:3000/api`. All bodies are JSON. Errors always have the form `{ "error": "message" }`.
Every `/expenses`, `/budgets` and `/categories` endpoint needs the header `Authorization: Bearer <token>` (otherwise 401).

### Auth (public, rate limited: 20 requests / 15 min per IP)

| Method | Endpoint         | Body                                       | Success                | Errors   |
|--------|------------------|--------------------------------------------|------------------------|----------|
| POST   | `/auth/register` | `{ email, password }` (password ≥ 6 chars) | 201 `{ token, email }` | 400, 409, 429 |
| POST   | `/auth/login`    | `{ email, password }`                      | 200 `{ token, email }` | 401, 429 |

### Expenses

| Method | Endpoint               | Body / Query                                              | Success          | Errors        |
|--------|------------------------|-----------------------------------------------------------|------------------|---------------|
| GET    | `/expenses`            | query (all optional): `category`, `status`, `minAmount`, `maxAmount`, `from`, `to` (yyyy-mm-dd), `sort` (`date`, `-date`, `amount`, `-amount`, `createdAt`, `-createdAt`) | 200 `Expense[]` | 401 |
| GET    | `/expenses/stats`      | query: `month` (yyyy-mm, optional)                        | 200 `Stats` (below) | 401        |
| GET    | `/expenses/:id`        | –                                                         | 200 `Expense`    | 400, 404      |
| POST   | `/expenses`            | `{ description, amount, category, date, status? }` (unknown category → 400) | 201 `Expense`    | 400           |
| PATCH  | `/expenses/:id`        | any subset of the fields above                            | 200 `Expense`    | 400, 404      |
| PATCH  | `/expenses/:id/status` | `{ status }`                                              | 200 `Expense`    | 400, 404      |
| PATCH  | `/expenses/:id/notes`  | `{ note }` — appended to `notes`                          | 200 `Expense`    | 400, 404      |
| DELETE | `/expenses/:id`        | –                                                         | 204              | 400, 404      |

`-` in `sort` means descending.

`Stats` response (cancelled expenses are not counted in the totals):

```json
{
  "total": 662.5,
  "count": 5,
  "byCategory": [{ "category": "food", "total": 83, "count": 2, "budget": 70, "overBudget": true }],
  "byStatus": { "pending": 1, "paid": 4, "cancelled": 1 },
  "topExpenses": [ /* 5 biggest Expense objects */ ],
  "recentlyPaid": [ /* 5 most recently paid Expense objects */ ]
}
```

It is computed with MongoDB **aggregation pipelines** (`$match` → `$group` → `$sort`) and
`find().sort().limit(5)`, run in parallel with `Promise.all`.

### Budgets

| Method | Endpoint             | Body        | Success        | Errors   |
|--------|----------------------|-------------|----------------|----------|
| GET    | `/budgets`           | –           | 200 `Budget[]` | 401      |
| PUT    | `/budgets/:category` | `{ limit }` | 200 `Budget` (created or replaced — *upsert*) | 400 |
| DELETE | `/budgets/:category` | –           | 204            | 404      |

### Categories

| Method | Endpoint            | Body       | Success | Errors |
|--------|---------------------|------------|---------|--------|
| GET    | `/categories`       | –          | 200 `[{ _id, name }]` in creation order | 401 |
| POST   | `/categories`       | `{ name }` | 201 `{ _id, name }` | 400, 409 (already exists) |
| DELETE | `/categories/:name` | –          | 204 (its budget is deleted too) | 404, 409 (used by expenses) |

`PUT` (budgets) is used because it is **idempotent**: the category is the identifier, and sending the same request
twice leaves the same single budget.

## Security

- **Passwords** hashed with bcrypt (salt, 10 rounds); the plain password is never stored.
- **Authentication** with JWT signed with `JWT_SECRET`, valid for 2 hours, sent in the `Authorization` header.
- **Authorization**: every query includes `user: req.userId`, so a user can never read, edit or delete
  another user's data (they get 404, which does not even reveal that it exists).
- **Mass assignment** protection: only allowed fields are copied from the body; `user` always comes from the token.
- **Validation** in the Mongoose schemas (required, min, enum, maxlength) → 400; sort values are whitelisted.
- **Brute force** protection: rate limit on `/api/auth` (20 requests / 15 min per IP → 429).
- **Security headers** with `helmet` (Content-Security-Policy, Strict-Transport-Security, X-Content-Type-Options…).
- **CORS** only allows the Angular origin.
- **Secrets** in `.env`, not committed (`.env.example` shows the variables).
- **Login** returns the same message for a wrong email and a wrong password (no user enumeration).
- Frontend: the guard hides private pages and the interceptor logs out on 401; the real protection is on the server.
- **HTTPS** in production: the API and frontend would be served behind HTTPS (TLS certificate, e.g. Let's Encrypt
  or the cloud provider's certificate). The `Strict-Transport-Security` header from helmet tells browsers
  to only use HTTPS. MongoDB Atlas connections are always encrypted with TLS.

## Frontend

| Route              | Page                                                                 |
|--------------------|----------------------------------------------------------------------|
| `/login`, `/register` | one component, mode comes from the route data                     |
| `/expenses`        | list with every filter and sort the API offers                       |
| `/expenses/create` | create form (template-driven, with validation)                       |
| `/expenses/:id`    | detail: change status, edit, add notes, delete                       |
| `/expenses/stats`  | totals per status, per category with budget bars, top 5, recently paid |
| `/budgets`         | add / delete own categories, set / remove a monthly budget per category |

**Application state:** `FilterStateService` keeps the list filters in a signal. It is a singleton, so the
filters survive navigation; an `effect()` also saves them to `localStorage`, so they survive a page refresh.
The logged-in user's email is kept the same way in `AuthService`.

## Testing and CI (DevOps)

- `npm test` in `backend/` runs 15 API tests (`node:test` + `supertest`) against an **in-memory MongoDB**
  (`mongodb-memory-server`), so tests never touch real data and need no installed database.
- **GitHub Actions** (`.github/workflows/ci.yml`) runs on every push and pull request: backend tests and
  the Angular production build. A failing check shows up on GitHub before anything is merged.

## Design decisions

- **REST** with resource nouns and HTTP verbs: `PATCH` for partial updates, `PUT` for the idempotent budget upsert.
- A dedicated `PATCH /expenses/:id/status` endpoint: changing the status is the most common action and
  has its own validation.
- Filtering, sorting and statistics are done **in the database**, not in the browser.
- `/expenses/stats` is declared **before** `/expenses/:id`, so Express does not read "stats" as an id.
- Express 5 forwards errors from `async` controllers to one central `errorHandler`.
- Routes only map URLs; logic lives in controllers — easier to read, test and change.
- Angular: standalone components, signals for state, functional guard and interceptor,
  route params passed as component inputs (`withComponentInputBinding`).

## Possible next steps

Deployment to a cloud provider (e.g. API on Render/Railway, frontend on Vercel/Netlify, database on MongoDB Atlas),
Docker images, pagination of the list, refresh tokens, charts on the statistics page.
