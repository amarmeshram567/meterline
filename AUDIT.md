# Requirement audit

**Scope and limits.** This audit compares the build with the master brief. The assignment PDF it was derived from is not in the
repository and was not provided, so the assignment's own wording was not checked line by line. Status words:

- **Complete:** built, and backed by a passing test, a run check, or a file in the repository.
- **Partial:** built, but a stated part is missing, unmeasured, or depends on an assumption.
- **Not done:** not built, or needs an account or credential this build does not have.

Nothing is marked complete on the strength of intent. Test counts are from `npx vitest list` and the last full runs (server 117 passing,
client 49 passing).

## Product features

| Requirement | Status | Evidence / gap |
|---|---|---|
| Landing page with clear call to action | Complete | `client/src/pages/LandingPage.jsx`; test in `pages.test.jsx` |
| Workload builder: add, edit, delete, duplicate, validate, save draft | Complete | Builder page and `workloadModel.js`; tests |
| Plain-English intake with Gemini | Partial | Built and mocked-tested. No live call has been made (no key). |
| Manual fallback when AI fails or is off | Complete | `ai.test.js` manual fallback tests (3) |
| Cost engine: baseline, downgrade, routing, caching, batch, committed capacity | Complete | `tests/engine/costEngine.test.js` (21 tests) |
| Committed-capacity 20% labelled as an assumption | Complete | Shown as "assumed 20%" in results and `PRICING_SOURCES.md` |
| No double counting | Complete | Two dedicated tests in the engine file |
| Calculation explanations | Complete | Reasons and assumptions on the results page |
| Results dashboard: current, optimized, monthly, annual, percentage | Complete | `ResultsView.jsx`; screenshots in `docs/screenshots/` |
| Per-line breakdown | Complete | Line results with stage table |
| Real chart | Complete | Recharts savings-by-lever chart, lazy-loaded |
| Model comparisons: top 3 with price, tier and trade-off | Complete | Alternatives list (up to three) |
| Savings recommendations with one-sentence reason | Complete | `explanations.js`; tests |
| High-savings CTA above $1,000 a month | Complete | `thresholdFlags`; test in results page tests |
| Honest low-savings / already-efficient message with alert sign-up | Complete | Threshold logic and alert panel; tests |
| Public report URL with allow-listed fields | Complete | `reports.api.test.js` privacy tests |
| Open Graph image and Twitter tags | Partial | Image and tags built and tested. Crawler behaviour needs the deployed `/share` route. |
| Email capture | Complete | Lead form stores one lead per report; duplicate handling tested |
| Report email | Partial | Built and tested with a fake client. No email sent (no key or verified domain). |
| Price-drop alert sign-up | Partial | Stored, tested. No alert emails are sent. |

## Security and operations

| Requirement | Status | Evidence / gap |
|---|---|---|
| No login | Complete | No authentication routes exist |
| Helmet and CORS | Complete | `safety.api.test.js` security headers test |
| Rate limits | Complete | `safety.api.test.js` rate limiting (2 tests) |
| Input limits | Complete | Body size, line count, text length, strict schemas; tests |
| Secure error handling | Complete | `safety.api.test.js` error responses (5 tests) |
| Secrets server-side only; no `VITE_` secrets | Complete | Config validation; `.env.example` placeholders only; `server/.env` git-ignored |
| Daily Gemini budget ≤ $5, fail closed | Complete | `ai.test.js` budget tests incl. concurrency and fail-closed |
| Privacy: no email, company or internal IDs in public output or emails | Complete | Allow-list tests; `reportEmail.test.js` |

## Documentation

| Required file | Status | Evidence / gap |
|---|---|---|
| `README.md` | Partial | Written. Deployed URL is not available. Demo video not recorded. |
| `ARCHITECTURE.md` | Complete | Diagram, data flow, stack rationale, controls, database, security, scaling estimate (unmeasured) |
| `BUILD_LOG.md` | Partial | Two dated entries for the two real dates in the git history. The brief asks for six. |
| `RETRO.md` | Partial | Factual sections written. Personal reflection left for the developer, as the brief asks. |
| `TESTS.md` | Complete | Full generated list, commands and coverage map |
| `PRICING_SOURCES.md` | Partial | Every price listed with source and date. Dates disagree between two files; Mistral IDs unconfirmed. |
| `MODEL_TIERS.md` | Partial | Per-task rules and sources given. Placements are judgments; no benchmark cited, which the brief requires. |
| `PROMPTS.md` | Complete | Prompt, template, output structure, schema, rationale, limitations |
| `GTM.md` | Complete | 660 words; target user, channels, 30-day plan, unique channel, targets |
| `UNIT_ECONOMICS.md` | Complete | 663 words; assumptions, calculations, sensitivity; all figures labelled as assumptions |

## Testing

| Requirement | Status | Evidence / gap |
|---|---|---|
| At least 8 working automated tests | Complete | 166 entries across server and client |
| Five or more cost-engine tests | Complete | 21 engine tests |
| No double counting test | Complete | Two tests |
| Two or more Gemini output validation tests | Complete | Invalid-output tests in `ai.test.js` |
| Timeout, failure, manual fallback, privacy, lead validation, rate limits, budget, public report | Complete | Each has named tests (see `TESTS.md`) |
| Test Gemini integration | Partial | Mocked SDK only. No live call. |
| Test mobile responsiveness | Partial | Emulated viewports at five widths, checked for overflow and clipped tables. Not on real devices. The check script is not in the repository. |
| Production builds | Complete | Client `vite build` succeeds. Server has no build step. |
| Tests run in CI | Partial | Workflow written. Not run on GitHub: no remote is configured. |

## Engineering and delivery

| Requirement | Status | Evidence / gap |
|---|---|---|
| Plain JavaScript, not TypeScript, explained | Complete | `ARCHITECTURE.md` stack rationale |
| Conventional commits with required trailers | Complete | Commits from `885db7b` onward |
| Lint clean | Complete | Both projects; last run clean |
| CI workflow `.github/workflows/ci.yml` | Partial | Written with lint, syntax check, tests and build. Never run. |
| Lighthouse targets: Performance 85+, Accessibility 90+, Best Practices 90+ | Partial | Local production build only: 100 / 96 / 100 on landing and builder (Lighthouse 13.7.0, simulated mobile). Deployed site not measured. |
| Real screenshots (at least three) | Partial | Four captured from the running app, locally. Not from the deployed site. |
| Deploy frontend and backend | Not done | Needs hosting accounts. Steps in `README.md`. |
| Connect Neon production database | Not done | Needs a Neon account and connection string. |
| Verify the deployed application | Not done | Depends on deployment. |
| Production environment variables prepared | Partial | `.env.example` files document every variable. Production values are not set. |
| Demo video instructions | Complete | In `README.md`. Video not recorded. |
| Final GitHub repository check | Not done | No git remote is configured, so nothing has been pushed or checked. |

## Summary

- **Complete:** the product's calculation, results, sharing, privacy, security controls and the required documentation files.
- **Partial:** live-service checks (Gemini, Resend), deployed-site checks (Lighthouse, Open Graph, screenshots), CI run, and several
  documents where the brief asks for sources or counts that the record cannot support.
- **Not done:** deployment, the Neon database, deployed verification, the GitHub repository check, and the demo video.

The assignment is **not fully complete.** Items marked Not done are mandatory in the brief and must be finished before the work
can be called complete.
