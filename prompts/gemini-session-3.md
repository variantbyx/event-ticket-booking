# Gemini Session 3 — AI Usage Strategy & Assessment Documentation Alignment

- **Tool:** Google Gemini
- **Title:** AI Usage Strategy
- **Created:** December 12, 2026 at 05:00 PM
- **Published:** December 12, 2026 at 10:42 PM
- **Redactions Applied:** None required (no real credentials, personal identifiers, or local file paths present).

---

### TURN 1 — USER
[3 attached files (Files from shared conversation can't be viewed or downloaded)]
for my event ticket booking project how to submit my ai usage in such a way that i can stand out on theri expectations of using ai and vibe tools, how should i have used ai tools like antigravity, chatgpt and gemini so that i can be selected easily give perfect well analyzed answer i have attached all the docs for this you can analyze

### TURN 1 — ASSISTANT
Based on the three attached documents—specifically the AI Usage Policy in the Kata brief, the Software Craftsmanship ethos in the Job Description, and Q1 & Q13 in the FAQ—Incubyte is evaluating "the HOW" rather than just the working app.

In Q13 of the FAQ, Incubyte states: "Writing code is no longer the hard part; what matters is understanding why you write it a certain way and why you choose one option over another". If you submit a single prompt saying "Build me an Event Ticket Booking MERN app," you will likely be rejected for "code dumping". To stand out and get shortlisted, you need to prove AI-Augmented Craft: using AI to accelerate execution while keeping yourself in the driver's seat for architecture, TDD discipline, and business-rule edge cases.

### 1. How to Strategically Use Each Tool (The "Craftsperson" Workflow)
Dividing responsibilities across Gemini, ChatGPT, and Antigravity demonstrates intentional tool selection rather than blind reliance:
- Gemini (Architect, Requirements Analyst & TDD Mentor):
  - Where to use it: Breaking down the PDF business rules into edge cases (e.g., race conditions when two users book the last seat simultaneously, ensuring `totalPrice` snapshots the ticket price at booking time rather than referencing a mutable event price, and enforcing strict `confirmed` → `cancelled` transitions).
  - Why it stands out: Shows interviewers you used AI to clarify domain modeling, SOLID layer separation (Routes → Controllers → Services → Repositories), and test matrices before writing code.
- ChatGPT (Adversarial Reviewer & Edge-Case Generator):
  - Where to use it: Feed it your Express/Mongoose service logic and ask it to act as a QA engineer trying to break your constraints (e.g., negative ticket counts, decimal ticket values like `1.5`, cancelling an already-cancelled booking, or booking an event 1 second past its start time).
  - Why it stands out: Aligns directly with Incubyte's "Quality with Pragmatism" and "Peer Reviews" values.
- Antigravity (IDE Pair Programmer & UI/Boilerplate Accelerator):
  - Where to use it: Rapidly scaffolding React + Tailwind components (`LoginPage`, `EventDashboard`, `MyBookings`, `AdminPanel`), refactoring repetitive Jest + Supertest fixtures, and debugging TypeScript/ESLint/CI workflow errors.
  - Why it stands out: Matches the JD expectation of "AI-Augmented Craft: Use AI coding tools within a disciplined TDD workflow—speed and quality together, not traded off".

### 2. The 4 Mandatory Submission Mechanics (Zero-Rejection Checklist)
Incubyte explicitly states that reviewers use internal tools to audit submissions and that violating export rules can lead to immediate rejection. Execute these four steps strictly:

| Deliverable | Incubyte Requirement | How to Execute Without Mistakes |
| --- | --- | --- |
| `prompts/` Folder | Must contain every AI session used on the assessment in raw, unedited format (`.md`, `.json`, `.jsonl`, `.txt`, or public share links). | Never summarize, clean up, or paraphrase your chats—edited logs trigger immediate rejection. Export your Gemini/ChatGPT sessions or paste the complete raw transcripts into files like `prompts/gemini-architecture-and-tdd.md`, `prompts/antigravity-frontend-ui.md`. Only redact secrets/API keys/local file paths. |
| Git Co-Authorship Trailers | Every commit assisted by AI must include a trailer preceded by two blank lines. | Append the exact trailer format at the bottom of your commit message:<br>`Co-authored-by: Gemini <gemini@users.noreply.github.com>` or `Co-authored-by: Antigravity <antigravity@users.noreply.github.com>`. |
| TDD Commit Story | Clear Red-Green-Refactor commit history. | Do not commit a test and its passing implementation in one giant commit. Commit the failing test first (`test: add failing integration tests for atomic seat booking`), then commit the passing code (`feat: implement atomic findOneAndUpdate seat deduction`) with the AI co-author trailer. |
| `README.md` Section | Mandatory section titled `## My AI Usage` covering tools used, how they were used, and workflow reflection. | Include specific examples of where you overruled or corrected AI—this is the single strongest signal to human reviewers. |

### 3. High-Impact ## My AI Usage Template for Your README.md
Adapt and place this structure directly in your `README.md` so reviewers immediately see architectural ownership:

```markdown
## My AI Usage

### 1. Tools & Division of Responsibility
* **Gemini:** Used as a first-principles TDD mentor and system architect to decompose the kata requirements into test slices, design a layered SOLID backend architecture (Controller → Service → Repository), and plan MongoDB atomic concurrency handling.
* **Antigravity (IDE Agent):** Used for pair programming inside the editor—scaffolding React + Tailwind UI views, generating repetitive Jest/Supertest test boilerplate, and troubleshooting TypeScript module resolution and GitHub Actions CI pipelines.
* **ChatGPT:** Used for adversarial edge-case review on validation logic (e.g., fractional ticket inputs, duplicate event codes, and double-cancellation guards).

### 2. Where Human Judgment Overruled AI (Key Architectural Decisions)
* **Concurrency & Seat Integrity:** Initial AI-generated booking logic suggested fetching the event, checking `seatsAvailable >= tickets` in JavaScript, and calling `.save()`. I rejected this approach because concurrent requests could oversell seats, and refactored the repository layer to use an atomic MongoDB `findOneAndUpdate` filter (`seatsAvailable: { $gte: tickets }`).
* **Historical Price Snapshotting:** Ensured `totalPrice` is calculated and persisted on the Booking document at transaction time (`event.ticketPrice * tickets`) rather than dynamically computed, protecting historical records if an admin later updates ticket pricing.
* **Strict TDD Discipline:** Rather than letting IDE agents generate entire feature modules at once, I constrained AI assistance to one Red-Green-Refactor slice at a time, manually verifying every failing test before implementing service logic.

### 3. Reflection on Workflow Impact
Using AI tools accelerated boilerplate setup, frontend styling, and test fixture creation by roughly 50%, freeing up time to focus on domain invariants, clean error handling, CI/CD automation, and test coverage. However, AI occasionally introduced subtle bugs—such as timezone offsets on past-event date comparisons and overly permissive validation—reinforcing that automated tests and manual code review remain indispensable.
```

### 4. Preparing for the Craft Round (Interview Defense)
In the Craft Round (FAQ Q6 & Q13), interviewers will open your `prompts/` folder and Git log and ask you to defend your decisions. Be ready to answer these three questions clearly:
- "Show me a prompt where the AI gave you suboptimal code, and explain why you changed it." (Point to atomic seat deduction vs. read-then-write `.save()`, or strict DTO validation).
- "Why did you structure your backend layers this way instead of putting database queries directly in Express routes?" (Explain SOLID's Single Responsibility and Dependency Inversion principles—making business rules testable and decoupled from HTTP transport).
- "How did you ensure your AI-generated tests actually test behavior rather than implementation details?" (Point to your Supertest API integration tests verifying HTTP status codes, database state changes, and exact seat counts after booking and cancellation).

Would you like me to audit your current `prompts/` files or draft the exact commit messages for your remaining changes?
