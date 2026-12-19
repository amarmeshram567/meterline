# Meterline — LLM Cost Optimizer

Meterline helps developers and engineering teams see what their LLM API calls cost each month, and which changes could reduce
that spend. A user describes their workload (by form, or in plain English), and gets a per-line breakdown of five savings levers,
the reasons for each recommendation, and a shareable report. Every saving is an estimate, and its assumptions are shown beside it.

**Status:** the application is built and tested locally. It is **not deployed yet**, and no demo video has been recorded.
Deployment needs hosting and database accounts that the build environment does not have. See [Deployment](#deployment).

## Who it is for

Developers, founders and small engineering teams that pay for LLM APIs and want to know whether a cheaper model, prompt caching,
batch pricing, committed capacity or routing would cut the bill without breaking the quality they need.

## Features

- **Workload builder:** up to 25 workload lines, with field validation, a browser-saved draft, and no sign-in.
- **Plain-English intake (optional):** Gemini turns a description into workload fields. Output is validated strictly, a hard daily
  budget of $5 fails closed, and the manual form is always available as a fallback.
- **Deterministic cost engine:** baseline, model downgrade, routing, prompt caching, batch pricing and a 20% committed-capacity
  discount, applied in a fixed order with no double counting. Every figure is integer arithmetic, and each step is shown.
- **Results dashboard:** current, optimized, monthly and annual savings, a per-lever chart, per-line recommendations with one-sentence
  reasons, and up to three alternatives with their price, tier and trade-off.
- **Saved reports:** a read-only public report at `/report/:slug` with allow-listed fields only, plus a social-preview image.
- **Email:** the visitor can ask for the report link by email (Resend). The result says whether the email was sent, failed, or
  was not configured.
- **Honest thresholds:** savings above $1,000 a month show a Meterline contact prompt; under $50, or an already-efficient workload,
  get a plain message and an optional price-drop alert sign-up.

## Technology stack

| Layer | Choice | Why |
|---|---|---|
| Frontend | React 19, Vite 8, Tailwind CSS 4, React Router 7, Recharts 3 (lazy-loaded), Lucide icons | Fast builds, small bundle, one styling system |
| Backend | Node 22, Express 5 (ES modules), Helmet, CORS, express-rate-limit | Small surface area, standard security middleware |
| Validation | Zod 4 on server and client; `z.toJSONSchema` generates the Gemini schema | One definition for the API contract and the model output |
| Database | PostgreSQL 16 (Neon in production), `pg` with parameterized SQL, SQL migrations with checksums | See decision 2 below |
| AI | Google Gemini via `@google/genai` (server only) | Extraction only; never prices or savings |
| Email | Resend HTTP API, plain text only | No markup in outgoing mail |
| Images | `@resvg/resvg-js` renders the Open Graph PNG from SVG | No browser needed on the server |
| Tests | Vitest, Supertest, Testing Library, jsdom | One test runner for both projects |

JavaScript is used throughout, not TypeScript. The reasoning is in [`ARCHITECTURE.md`](ARCHITECTURE.md).

## Screenshots

Captured from the running application on 2026-12-17 against a local database, using the sample workload of 40,000 requests a month
on GPT-6.2 Sol. These are local captures, not the deployed site.

| Results, desktop | Results, phone (390 px) |
|---|---|
| ![Results page on desktop](docs/screenshots/results-desktop.png) | ![Results page on a 390 px phone](docs/screenshots/results-mobile.png) |

| Saved report, desktop | Saved report, phone (390 px) |
|---|---|
| ![Public report on desktop](docs/screenshots/report-desktop.png) | ![Public report on a 390 px phone](docs/screenshots/report-mobile.png) |

## Repository layout

```
client/   React app (landing, builder, intake, results, public report, legal pages)
server/   Express API, cost engine, Gemini client, email, migrations, tests
docs/     Screenshots used by this README
*.md      Required documentation (see table below)
```

| File | Contents |
|---|---|
| [`ARCHITECTURE.md`](ARCHITECTURE.md) | System design, data flow, controls, scaling, decision log |
| [`TESTS.md`](TESTS.md) | Every test, its file, and how to run it |
| [`PRICING_SOURCES.md`](PRICING_SOURCES.md) | Every price used, with source page and check date |
| [`MODEL_TIERS.md`](MODEL_TIERS.md) | Tier placements, the per-task rules, and what is judgment |
| [`PROMPTS.md`](PROMPTS.md) | Gemini system prompt, user template, output schema, limits |
| [`BUILD_LOG.md`](BUILD_LOG.md) | Dated record of the work |
| [`RETRO.md`](RETRO.md) | Retrospective (partly for the developer to complete) |
| [`GTM.md`](GTM.md) | Go-to-market plan (assumptions, not results) |
| [`UNIT_ECONOMICS.md`](UNIT_ECONOMICS.md) | Unit economics model (assumptions, not results) |
| [`AUDIT.md`](AUDIT.md) | Requirement checklist: complete, partial, not done |

## Running it locally

You need Node 22 and PostgreSQL 16.

### 1. Database

```bash
createdb meterline_dev
createdb meterline_test     # the test suite refuses any database whose name does not end in _test
```

### 2. Server

```bash
cd server
npm ci
cp .env.example .env        # then fill in the values; never commit .env
npm run migrate             # applies the SQL migrations
npm run dev                 # API on http://localhost:5000
```

### Testing the API with Postman

Import [`server/postman/Meterline API.postman_collection.json`](server/postman/Meterline%20API.postman_collection.json) into Postman. Start the server and PostgreSQL first, then run **Health** and **Catalog**. The collection's `baseUrl` defaults to `http://localhost:5000`. Run **Create report** before **Get report** or **Submit lead**; the created slug is saved automatically. **Extract workload from text (uses AI)** needs `GEMINI_API_KEY` and `GEMINI_MODEL` configured on the server and may consume the configured AI budget.

For failed requests, check the HTTP status and JSON response. Validation errors return `error.code` as `VALIDATION_FAILED` and field-specific messages in `error.fields`; include the response `error.requestId` when sharing a server-side error. AI provider failures use a generic response; check the server terminal for the matching `ai_provider_failed` event, which logs the provider error kind and HTTP status but not the prompt or API key.

### 3. Client

```bash
cd client
npm ci
cp .env.example .env        # VITE_API_BASE_URL only; no secrets in client env
npm run dev                 # app on http://localhost:5173
```

## Configuration

Server variables are validated at startup. Error messages name the variables that failed, never their values.

| Variable | Required | Notes |
|---|---|---|
| `DATABASE_URL` | yes | `postgres://` string. Neon needs `?sslmode=require`. |
| `IP_HASH_SECRET` | yes | At least 32 characters. Used to hash IP addresses before storage. |
| `CLIENT_URL`, `APP_BASE_URL` | yes | Frontend origin for CORS, and base for report links. |
| `PUBLIC_API_URL` | no | Public API origin, used by crawlers to fetch preview images. |
| `TRUST_PROXY` | yes | Number of proxies in front of the server (0 locally). |
| `GEMINI_API_KEY`, `GEMINI_MODEL` | no | Leave empty to disable AI intake. |
| `DAILY_GEMINI_BUDGET_USD` | no | Default 5. The configuration refuses any value above 5. |
| `GEMINI_MAX_INPUT_CHARS`, `GEMINI_MAX_OUTPUT_TOKENS`, `GEMINI_TIMEOUT_MS`, `GEMINI_THINKING_BUDGET` | no | Bounded cost and latency; see `PROMPTS.md`. |
| `RESEND_API_KEY`, `EMAIL_FROM` | no | Leave empty to skip email. Leads are still saved. `EMAIL_FROM` must use a verified Resend domain. |
| `VITE_API_BASE_URL` (client) | yes for builds | Public API base including `/api`. No `VITE_` name may hold a secret. |

## Tests

```bash
cd server && npm test     # 117 tests; needs PostgreSQL and a *_test database
cd client && npm test     # 49 tests; no database, no network
```

The full list, with files and coverage, is in [`TESTS.md`](TESTS.md).

## Checks

```bash
cd server && npm run lint && npm run check && npm test
cd client && npm run lint && npm test && npm run build
```

`npm run check` parses every server source file with `node --check`. The client build is the production build.

## Performance (local production build, not deployed)

Lighthouse 13.7.0, mobile emulation with simulated throttling, run against `vite preview` of the production build on 2026-12-17.

| Page | Performance | Accessibility | Best Practices |
|---|---|---|---|
| Landing (`/`) | 100 | 96 | 100 |
| Workload builder (`/optimize`) | 100 | 96 | 100 |

These numbers do not count toward the assignment target, which is measured on the deployed URL. They are recorded to show the
local build is well inside the target. The results and report pages were not measured with Lighthouse.

## Deployment

**Not deployed yet.** The following steps are prepared but have not been run:

1. Create a PostgreSQL database on Neon and copy its connection string with `sslmode=require`.
2. Deploy the API as a Node web service (`npm start` in `server/`). Set `TRUST_PROXY=1` behind one proxy, and set the variables
   in the table above from the host's secret store, never in the repository.
3. Run `npm run migrate` once against the Neon database. Each migration is recorded with a checksum, so later changes are caught.
4. Deploy the client as a static build (`npm run build` in `client/`, output in `client/dist`) with `VITE_API_BASE_URL` set to the
   deployed API `/api` URL.
5. Route `/share/*` from the frontend host to the API. Without this, social-preview crawlers receive the app shell and not the tags.
6. Check the deployed site, then run Lighthouse against the deployed URL and record the scores in this README.

Until these steps are done, the deployed URL is unknown and is not listed.

Deployed URL: **not yet deployed.**

## Engineering decisions

1. **The cost engine is deterministic and separate from AI.** Gemini is used only to turn a description into workload fields. It never
   computes costs, prices or savings. The engine uses exact integer arithmetic, so the same input always gives the same output, and
   each lever's saving is the difference between two stage totals, so the levers add up to the total exactly.
2. **`pg` with parameterized SQL instead of an ORM.** Prisma's engine binaries could not be downloaded in the build environment, so
   the code had to be runnable and testable here. Parameterized queries cover SQL injection, and the schema stays visible in one
   migration file with checksum protection. The reasoning is in `ARCHITECTURE.md`.
3. **Public output is built from an allow-list.** The public report and the calculation response are constructed field by field.
   A new database column cannot reach a visitor without being added to the list, and tests check that no email, company, role or
   internal identifier appears.
4. **The Gemini budget is a database ledger, not an in-memory counter.** Each call reserves its worst-case cost in one atomic update
   before it is made, and settles afterwards. Concurrent requests cannot exceed the cap, and a ledger failure refuses the call.
5. **AI is optional and cannot block the core product.** The manual form is the complete path. Every AI failure returns a stable
   code that routes the visitor to that form. Email failures keep the saved report and show the true status.

## Known limitations

- Gemini has been tested only against a mocked SDK. No live API call has been made, because no key is configured in this build.
- Resend has been tested only against a fake HTTP client. No email has been sent.
- Mistral model identifiers come from documentation URL slugs and are not confirmed against the live API.
- Groq models and two Gemini models are listed but unpriced, so they cannot be calculated.
- Price-drop alert sign-ups are stored, but no alert emails are sent.
- Tier placements are judgments tied to provider documentation, not benchmark results. See `MODEL_TIERS.md`.

## Demo video

**Not recorded yet.** When it is recorded, add its link here. Instructions for recording it:

1. Start from the landing page on a desktop browser, then open the optimizer and enter one workload line (for example GPT-6.2 Sol,
   40,000 requests a month, 3,000 input and 500 output tokens, 60% repeated prefix).
2. Show the results page: the summary tiles, the savings-by-lever chart, one recommendation reason, and the alternatives table.
3. Save the report, copy the link, and open it in a private window to show the public page with no form fields.
4. Show the phone layout of the same two pages at 390 px width.
5. Keep the recording under three minutes, and say aloud that every saving is an estimate from list prices with the stated assumptions.

Do not show a real customer's data. Use only the sample workload above.

## Licence

Not yet decided. The repository is private until the licence and legal entity details are confirmed.
