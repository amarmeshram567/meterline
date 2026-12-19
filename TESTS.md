# Tests

Counts below come from `npx vitest list` and were confirmed by a full `vitest run`:

- **Server:** 117 tests in 11 files, run against PostgreSQL 16 (`meterline_test`). Last run: 117 passed.
- **Client:** 49 tests in 5 files, with no database and no network. Last run: 49 passed.
- **Engine:** 21 tests in `server/tests/engine/costEngine.test.js`, included in the server count.

## How to run

```bash
# Server: needs PostgreSQL running and a database whose name ends in _test
cd server && npm test                  # run all server tests
cd server && npx vitest run tests/engine     # only the cost engine

# Client: no services needed
cd client && npm test
```

The server suite refuses to run against any database whose name does not end in `_test`. Set `TEST_DATABASE_URL` to change the
connection. The migrations are applied to the test database automatically before the suite runs.

Checks run alongside the tests:

```bash
cd server && npm run lint && npm run check   # eslint, then node --check on every .js file
cd client && npm run lint && npm run build   # eslint, then the production build
```

## Requirement coverage

| Brief requirement | Where it is tested |
|---|---|
| Five or more cost-engine tests, with hand-checked worked examples | `tests/engine/costEngine.test.js`: two worked examples whose expected figures are written out in the test file |
| No double counting between levers | `no double counting` (2 tests) in the engine file |
| At least two Gemini output validation tests | `ai.test.js`: invalid model output (5 tests), and `geminiClient.test.js` |
| Invalid input and missing required fields | `validators.test.js`, `workloadLineSchema`, and `reports.api.test.js` |
| Gemini timeout and failure | `ai.test.js` provider failures, and `geminiClient.test.js` timeout and 429 tests |
| Manual fallback | `ai.test.js` manual fallback (3 tests) |
| Daily budget enforcement and fail-closed | `ai.test.js` daily budget (2 tests, including 10 concurrent requests) and fail-closed (1 test) |
| Report privacy | `reports.api.test.js` and `publicApi.test.js`: allow-list tests, plus `reportEmail.test.js` (no company, role or IDs in email) |
| Public report retrieval | `reports.api.test.js` `GET /api/reports/:slug` tests |
| Lead capture validation | `reports.api.test.js` lead tests, `validators.test.js` `leadCreateSchema` |
| Rate limits | `safety.api.test.js` rate limiting (2 tests) |
| Error and security headers | `safety.api.test.js` error responses and security headers |
| Email failure keeps the lead | `reportEmail.test.js`, and the client status test in `results.test.jsx` |
| Frontend forms, results, report and not-found pages | `pages.test.jsx`, `results.test.jsx`, `workloadModel.test.js`, `draftStorage.test.js`, `apiClient.test.js` |

## Not covered by automated tests

- **Live Gemini.** Every Gemini test uses a mocked SDK. No live call has been made, because no key is configured in this build.
- **Live Resend.** Email tests use a fake HTTP client. No email has been sent.
- **Browser end-to-end flows.** There is no Playwright suite in the repository. Browser checks were run as scripts outside the repo:
  the results and report pages were checked at 320, 360, 390, 768 and 1280 px for page overflow, clipped tables and console errors,
  and no problems were found after the fixes recorded in `BUILD_LOG.md`. These checks are not repeatable from this repo yet.
- **Lighthouse on the deployed site.** Not run. Local production-build scores are in the README.
- **Real devices.** All mobile checks are emulated viewports in desktop Chromium.

## Full test list (generated from `npx vitest list`)

## Server tests (117)

### `server/tests/server/ai.test.js` — 20 tests

- plain-English intake: happy path > returns validated suggestions, settles the budget and logs without the description text
- plain-English intake: happy path > sends the system prompt, the JSON schema and a zero temperature to the model
- plain-English intake: invalid model output > rejects output that is not JSON, charges the reservation and reports a clear error
- plain-English intake: invalid model output > rejects a model that is not in the priced catalog
- plain-English intake: invalid model output > rejects a provider that does not own the model
- plain-English intake: invalid model output > rejects extra keys the schema does not define
- plain-English intake: invalid model output > rejects numbers outside the allowed range
- plain-English intake: provider failures > returns 504 AI_TIMEOUT on a timeout and keeps the full reservation as spent
- plain-English intake: provider failures > returns 503 AI_UNAVAILABLE with a retry hint on a rate limit, and charges nothing
- plain-English intake: provider failures > returns 503 AI_UNAVAILABLE on a provider error
- daily budget > blocks the call before it is made when the reservation would exceed the cap
- daily budget > admits exactly as many concurrent calls as the cap allows
- fail-closed behaviour > makes no model call when the budget ledger cannot be read
- fail-closed behaviour > still returns the answer when the settlement write fails
- manual fallback > reports AI as disabled when no key is configured, and the catalog keeps working
- manual fallback > stays disabled when the configured model is not a priced Google model
- manual fallback > is enabled only with a key and a priced Google model
- prompt and schema > keeps the visitor's text inside the data block and strips the delimiter
- prompt and schema > generates a JSON Schema limited to priced models
- prompt and schema > accepts a valid reply and rejects an empty line list

### `server/tests/server/config.test.js` — 6 tests

- loadConfig > accepts a complete development configuration and applies safe defaults
- loadConfig > rejects a daily Gemini budget above the $5 assignment ceiling
- loadConfig > rejects a missing IP hashing secret and names only the variable
- loadConfig > never echoes a secret value in the error message
- loadConfig > requires https for the client origin in production
- loadConfig > rejects a database URL that is not a PostgreSQL connection string

### `server/tests/server/database.test.js` — 7 tests

- database constraints > enforces one lead per report at the database level
- database constraints > rejects a non-positive monthly request count even if the application check were bypassed
- database constraints > stores email addresses only in lowercase
- database constraints > removes a report's lines and lead when the report is deleted
- database constraints > uses parameterized queries so hostile input is stored as data, not SQL
- migrations > is idempotent: running again applies nothing and succeeds
- migrations > refuses to run the test suite against a non-test database

### `server/tests/server/geminiClient.test.js` — 5 tests

- createGeminiClient > sends JSON-only, zero-temperature requests with the schema and thinking budget
- createGeminiClient > aborts a call that runs past the timeout and reports it as a timeout
- createGeminiClient > classifies HTTP 429 as a rate limit
- createGeminiClient > classifies other failures as provider errors and keeps the status
- createGeminiClient > never copies the API key or SDK message into the error

### `server/tests/server/intake.api.test.js` — 4 tests

- POST /api/ai/extract while AI intake is disabled > returns AI_DISABLED with a message that points to the manual form
- POST /api/ai/extract while AI intake is disabled > rejects text above the configured input limit before any provider call
- POST /api/ai/extract while AI intake is disabled > rejects empty intake text
- POST /api/ai/extract while AI intake is disabled > keeps the manual workflow working while AI is disabled

### `server/tests/server/publicApi.test.js` — 14 tests

- POST /api/calculate > returns the calculation without storing anything
- POST /api/calculate > refuses the whole request when a line uses a model without a verified price
- POST /api/calculate > refuses an unpriced Google model too, which is listed but not priced
- POST /api/calculate > rejects unknown fields and too many lines
- POST /api/calculate > produces the same numbers for the same inputs (deterministic)
- GET /api/catalog > marks which models have a verified price, and contains no price figures
- POST /api/alerts > stores a lower-cased address and returns the same response for a repeat sign-up
- POST /api/alerts > ties the sign-up to a saved report when one is given
- POST /api/alerts > refuses an unknown report link
- POST /api/alerts > rejects an invalid address without echoing it
- social preview > serves a share page with Open Graph and Twitter tags that point at the report and the image
- social preview > returns 404 for a malformed or unknown share link
- social preview > serves a 1200 x 630 PNG preview image
- social preview > escapes markup in the share page template

### `server/tests/server/reportEmail.test.js` — 10 tests

- email client > does not call the provider at all when no key or sender is configured
- email client > sends plain text only, with the key in the Authorization header and the recipient as an array
- email client > classifies a 429 as rate_limited, without copying the provider body into the error
- email client > classifies other refusals as provider_error with the status only
- email client > classifies a timeout as timeout and an unreachable provider as provider_error
- report email through the lead endpoint > emails the report link and the headline totals, marks the lead sent, and returns sent
- report email through the lead endpoint > never puts company, role, spend band or internal ids in the email
- report email through the lead endpoint > keeps the lead, marks the email failed, and still returns the report link when the provider refuses
- report email through the lead endpoint > stores the lead as pending and sends nothing when email is not configured
- report email through the lead endpoint > does not send a second email when the report already has a lead

### `server/tests/server/reports.api.test.js` — 13 tests

- POST /api/reports and GET /api/reports/:slug > stores a report and returns it through the public endpoint
- POST /api/reports and GET /api/reports/:slug > returns totals from the stored calculation, not a live recalculation
- POST /api/reports and GET /api/reports/:slug > returns only allow-listed fields: no email, company, role, internal ids or value origins
- POST /api/reports and GET /api/reports/:slug > returns a report with the calculation stored as JSON (no BigInt values)
- POST /api/reports and GET /api/reports/:slug > returns the same not-found response for an unknown slug
- POST /api/reports and GET /api/reports/:slug > rejects a malformed slug before it reaches the database
- POST /api/reports and GET /api/reports/:slug > rejects an invalid report body with field-level messages
- report privacy > never exposes lead details or internal identifiers on the public report
- report privacy > builds the public DTO from an allow-list, so an unexpected column is dropped
- POST /api/reports/:slug/lead > saves a lead, links it to the report, and returns the report link
- POST /api/reports/:slug/lead > rejects a second lead for the same report with 409 and does not reveal the stored address
- POST /api/reports/:slug/lead > returns 404 when the report does not exist
- POST /api/reports/:slug/lead > rejects invalid lead data without writing anything

### `server/tests/server/safety.api.test.js` — 8 tests

- rate limiting > returns 429 with a Retry-After header and a stable error code once the lead limit is reached
- rate limiting > limits the AI intake route separately, so AI abuse cannot exhaust the form endpoints
- error responses > never reveals the message of an unexpected internal error
- error responses > rejects bodies over the size limit with 413
- error responses > rejects malformed JSON with a clear code
- error responses > returns a generic 404 body for unknown routes
- error responses > includes a request id header and echoes it in errors
- security headers and CORS > sends Helmet headers and allows only the configured client origin

### `server/tests/server/validators.test.js` — 9 tests

- workloadLineSchema > accepts a complete line for a catalog model
- workloadLineSchema > rejects a line that is missing required fields and names them
- workloadLineSchema > rejects a model that does not belong to the stated provider
- workloadLineSchema > rejects unknown keys so that client-supplied totals cannot be injected
- workloadLineSchema > rejects out-of-range percentages and non-positive volumes
- reportCreateSchema > requires at least one line and caps the number of lines
- leadCreateSchema > normalizes the email address and treats blank optional fields as absent
- leadCreateSchema > rejects a malformed email address
- leadCreateSchema > rejects a spend band outside the fixed list

### `server/tests/engine/costEngine.test.js` — 21 tests

- money helpers > parses per-million prices exactly, without float error
- money helpers > rejects more than six decimal places
- money helpers > converts percentages to basis points exactly
- money helpers > floors pico to micro once
- baseline and single-line cost > prices a baseline line by hand: tokens x price per million
- baseline and single-line cost > chooses the long-prompt price above the threshold
- baseline and single-line cost > uses the standard price below the long-prompt threshold
- baseline and single-line cost > refuses a model that is not in the priced catalog
- worked example: downgrade, then committed capacity > applies a cheaper model and the 20% assumed discount, with exact levers
- worked example: caching and batch on a frontier model > prices caching, batch and committed capacity against hand-computed values
- no double counting > savings by lever add up exactly to baseline minus optimized, for one line and for many
- no double counting > never routes a line that was downgraded (routing is skipped, not stacked on the downgrade)
- quality bar > does not downgrade a line that must stay frontier
- quality bar > never moves to a model below the minimum tier for the task
- caching helpers > approximates one cache write per lifetime, capped at every request
- caching helpers > uses the input price for cache writes when the provider does not publish one
- caching helpers > returns no cache pricing for a model without cache support
- thresholds > shows the Meterline call to action only above $1,000 a month
- thresholds > shows the price alert below $50 a month
- thresholds > calls a line already efficient when no real lever applies, even though committed capacity is assumed
- thresholds > requires at least one line

## Client tests (49)

### `client/src/pages/pages.test.jsx` — 12 tests

- LandingPage > offers the primary call to action and labels the savings chart as illustrative
- LandingPage > states that no testimonials or customer logos are shown
- WorkloadBuilderPage > shows a loading state and then the first workload line
- WorkloadBuilderPage > adds, duplicates and deletes workload lines
- WorkloadBuilderPage > reports missing required fields with visible messages after checking the workload
- WorkloadBuilderPage > enables calculate only when every line is complete, and does not offer unpriced models
- WorkloadBuilderPage > saves edits to this browser and restores them on the next render
- WorkloadBuilderPage > shows an error with a retry button when the model list cannot load, and retries
- AiIntakePage > falls back to the manual form with a clear message when AI is disabled
- AiIntakePage > does not send a request for an empty description
- AiIntakePage > blocks descriptions over the character limit
- NotFoundPage > explains the page is missing and links back to the optimizer

### `client/src/pages/results.test.jsx` — 13 tests

- ResultsPage > sends the saved workload to the calculator as numbers and shows the server's totals
- ResultsPage > does not save anything until the visitor asks, and then shows the shareable link
- ResultsPage > keeps the results visible when saving fails, and shows that error on its own
- ResultsPage > offers price-drop alerts only when the server says savings are small
- ResultsPage > shows the call to action above $1,000, with the lead form only after the report is saved
- ResultsPage > shows a duplicate lead as its own message and keeps the saved link
- ResultsPage > tells the visitor the true email outcome when the status is %s (run with `sent`)
- ResultsPage > tells the visitor the true email outcome when the status is %s (run with `failed`)
- ResultsPage > tells the visitor the true email outcome when the status is %s (run with `pending`)
- ResultsPage > refuses to calculate while a line is incomplete, and does not call the server
- ResultsPage > explains an unpriced-model refusal from the server with a way forward
- ReportPage > shows a saved report read-only, with no forms
- ReportPage > says plainly when a link is not valid

### `client/src/services/apiClient.test.js` — 5 tests

- requestJson > returns the parsed body on success
- requestJson > turns a server error body into an ApiError with the safe message and fields
- requestJson > reads Retry-After so the UI can tell the visitor when to try again
- requestJson > reports a network failure as NETWORK_ERROR without exposing the underlying error
- requestJson > falls back to a generic message when the error body is not JSON

### `client/src/features/workload/draftStorage.test.js` — 6 tests

- draft storage > returns a single empty line when nothing has been saved
- draft storage > restores a saved draft exactly
- draft storage > stores only workload fields, never anything resembling a secret or contact detail
- draft storage > discards unreadable JSON, clears it, and reports the discard
- draft storage > discards a draft from an unknown version instead of misreading it
- draft storage > clearDraft removes the stored draft

### `client/src/features/workload/workloadModel.test.js` — 13 tests

- parseNumber > returns undefined for blank, non-numeric, and scientific-notation input
- parseNumber > parses plain integers and decimals
- validateLine > accepts a complete line for a model in the catalog
- validateLine > reports every missing numeric field by name
- validateLine > rejects a model that belongs to a different provider
- validateLine > rejects a model that has no verified price
- validateLine > rejects fractional request counts and percentages above 100
- validateDraft > returns errors keyed by line id and omits valid lines
- duplicateLine > copies every value but gives the copy a new id and its own origin object
- extractionToLines > copies extracted values as form strings and marks estimated versus extracted values
- extractionToLines > returns no lines for an empty or missing extraction
- toCalculationLines > sends only server-accepted keys, with numbers instead of strings
- toCalculationLines > labels a draft ai_assisted only when AI-extracted values are present
