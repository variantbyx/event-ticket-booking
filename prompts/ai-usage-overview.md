# AI Usage Overview — Evidence-Backed Engineering Review

This document provides a transparent, factual overview of how AI tools (**ChatGPT**, **Google Gemini**, and **Antigravity**) were used across the lifecycle of the **Event Ticket Booking System** assessment. It does not conceal heavy AI assistance or code generation; instead, it documents the exact division of work, genuine instances of human pushback and architectural selection, debugging loops, and test-driven verification backed by the exported transcripts and repository commits.

---

## 1. Transparent Disclosure of AI Dependency

- **Substantial Code Generation:** A significant share of the codebase boilerplate and implementation—including Express route/controller/service/repository scaffolding, Mongoose schemas (`User`, `Event`, `Booking`), JWT auth middleware, Jest + Supertest integration test suites, React + Tailwind pages (`LoginPage.jsx`, `RegisterPage.jsx`, `EventsDashboard.jsx`, `MyBookingsPage.jsx`), ESLint/validation refinements, and GitHub Actions YAML—was generated or modified with **Gemini** and **Antigravity** acting under iterative developer prompts.
- **How Developer Control Was Maintained:** Rather than generating the entire project from a single monolithic prompt, work proceeded in incremental feature slices (Foundation -> TypeScript migration -> Auth -> Events CRUD/Search -> Bookings/Cancellation -> React Frontend -> Edge-case hardening & CI/CD), verified at each stage with local `tsc`, `npm test`, `npm run lint`, and `npm run build` runs and committed in staged Git history.

---

## 2. Genuine Examples of Critical Evaluation, Pushback & Ownership

Every point below is directly verifiable in the transcripts inside `prompts/` and the repository's Git log:

### A. Overruling AI's Initial Tech-Stack Assumption
- **Evidence:** [chatgpt-session-4.md](./chatgpt-session-4.md) (Turns 4–11)
- **What happened:** After receiving the pre-placement FAQ and kata preview, ChatGPT initially assumed a standalone backend kata and recommended **Python 3 + `pytest`** (Turns 3–4). I pushed back (`Turn 5`: *"this is a fullstack application and i was thinking that it would require MERN stack to implement end to end"*) and rejected subsequent guesses when it became clear the assistant had not read the full attached PDFs (`Turns 7–11`), steering the project onto the MERN stack (`MongoDB`, `Express`, `React`, `Node.js`).

### B. Rejecting Blind Auto-Build in Favor of Mentor-Guided TDD
- **Evidence:** [chatgpt-session-4.md](./chatgpt-session-4.md) (Turns 12, 15) and [gemini-session-2.md](./gemini-session-2.md) (Turn 43)
- **What happened:** When ChatGPT tried to set up/build everything directly after reading the PDFs, I stopped it (`Turn 12`: *"you do not need to build everything, you just need to guide and work as a mentor to me for this project"*) and insisted on TDD discipline (`Turn 15`). Later, after Antigravity produced a multi-area codebase audit, I explicitly rejected doing all fixes in a single batch (`gemini-session-2.md` Turn 43: *"i do not want let antigravity do everything in one prompt or command, give me part by part one task one push one commit one prompt at a time"*), enforcing atomic commit-verify cycles across commits `bb34be7`, `7df76cb`, `f1764cc`, `aa3c1b2`–`c9794f9`, `41216a3`, `938ef3d`, and `ba42890`.

### C. Catching the JavaScript-vs-TypeScript Spec Deviation
- **Evidence:** [gemini-session-2.md](./gemini-session-2.md) (Turns 25–26), commit `9715eaa` (`chore: migrate backend from CommonJS to TypeScript with ts-jest`)
- **What happened:** Early scaffolding produced mixed `.js`/`.ts` files triggering `ts(2451)` errors (`Cannot redeclare block-scoped variable 'mongoose'`). When checking the assessment PDF wording (`Node.js/TypeScript`), I insisted on moving the backend fully to strict `.ts` with `ts-jest` and explicit Mongoose document interfaces (`IUser`, `IEvent`, `IBooking`) rather than falling back to plain `.js`.

### D. Conscious Domain Modeling Choices (Pooled Seats & Direct Confirmed Flow)
- **Evidence:** [gemini-session-1.md](./gemini-session-1.md) (Turns 10–11) and [gemini-session-2.md](./gemini-session-2.md) (Turns 34–35)
- **What happened:** When Gemini asked whether bookings should model discrete seat arrays (`seats[]`) vs. pooled capacity (`seatsAvailable`), and two-phase `HELD -> CONFIRMED` holds vs. direct `confirmed` bookings, I evaluated the kata requirements and locked in pooled integer capacity (`seatsAvailable >= 0`) with direct `confirmed -> cancelled` state transitions. That kept the schema and atomic queries focused directly on the business rules without speculative over-engineering.

### E. Auditing & Hardening Concurrency, Immutability & Boundary Cases
- **Evidence:** [gemini-session-1.md](./gemini-session-1.md) (Turns 16–19), `backend/src/services/bookingService.ts`, `backend/src/repositories/eventRepository.ts`, `backend/src/repositories/bookingRepository.ts`, commits `41216a3`, `938ef3d`, `ba42890`
- **What happened:** Instead of treating initial passing tests (`17/17`) as done, I initiated an adversarial QA review against all 5 assessment business rules and translated each edge case into targeted fixes and Supertest verification:
  - Case/whitespace normalization (`trim().toUpperCase()`), self-update exclusion (`_id: { $ne: id }`), non-empty guard on `PUT /api/events/:id`, and `Promise.all` unique-code race test.
  - Atomic conditional decrement (`seatsAvailable: { $gte: tickets }`, `dateTime: { $gt: new Date() }`) with rollback compensation if `Booking.create()` fails, and `409 Conflict` under concurrent `Promise.all` overbooking races.
  - Server-side `totalPrice` snapshot rounded to 2 decimal places (`Math.round(price * tickets * 100) / 100`), ignoring client-supplied totals and verifying preservation after admin `ticketPrice` updates.
  - Atomic ownership-scoped cancellation (`{ _id, user: userId, status: 'confirmed' }`) rejecting cross-user/admin cancellation IDOR attempts, post-start cancellations, and concurrent double-cancel inflation.
  - Frontend UTC ISO filter conversion, ticket quantity clamping, live total preview, local-timezone edit-modal formatting, `401` auto-logout interceptor, and seat refresh on booking conflict.

### F. CI/CD Root-Cause Debugging & Verification
- **Evidence:** [antigravity-session.jsonl](./antigravity-session.jsonl), `.github/workflows/ci.yml`, `backend/src/config/db.ts`, commit `d83cf9e`, `c9794f9`
- **What happened:** Diagnosed Jest hook timeouts locally (slow/blocked Atlas handshake vs. local test URI) and GitHub Actions CI failures (`MongoDB connection URI is not defined` because `MONGO_URI_TEST` was absent in CI env). Configured a dedicated `mongo:7` service container in `.github/workflows/ci.yml` alongside `tsc --noEmit`, `npm run build`, and `npm run lint` gates.

### G. Assessment Hygiene & Security Review Before Submission
- **Evidence:** [antigravity-session.jsonl](./antigravity-session.jsonl), [gemini-session-2.md](./gemini-session-2.md) (Turns 19, 47), [redaction-log.md](./redaction-log.md)
- **What happened:** Audited shared Gemini/ChatGPT links before submission and caught leaked database usernames/cluster hosts, personal email/name, GitHub handle, local paths, and unprofessional text. Rather than leaving raw links as-is or fabricating clean summaries, exported all transcripts verbatim with documented placeholder redactions and checked Git history for committed secrets.

---

## 3. Verification Discipline

All AI-assisted edits were verified through automated checks rather than accepted on trust:
- **Backend Type Safety & Build:** `npx tsc --noEmit`, `npx tsc -p tests/tsconfig.json --noEmit`, `npm run build`
- **Backend Automated Integration Tests:** `npm test` (`cross-env NODE_ENV=test jest --runInBand --coverage`) across `health`, `auth`, `events`, and `bookings` suites
- **Frontend Lint & Production Build:** `npm run lint` (ESLint) and `npm run build` (Vite)
- **CI Workflow:** Automated GitHub Actions checks running on pushes/PRs to `main` (see [ci.yml](../.github/workflows/ci.yml))
- **Co-Authorship Disclosure Note:** `Co-authored-by:` trailers were applied on several commits (`9715eaa`, `29b96e2`, `c06e56d`, `3c413b9`, `609139a`, `bb34be7`, `7df76cb`, `ba42890`), though some intermediate commits (e.g., `c7b26de`, `f1764cc`, `41216a3`, `938ef3d`, and repo hygiene commits) were committed without adding the trailer despite AI assistance. This gap is explicitly noted here for full transparency.
