# Architecture

This document describes what is built, why it is built that way, and what is not built. Nothing is described as working unless a
test or a manual check backs it. Test counts are in [`TESTS.md`](TESTS.md).

## System overview

```mermaid
flowchart LR
  subgraph Browser
    UI[React app<br/>builder, results, report]
    DRAFT[(localStorage<br/>draft only)]
    UI --- DRAFT
  end
  subgraph API[Express API]
    CALC[POST /api/calculate]
    REP[POST /api/reports<br/>GET /api/reports/:slug]
    LEAD[POST /api/reports/:slug/lead]
    ALERT[POST /api/alerts]
    AI[POST /api/ai/extract]
    SHARE[GET /share/:slug<br/>GET /api/reports/:slug/og.png]
    ENG[Cost engine<br/>pure, integer arithmetic]
    LEDGER[Budget ledger]
  end
  DB[(PostgreSQL<br/>reports, leads, alerts,<br/>ai_usage_daily, ai_request_log)]
  GEM[Google Gemini<br/>extraction only]
  MAIL[Resend<br/>plain-text email]
  UI -->|JSON| CALC
  UI -->|JSON| REP
  UI -->|JSON| LEAD
  UI -->|JSON| ALERT
  UI -->|JSON| AI
  CALC --> ENG
  REP --> ENG
  REP --> DB
  LEAD --> DB
  LEAD --> MAIL
  ALERT --> DB
  AI --> LEDGER --> DB
  AI --> GEM
  SHARE --> DB
```

Solid lines are implemented. Crawlers reach `/share/:slug` (server-rendered tags) and then follow a redirect to `/report/:slug` in the
browser. Deployment must route `/share/*` to the API; without that, crawlers receive only the app shell.

## Data flow: plain English to final report

1. **Input.** The visitor either fills in the form (builder) or describes the workload in English (intake). Intake sends the text to
   `POST /api/ai/extract`. The server calls Gemini with a fixed system prompt and the text wrapped in delimiters. The response is parsed
   as JSON and checked against a strict Zod schema. The schema allows only priced model IDs, only fields that exist, and at most five
   lines and five questions. Anything else becomes an error, and the visitor is sent to the form with the failure explained.
2. **Review.** The visitor edits the extracted lines. Fields the model estimated are marked as estimated, and the visitor can change them.
   The draft is stored in the browser only.
3. **Calculation.** `POST /api/calculate` validates the lines again (the client's checks are not trusted), refuses the whole request if
   any line uses an unpriced model, and runs the cost engine. Nothing is stored. The same inputs always give the same output.
4. **Save.** Saving sends the lines to `POST /api/reports`. The server recalculates, and stores the lines and a snapshot of the result,
   with the pricing version. The public slug is random and unguessable.
5. **Share and email.** `GET /api/reports/:slug` returns the report through an allow-list (no email, company, role, IP hash, or internal
   identifiers). The visitor can save contact details; that stores one lead per report and, if email is configured, sends the report link
   and headline totals as plain text. The stored status records whether the email was sent, failed, or not configured.

## Cost engine

The engine is pure: no database, network or clock. It lives in `server/src/engines/`.

Order of levers, per workload line:

| Stage | Rule | Applies when |
|---|---|---|
| 1. Baseline | Current model, standard price | always |
| 2. Downgrade | Cheapest priced model at or above the minimum tier for the task and quality bar | quality is not "must stay frontier" |
| 3. Routing | Share of simple requests sent to the cheapest acceptable model | only if the line was not already downgraded, so the two never both apply to the same tokens |
| 4. Caching | Repeated prefix tokens billed at the cache-read price, minus cache-write cost | cache price is lower than standard input for this volume |
| 5. Batch | Batch-eligible share billed at the batch price | the provider documents a batch price |
| 6. Committed capacity | 20% assumed discount on the result | always, labelled as Meterline's assumption, not a provider price |

Each stage's total becomes the input to the next. A lever's saving is the difference between two consecutive totals, so the savings
add up exactly to baseline minus final. This is how double counting is prevented: no lever sees tokens another lever has already moved.

Arithmetic: prices are stored as strings and parsed exactly. Per-token prices are multiplied out in integer picodollars, converted to
integer micro-dollars with a single floor at each stage, and percentages are integer basis points. There is no floating point in the money path.

Cache writes are approximated as `min(100%, 100% × seconds per month ÷ (requests × cache lifetime))`. This is an estimate, and it is
labelled as one in the assumptions shown to the visitor.

Batch and cache discounts stack only where the provider documents that they combine. Otherwise the engine takes the cheaper of the two
for each eligible share.

Each line returns its stages, its alternatives, a recommendation with a one-sentence reason, and the assumptions used. The recommendation
thresholds are: savings above $1,000 a month show the Meterline contact prompt; savings below $50 a month, or a workload with no lever
applied, get the honest "already efficient" message and the optional alert sign-up.

## Plain-English intake controls

| Control | Value | Where |
|---|---|---|
| Daily budget | $5 maximum (refused above that by configuration) | `DAILY_GEMINI_BUDGET_USD`, `budgetLedger.js` |
| Reservation | Worst case: input size upper bound + output cap + thinking budget, priced at the configured model's rates | `aiService.js` |
| Atomicity | One conditional `UPDATE` per reservation: it succeeds only while `reserved + spent + amount ≤ cap`. Two concurrent requests cannot both pass the last slot | `budgetLedger.js` |
| Settlement | Actual cost is recorded after the call. A timeout keeps the full reservation (the call may have been billed). A rate limit records zero | `aiService.js` |
| Fail closed | If the ledger cannot be read or written, the call is refused and no Gemini request is made | `aiService.js` |
| Day boundary | UTC date key | `budgetLedger.js` |
| Timeout | Per request, default 15 s, configurable 1–30 s | `geminiClient.js` |
| Input | 2,000 characters by default; longer is refused before any call | `env.js`, validators |
| Output | Maximum 1,024 tokens; temperature 0; JSON MIME type | `geminiClient.js` |
| Rate limit | 5 requests per IP per 10 minutes | `app.js` |

The reservation counts bytes, which overestimates tokens for most text. That makes the cap conservative, not exact. A test runs ten
concurrent requests under a cap that admits exactly three, and checks that exactly three reach the provider.

## Database

Tables are created by SQL migrations in `server/db/migrations/`. The runner records each migration with a SHA-256 checksum, runs each in
a transaction, and stops if an applied migration has changed.

| Table | Purpose | Notes |
|---|---|---|
| `reports` | Saved reports: slug, source, pricing version, totals, result snapshot | Totals are nullable only for reports saved before the engine existed |
| `report_lines` | Workload lines of each report | Stores the inputs used for the calculation |
| `leads` | Contact details, one per report | `UNIQUE (report_id)` decides races; `email_status` is `pending`, `sent` or `failed` |
| `price_alert_signups` | Price-drop sign-ups, optionally tied to a report | `UNIQUE NULLS NOT DISTINCT (email, report_id)`; requires PostgreSQL 15 or later |
| `ai_usage_daily` | Budget ledger, one row per UTC day | Non-negative counters |
| `ai_request_log` | One row per AI attempt, for per-IP history | No description text is stored |

Addresses are stored in lower case. Email addresses and company names are never written to logs. IP addresses are stored only as
HMAC-SHA256 hashes keyed by `IP_HASH_SECRET`.

## Security

- **Headers and origins:** Helmet defaults; CORS allows only `CLIENT_URL`; methods limited to GET, POST and OPTIONS.
- **Input limits:** 32 KB request bodies; strict Zod schemas reject unknown fields; at most 25 workload lines per request; AI input capped.
- **Rate limits:** global 120 requests per minute per IP; calculate and save 60 per minute; lead capture and alerts 5 per hour; AI intake
  5 per 10 minutes. Limits are held in memory, which is correct for one instance only (see scaling).
- **Errors:** every error response has a stable code, a fixed message and a request id. Unexpected errors are logged without their message
  text, because database and provider messages can contain sensitive values, and the response says only that something went wrong.
- **Secrets:** read from the environment and validated at startup. Error messages name variables, never values. No `VITE_` variable
  carries a secret, and the client bundle contains only the public API base URL.
- **Privacy of public output:** the public report and calculation response are built from allow-lists. Tests check that no email,
  company name, role, IP hash, or internal identifier appears in a response or an outgoing email.
- **Email:** plain text only, sent over HTTPS to Resend with the key in the Authorization header. Provider error bodies are never copied
  into errors or logs.
- **Enumeration:** unknown report slugs return 404 with a generic message. Duplicate lead submissions return 409 without showing the
  stored address.

## Stack rationale

- **Express 5 and plain JavaScript:** small, widely understood, and easy to test with Supertest. TypeScript was not used, so the
  types are enforced at runtime by Zod at every boundary instead.
- **React with Vite:** a single-page app is enough, because the only server-rendered page is the share page, which is a template.
- **PostgreSQL:** the data is relational (reports, lines, leads, a daily ledger that needs atomic updates). Neon is the planned host.
- **Recharts, lazy-loaded:** the chart library is only downloaded on the results page.
- **Resvg for Open Graph images:** renders SVG to PNG without a headless browser, which would be slow and heavy on a server.

## Decision log

| # | Decision | Reason | Replaces |
|---|---|---|---|
| 1 | `pg` with parameterized SQL instead of Prisma | Prisma 7 needs a schema-engine binary for migrations, and its download was refused by the build environment. The code had to run and be tested here. The brief allows another suitable database layer. | Phase 1 plan (Prisma) |
| 2 | SQL migrations with a small runner | Each migration runs in a transaction and is recorded with a checksum. A changed applied migration stops the runner, so history cannot change silently. | Prisma Migrate |
| 3 | `reports` totals are nullable | Reports saved before the engine existed have no honest totals. Storing zeros would look like results. A CHECK keeps the snapshot and version consistent. | NOT NULL in the Phase 1 plan |
| 4 | Model catalog labels verification status | Identifiers inferred from documentation URL slugs are marked "pending API check", never shown as verified. | — |
| 5 | Lead capture separate from report saving | The report is saved first, so a later email failure cannot cost the visitor their report. | — |
| 6 | Rate limits in memory | Enough for one instance. The Gemini budget is in the database, so it holds across instances. | — |
| 7 | Integer money arithmetic, no floats | Floating point would make totals depend on order of operations and make the worked examples unreliable. | — |
| 8 | Gemini extracts only | Prices and savings must be traceable to a source. A model can misread numbers, so it never computes them. | — |
| 9 | Snapshot stored with each report | The public report shows what was calculated, even if prices change later. The pricing version is recorded. | — |
| 10 | Lever savings as stage differences | Makes the no-double-counting property exact and testable, not approximate. | — |

## Scaling to 10,000 reports per day (design estimate, not measured)

The Phase 1 estimate is 10,000 reports a day, about 0.12 writes per second on average. Peaks would be higher, but a single API instance and
a pooled Neon connection would be well within what Node and PostgreSQL handle for that rate. No load test has been run.

What would need to change, in order of likely pressure:

1. **Gemini spend, not infrastructure.** Each extraction has a real cost, so the $5 daily cap bounds the AI feature. The number of calls that fits
   under it depends on input length and is not estimated here. Raising the cap is a product decision, not a technical one.
2. **Rate limits.** In-memory limits are per instance. With several instances, move them to a shared store (for example PostgreSQL or Redis)
   so that a client cannot multiply its quota by the number of instances.
3. **Database connections.** Use Neon's pooled connection string and keep the `pg` pool small per instance.
4. **Report reads.** Saved reports are immutable, so they can be cached at the CDN edge for a long time, with the slug as the cache key.
5. **Image generation.** Open Graph images are rendered on request. They should be generated once, stored, and served from the CDN.

## Accessibility and performance

- Every form control has a visible label, `aria-invalid` when it has an error, and `aria-describedby` linking helper and error text.
- Status messages pair colour with a text label. Tables have captions, and the chart has an accessible name.
- Keyboard focus uses a visible ring. A skip link appears on every page. `prefers-reduced-motion` disables transitions.
- Routes other than the landing page are split into separate chunks, and the chart library loads only when a chart is shown.
- Lighthouse on the local production build: Performance 100, Accessibility 96, Best Practices 100 for the landing and builder pages
  (see README). The deployed site has not been measured.

## What is not built

| Item | State |
|---|---|
| Deployment of frontend and backend | Not done. Steps are in README. |
| Neon production database | Not connected |
| Lighthouse on the deployed URL | Not done |
| Live Gemini call | Not made (no key); tested against a mock |
| Live Resend email | Not sent (no key or verified domain); tested against a fake client |
| Price-drop alert emails | Not built; sign-ups are stored only |
| Demo video | Not recorded |
