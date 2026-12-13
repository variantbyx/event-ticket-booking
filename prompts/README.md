# AI Chat History & Usage Documentation (`prompts/`)

This directory contains the chronological exports of the AI sessions used while designing, implementing, debugging, and verifying the **Event Ticket Booking System** assessment, along with an evidence-backed usage analysis and redaction log.

Per the assessment's **AI Usage Policy**:
- Technical discussions and chronological sequence are preserved across all sessions.
- Sensitive details (credentials, MongoDB Atlas URIs/usernames, JWT secrets, personal identifiers, external share URLs, and local Windows filesystem paths) have been replaced with explicit placeholders detailed in [redaction-log.md](./redaction-log.md).

---

## Session Index

| File | AI Tool | Format | Scope & Engineering Purpose | Redactions |
| :--- | :--- | :--- | :--- | :--- |
| [chatgpt-session-4.md](./chatgpt-session-4.md) | ChatGPT | Markdown (14 turns) | **Earliest exploration & setup guardrails:** Reviewing assessment/FAQ PDFs, rejecting AI's initial Python+`pytest` assumption in favor of MERN, refusing full-app code generation in favor of TDD mentorship. | Personal email (`[PERSONAL_EMAIL_REDACTED]`) |
| [gemini-session-2.md](./gemini-session-2.md) | Google Gemini | Markdown (47 turns) | **Core MERN + TDD build & fix roadmap:** MongoDB Atlas setup, Express + Mongoose layered architecture, Red-Green-Refactor cycles (Auth, Events CRUD/Search, Bookings), React + Tailwind UI, CI troubleshooting, and atomic post-audit task planning. | Local paths, Atlas URI/DB user, personal name, GitHub username |
| [gemini-session-1.md](./gemini-session-1.md) | Google Gemini | Markdown (19 turns) | **Architecture mentoring & adversarial QA:** Transactional booking modeling (pooled `seatsAvailable` vs. discrete seats), Red-Green-Refactor walkthroughs, CI explanation, and adversarial breakdown of the 5 core business-rule corner cases. | None required |
| [gemini-session-3.md](./gemini-session-3.md) | Google Gemini | Markdown (1 turn) | **AI submission strategy check:** Guidance on aligning documentation, co-authorship attribution, and interview readiness with the assessment guidelines. | None required |
| [antigravity-session.jsonl](./antigravity-session.jsonl) | Antigravity (IDE Agent) | Raw JSONL Transcript | **In-workspace execution & debugging:** TypeScript + `ts-jest` migration, Mongoose/MongoDB connection debugging, ESLint/timezone/401 UI fixes, backend body/date validation, Mongoose `{ returnDocument: 'after' }` cleanup, 33-test suite expansion, security audit, and final documentation. | MongoDB Atlas URI/credentials, JWT secret, personal email/name/handle, local paths |

---

## Supporting Portfolio Documents

- **[ai-usage-overview.md](./ai-usage-overview.md):** Evidence-backed review of how AI tools were used transparently, where human judgment challenged or overruled AI output, and how correctness was verified via TypeScript compilation, ESLint, and Jest integration tests.
- **[redaction-log.md](./redaction-log.md):** Exact log of every redaction placeholder, policy justification, share-link advisories, and credential rotation recommendations.

Gemini all session links:
session 1 - https://share.gemini.google/SIsajqu4dlfq
session 2 -
https://share.gemini.google/Ir8abVQD6sD6
session 3 -
https://share.gemini.google/xSOhz55BmpY9

Antigravity session:
In JSON
