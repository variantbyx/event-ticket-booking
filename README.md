# EventPass — Event Ticket Booking System

A full-stack **Event Ticket Booking System** built with **TypeScript, Express, MongoDB/Mongoose, React, Vite, and Tailwind CSS** using Test-Driven Development (TDD), strict business-rule enforcement, and layered SOLID backend architecture.

---

## Table of Contents

1. [Project Overview](#project-overview)
2. [Tech Stack](#tech-stack)
3. [Architecture & Folder Structure](#architecture--folder-structure)
4. [Implemented Business Rules](#implemented-business-rules)
5. [API Endpoints](#api-endpoints)
6. [Local Setup & Running Instructions](#local-setup--running-instructions)
7. [Test Report & Coverage](#test-report--coverage)
8. [CI/CD Pipeline](#cicd-pipeline)
9. [Application Screenshots](#application-screenshots)
10. [My AI Usage](#my-ai-usage)

---

## Project Overview

EventPass enables authenticated users to browse upcoming events, search and filter by metadata/date/price, book one or more tickets atomically, inspect booking history, and cancel confirmed bookings before an event starts. Administrators (`ADMIN` role) have dedicated controls to create, update, delete events, and allocate additional seats.

---

## Tech Stack

- **Backend:** Node.js, TypeScript (`^5.9.3`), Express (`^5.3.0`), Mongoose (`^9.13.4`), JSON Web Tokens (`jsonwebtoken`), `bcryptjs`, `cors`, `dotenv`
- **Backend Testing:** Jest (`^30.5.2`), `ts-jest`, Supertest (`^7.3.2`) against a real MongoDB instance (local or Atlas via `MONGO_URI_TEST`)
- **Frontend:** React (`^19.3.1`), Vite (`^8.4.0`), Tailwind CSS (`^4.3.5`), React Router DOM (`^7.18.7`), Axios (`^1.22.0`), Lucide Icons (`lucide-react`)
- **CI/CD:** GitHub Actions (`.github/workflows/ci.yml`) with a `mongo:7` service container

---

## Architecture & Folder Structure

The backend follows a layered architecture separating HTTP transport, validation/domain rules, data persistence, and cross-cutting middleware:

```text
event-ticket-booking/
├── .github/workflows/
│   └── ci.yml                       # GitHub Actions CI: MongoDB 7, tsc, build, Jest, ESLint, Vite build
├── backend/
│   ├── .env.example                 # Required backend environment variable template
│   ├── package.json
│   ├── tsconfig.json
│   ├── src/
│   │   ├── app.ts                   # Express app setup, CORS, JSON parser, route mounting, errorHandler
│   │   ├── server.ts                # Server entrypoint & MongoDB connection bootstrap
│   │   ├── config/db.ts             # Connects MONGO_URI_TEST (when NODE_ENV=test) or MONGO_URI
│   │   ├── models/                  # Mongoose schemas & TypeScript interfaces (User, Event, Booking)
│   │   ├── repositories/            # Database queries & atomic updates (user, event, booking)
│   │   ├── services/                # Business rules & validation (auth, event, booking)
│   │   ├── controllers/             # Express req/res handlers
│   │   ├── middlewares/             # verifyToken, requireAdmin, centralized errorHandler
│   │   ├── routes/                  # authRoutes, eventRoutes, bookingRoutes
│   │   └── utils/params.ts          # Route param normalization helper
│   └── tests/
│       ├── tsconfig.json
│       └── integration/             # Supertest + Mongoose integration test suites
│           ├── health.test.ts
│           ├── auth.test.ts
│           ├── events.test.ts
│           └── bookings.test.ts
├── frontend/
│   ├── .env.example                 # Required frontend VITE_API_URL template
│   ├── index.html
│   ├── package.json
│   └── src/
│       ├── api/client.js            # Axios client + JWT header injection + 401 auto-logout interceptor
│       ├── context/                 # AuthContext, authContextValue, useAuth hook
│       └── pages/                   # LoginPage, RegisterPage, EventsDashboard, MyBookingsPage
├── prompts/                         # Chronological, redacted AI session logs & portfolio overview
└── README.md
```

---

## Implemented Business Rules

1. **Authentication & Role-Based Access Control (RBAC):**
   - Passwords hashed with `bcryptjs`; JWT authentication protects `/api/events` and `/api/bookings` endpoints.
   - Admin-only mutations (`POST /api/events`, `PUT /api/events/:id`, `DELETE /api/events/:id`, `POST /api/events/:id/add-seats`) are guarded by `verifyToken` + `requireAdmin`.
2. **Unique `eventCode` Invariant:**
   - Codes are trimmed and uppercased (`trim().toUpperCase()`), checked with current-document exclusion (`_id: { $ne: id }`) on updates, guarded against empty/non-string values on `PUT`, and backed by a schema-level unique index (`11000` mapped to `409 Conflict`).
3. **Whole-Number Ticket Validation & Atomic Seat Allocation:**
   - Rejects non-integer, zero, negative, or non-numeric ticket/seat counts (`400 Bad Request`).
   - Uses an atomic conditional update (`seatsAvailable >= tickets` and `dateTime > now`) on booking, paired with a rollback increment if booking document persistence fails, preventing overbooking under concurrent requests.
4. **No Past Events Booking or Seat Addition:**
   - Events whose `dateTime <= now` cannot be booked (`POST /api/events/:id/book`) or receive additional seats (`POST /api/events/:id/add-seats`), and the React UI disables booking controls for past or sold-out events.
5. **Immutable Booking Snapshot & Price Integrity:**
   - Every booking stores `user`, `event`, `tickets`, server-calculated `totalPrice` (rounded to 2 decimal places), `bookedAt`, and `status` (`confirmed` or `cancelled`), ignoring any client-supplied total and remaining unaffected by subsequent admin price changes.
6. **Strict `confirmed` -> `cancelled` Lifecycle & Ownership:**
   - Only the user who created a booking (not other users or admins) can cancel it, and only before `event.dateTime`.
   - Cancellation executes an atomic status transition (`{ _id, user, status: 'confirmed' } -> 'cancelled'`) so concurrent cancel calls cannot double-restore `seatsAvailable`.

---

## API Endpoints

### Health
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Health check (`{ status: "ok" }`) |

### Auth (`/api/auth`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public | Register a new user account |
| `POST` | `/api/auth/login` | Public | Authenticate user and return JWT + user profile |

### Events (`/api/events`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/events` | Authenticated | List upcoming events (`dateTime > now`) |
| `GET` | `/api/events/search` | Authenticated | Filter upcoming events by `name`, `venue`, `category`, `startDate`, `endDate`, `minPrice`, `maxPrice` |
| `POST` | `/api/events` | Admin only | Create a new event with unique `eventCode` |
| `PUT` | `/api/events/:id` | Admin only | Update event details |
| `DELETE` | `/api/events/:id` | Admin only | Delete an event |
| `POST` | `/api/events/:id/book` | Authenticated | Book whole-number tickets (`{ "tickets": number }`) atomically |
| `POST` | `/api/events/:id/add-seats` | Admin only | Add seats (`{ "seats": number }`) to an upcoming event |

### Bookings (`/api/bookings`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/bookings/me` | Authenticated | List bookings for the logged-in user |
| `POST` | `/api/bookings/:id/cancel` | Booking Owner | Cancel a confirmed booking before the event starts and restore seats |

---

## Local Setup & Running Instructions

### Prerequisites
- **Node.js** `20.x` (or newer LTS) and `npm`
- **MongoDB** (local MongoDB Community / Docker `mongo:7` on port `27017`, or MongoDB Atlas connection string)

### 1. Clone the Repository
```bash
git clone <your-repository-url>
cd event-ticket-booking
```

### 2. Backend Setup
```bash
cd backend
npm install
```

Create `backend/.env` from `backend/.env.example`:
```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/event_ticket_booking
MONGO_URI_TEST=mongodb://127.0.0.1:27017/event_ticket_booking_test
JWT_SECRET=replace_with_a_strong_random_secret
JWT_EXPIRES_IN=1d
```

Run backend type-checking, build, tests, or dev server:
```bash
# TypeScript type-check (src + tests)
npx tsc --noEmit
npx tsc -p tests/tsconfig.json --noEmit

# Build compiled output to backend/dist/
npm run build

# Run Jest integration test suite with coverage (requires running MongoDB at MONGO_URI_TEST)
npm test

# Start development server with hot reload (default: http://localhost:5000)
npm run dev
```

### 3. Frontend Setup
Open a second terminal from the repository root:
```bash
cd frontend
npm install
```

Create `frontend/.env` from `frontend/.env.example`:
```env
VITE_API_URL=http://localhost:5000/api
```

Run ESLint, production build, or local Vite dev server:
```bash
npm run lint
npm run build
npm run dev
```

Open the URL printed by Vite (typically `http://localhost:5173`).

> **Admin Access Note:** For ease of assessment verification, both `POST /api/auth/register` and the UI registration form allow choosing between `USER` and `ADMIN` roles (defaulting to `USER`). In a production deployment, self-registration should restrict users to `USER` and provision `ADMIN` accounts out-of-band.

---

## Test Report & Coverage

Latest verified execution of `npm test` (`cross-env NODE_ENV=test jest --runInBand --coverage`) in `backend/` against MongoDB (`MONGO_URI_TEST`):

- **Test Suites:** `4 passed, 4 total`
  - `tests/integration/health.test.ts` (1 test)
  - `tests/integration/auth.test.ts` (6 tests)
  - `tests/integration/events.test.ts` (13 tests)
  - `tests/integration/bookings.test.ts` (13 tests)
- **Tests:** `33 passed, 33 total` (`0` failed, `0` skipped)

```text
-----------------------|---------|----------|---------|---------|-------------------
File                   | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s 
-----------------------|---------|----------|---------|---------|-------------------
All files              |   95.96 |    90.62 |   95.91 |   96.03 |                   
 src                   |     100 |      100 |     100 |     100 |                   
  app.ts               |     100 |      100 |     100 |     100 |                   
 src/config            |      80 |     62.5 |     100 |      80 |                   
  db.ts                |      80 |     62.5 |     100 |      80 | 12,19             
 src/controllers       |   97.33 |       75 |     100 |   96.87 |                   
  authController.ts    |     100 |      100 |     100 |     100 |                   
  bookingController.ts |   96.42 |       50 |     100 |   95.83 | 47                
  eventController.ts   |   96.87 |      100 |     100 |   96.29 | 27                
 src/middlewares       |   88.09 |    73.07 |      80 |   89.47 |                   
  authMiddleware.ts    |   95.23 |       90 |     100 |   94.73 | 27                
  errorHandler.ts      |   80.95 |     62.5 |   66.66 |   84.21 | 37-39             
 src/models            |     100 |      100 |     100 |     100 |                   
  Booking.ts           |     100 |      100 |     100 |     100 |                   
  Event.ts             |     100 |      100 |     100 |     100 |                   
  User.ts              |     100 |      100 |     100 |     100 |                   
 src/repositories      |   98.03 |     87.5 |   94.11 |   97.91 |                   
  bookingRepository.ts |     100 |      100 |     100 |     100 |                   
  eventRepository.ts   |     100 |     87.5 |     100 |     100 | 54-58             
  userRepository.ts    |   83.33 |      100 |   66.66 |   83.33 | 10                
 src/routes            |     100 |      100 |     100 |     100 |                   
  authRoutes.ts        |     100 |      100 |     100 |     100 |                   
  bookingRoutes.ts     |     100 |      100 |     100 |     100 |                   
  eventRoutes.ts       |     100 |      100 |     100 |     100 |                   
 src/services          |   96.27 |    96.79 |     100 |   96.27 |                   
  authService.ts       |   94.59 |    89.65 |     100 |   94.59 | 13,76             
  bookingService.ts    |   92.15 |    94.44 |     100 |   92.15 | 55-56,76,102      
  eventService.ts      |     100 |      100 |     100 |     100 |                   
 src/utils             |     100 |       50 |     100 |     100 |                   
  params.ts            |     100 |       50 |     100 |     100 | 2                 
-----------------------|---------|----------|---------|---------|-------------------
```

Frontend verification (`frontend/`):
- `npm run lint`: passed (`0` ESLint errors)
- `npm run build`: passed (`vite v8.4.2`, `90 modules transformed`, built to `dist/`)

---

## CI/CD Pipeline

The repository includes a GitHub Actions workflow at [.github/workflows/ci.yml](./.github/workflows/ci.yml) triggered on `push` and `pull_request` to `main`:
- **`backend-test` job:** Spins up `mongo:7` (`27017:27017`), runs `npm ci`, runs `npx tsc --noEmit` and `npx tsc -p tests/tsconfig.json --noEmit`, builds via `npm run build`, and runs `npm test` against `MONGO_URI_TEST=mongodb://127.0.0.1:27017/event_ticket_booking_test`.
- **`frontend-build` job:** Runs `npm ci`, `npm run lint`, and `npm run build`.

---

## Application Screenshots

### 1. User Sign In & Registration
![Login Page](screenshots/Screenshot%202026-12-13%20194232.png)

![Registration Page](screenshots/Screenshot%202026-12-13%20194256.png)

### 2. Upcoming Events Dashboard & Search Filters
![Events Dashboard and Search Bar](screenshots/Screenshot%202026-12-13%20194309.png)

### 3. Admin Event Creation & Duplicate Code Validation
![Admin Create Event Modal](screenshots/Screenshot%202026-12-13%20200332.png)

![Duplicate Event Code Validation](screenshots/Screenshot%202026-12-13%20200343.png)

### 4. My Bookings History
![My Bookings Page](screenshots/Screenshot%202026-12-13%20200419.png)

---

## My AI Usage

Full chronological exports of every AI session used during this project are stored in the [prompts/](./prompts/README.md) directory (`chatgpt-session-4.md`, `gemini-session-1.md`, `gemini-session-2.md`, `gemini-session-3.md`, and `antigravity-session.jsonl`), along with an evidence-backed breakdown in [prompts/ai-usage-overview.md](./prompts/ai-usage-overview.md) and a [prompts/redaction-log.md](./prompts/redaction-log.md).

### 1. Tools Used & Division of Responsibilities
- **ChatGPT** ([prompts/chatgpt-session-4.md](./prompts/chatgpt-session-4.md)): Early assessment analysis, reviewing the kata/FAQ documents, validating tech-stack options, and setting expectations for mentor-guided TDD rather than monolithic code dumping.
- **Google Gemini** ([prompts/gemini-session-2.md](./prompts/gemini-session-2.md), [prompts/gemini-session-1.md](./prompts/gemini-session-1.md), [prompts/gemini-session-3.md](./prompts/gemini-session-3.md)): Guided the overall MERN + SOLID layered structure, MongoDB Atlas setup, Red-Green-Refactor sequencing across Auth/Events/Bookings, conceptual modeling explanations, adversarial breakdown of the 5 core business-rule corner cases, and post-audit atomic task planning.
- **Antigravity (IDE Agent)** ([prompts/antigravity-session.jsonl](./prompts/antigravity-session.jsonl)): Executed in-workspace file creation, TypeScript + `ts-jest` migration, Jest/Mongoose debugging, ESLint/timezone/401 frontend fixes, input/date validation hardening, 33-test integration suite expansion, repository hygiene & security audit, and documentation packaging.

### 2. Extent of Assistance & Developer Decisions
- **Transparent Scope of AI Assistance:** AI tools generated substantial portions of the codebase—including TypeScript schemas, repositories, services, controllers, React + Tailwind pages, Jest integration tests, and CI YAML—under my step-by-step instructions.
- **Where I Challenged or Directed AI Output:**
  - **Overruling Stack Assumptions (`chatgpt-session-4.md`):** Pushed back when ChatGPT suggested Python + `pytest` before reading the full attached PDFs, directing the project toward MERN instead, and stopped the assistant from auto-generating the entire project when I wanted mentor-guided TDD (`Turns 5–15`).
  - **Enforcing Strict TypeScript (`gemini-session-2.md` Turns 25–26, commit `9715eaa`):** After mixed `.js`/`.ts` files caused `ts(2451)` errors, caught that the kata specified TypeScript and directed full migration to `.ts` + `ts-jest` rather than downgrading to plain JavaScript.
  - **Locking Pragmatic Domain Scope (`gemini-session-1.md` Turn 11, `gemini-session-2.md` Turn 35):** Chose pooled integer capacity (`seatsAvailable: number`) and direct `confirmed -> cancelled` transitions over discrete seat arrays or two-phase holds so concurrency control remained clean and directly aligned with the kata.
  - **Enforcing Atomic Tasks & Edge-Case Verification (`gemini-session-2.md` Turn 43):** Rejected a single mega-edit after the codebase audit and broke improvements into sequential, test-verified commits covering atomic overbooking races, double-cancel prevention, price snapshot immutability, UTC search date parsing, and Mongoose `new: true` deprecation cleanup.
  - **Credential & Transcript Security Hygiene:** Audited shared public AI chat links before submission, identified exposed Atlas DB username/cluster host, local filesystem paths, personal email/name, and GitHub handle, and exported sanitized transcripts into `prompts/` instead of submitting unsafe raw public links.
- **Git Co-Authorship Transparency:** `Co-authored-by:` trailers appear on several AI-assisted commits (`9715eaa`, `29b96e2`, `c06e56d`, `3c413b9`, `609139a`, `bb34be7`, `7df76cb`, `ba42890`), though some intermediate commits (`c7b26de`, `f1764cc`, `41216a3`, `938ef3d`, and repo hygiene commits) were created without the trailer despite AI involvement; this omission is documented openly in [prompts/ai-usage-overview.md](./prompts/ai-usage-overview.md).

### 3. Reflection on Workflow Impact
Using AI tools compressed boilerplate setup and enabled thorough exploration of MongoDB atomic updates, `ts-jest` type issues, and React timezone edge cases within the assessment window. At the same time, early missteps—such as AI suggesting the wrong stack before reading attached specs, mixed JS/TS conflicts, and CI failing on missing `MONGO_URI_TEST`—reinforced that AI output cannot be trusted without reading the requirements carefully, breaking work into small TDD increments, inspecting diffs, and running the real compiler, linter, and integration suite against MongoDB after every change.
