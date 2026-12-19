# Build log

Entries record work that actually happened. Hours are recorded only when measured. Where they were not measured, the entry says so.

The git history has two calendar dates for this build (2026-12-16 and 2026-12-17). The brief asks for six dated entries. Six entries
would need dates that the history does not show, so this log has one entry per real date.

## Day 1 — 2026-12-16

**Hours worked:** Not measured (developer to fill in).

**Shipped today:**
- Phase 1 planning package delivered earlier in the session (audit, architecture, data model, API contracts, design system, checklist).
- Phase 2: client (Vite, React 19, Tailwind 4) and server (Express 5, ES Modules) projects with ESLint, Vitest, environment examples,
  startup configuration validation, health endpoint, `.gitignore`, and a CI workflow file (not yet run on GitHub).
- Phase 3: landing page, workload builder (add, edit, delete, duplicate, validation, saved draft), plain-English intake screen,
  review screen, privacy, terms, and 404 pages, with a shared design token set and accessible form controls.
- Phase 4: PostgreSQL schema as a SQL migration with constraints, migration runner with checksums, model catalog from official
  documentation, report storage, public report retrieval with an allow-list, lead capture with one lead per report, and the rate
  limits, validation, and security headers listed in `ARCHITECTURE.md`.
- Tests: 45 server tests and 33 client tests, all passing against a real PostgreSQL 16 database for the server.

**Learned:**
- The build environment's network policy refused the Prisma engine download, so Prisma's migration tooling could not run here.
  Switching to `pg` with SQL migrations kept the code testable. The change is recorded in `ARCHITECTURE.md`.
- Several model identifiers in the official documentation pages were only available as documentation URL slugs. They are labelled
  "not yet confirmed" in the builder instead of being presented as verified.
- Two of my own test assertions were wrong (a substring match on "tokens" and a missing "s" in a regular expression). Both were
  corrected by changing the test, not the code, after checking what the code actually did.

**Stuck on:**
- The Assignment PDF was not provided, so requirement coverage is checked against the master prompt only.
- No browser was available for visual checks, so responsive layout and screenshots have not been verified.
- Model pricing (Phase 6) needs official pricing pages with a check date. That work has not started.

**Tomorrow:**
- Phase 5: Gemini extraction on the server, strict Zod validation of its output, and the atomic daily budget guard.
- Confirm the Gemini model identifier and its price against Google's documentation before writing the budget maths.

## Day 2 — 2026-12-17

**Hours worked:** Not measured (developer to fill in).

**Shipped today:**
- Phase 5: Gemini extraction on the server with strict output validation, the reservation-based $5 daily budget ledger, timeouts and
  rate-limit handling, a manual fallback, and `PROMPTS.md` (commit `5fb248f`).
- Phase 6: pricing catalog with sources and check dates, model tiers, and a deterministic cost engine with five levers, integer
  arithmetic and no-double-counting tests (commit `885db7b`). `PRICING_SOURCES.md` and `MODEL_TIERS.md` were added later the same day.
- Phase 7: calculation API, stored report snapshots, results page with chart, per-line recommendations and alternatives, public report
  page, Open Graph image and social-preview page (commits `5fb248f`, `6057407`, `c64b880`).
- Phase 8: report email through Resend, with the lead's status stored and shown truthfully (commit `222ed54`). Price-alert emails are not
  built.
- Phase 9 checks: the results and report pages were checked at 320, 360, 390, 768 and 1280 px. Fixed a fixed-width lever table that
  was clipped at 320 px and alternatives tables that were hard to read on a phone (commit `35ac141`).
- Phase 10 preparation: Lighthouse on the local production build, the CI syntax check widened to every server file, four screenshots
  from the running app, and the required documentation files written or rewritten.

**Learned:**
- A page-level overflow check (`scrollWidth` against `clientWidth`) does not catch tables that clip inside a scrolling wrapper. The
  table-level check added today does.
- Storing a lead's email status is not enough: the form must show what actually happened, or it implies an email was sent.
- Lighthouse 13.9.0 was published on the day of this work, so the version used is 13.7.0, which is older than two weeks.
- The test count shown by `vitest list` differs from `vitest run` when a test uses `it.each`. The list shows one name for three runs.

**Stuck on:**
- No Gemini key, Resend key, verified email domain, Neon database or hosting account is available in this build. Deployment and live
  checks of Gemini and email are therefore not done.
- The assignment PDF is not in the repository, so the audit in `AUDIT.md` is checked against the master brief only.
- The MODEL_TIERS placements are judgments. The brief asks for benchmark or documentation sources for each tier; the provider pages support
  the model names, not the tiers.
- Lighthouse on the deployed URL is not possible until the site is deployed.

**Tomorrow:**
- Deploy the API and the client, connect Neon, and run the migration against it (steps in `README.md`).
- Run Lighthouse on the deployed URL and record the scores.
- Run one live Gemini call and one live Resend email with real keys, and record the results.

