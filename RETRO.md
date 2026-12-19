# Retro

This retrospective uses the build record: commits, tests, and the build log. Where a question asks for personal experience or a
self-assessment, the answer is a placeholder for the developer to complete after testing. Nothing here is presented as a
personal account that the record does not show.

## 1. Hardest bug and how it was debugged

The hardest bug was a set of **unit errors in the cost engine**. The first versions of the storage and batch calculations applied the
basis-point scale twice, and a stacked batch-and-cache figure was computed from the wrong base. The totals looked plausible, so the
errors were not visible from the output.

How it was found: the engine was checked against hand-computed worked examples (a downgrade with committed capacity, and a frontier
model with caching and batch). Those figures were written out in the test file before the code was corrected, so a mismatch showed up
as a failing assertion rather than a suspicious number. The fix was to make every per-token price go through one integer pipeline
(picodollars, then one floor per stage), and to define the units of each intermediate value in code comments.

Other bugs found along the way, each fixed in code or in the test with the reason recorded:

- A committed-capacity stage made the "already efficient" state impossible, because the discount applied to every line. Excluded
  from the check that asks whether any real lever applied.
- A test matched the substring `-5` inside a random UUID, so it failed only sometimes. It now checks the error fields only.
- A client test fixture rewrite dropped a helper, which caused 20 failures at once. Restored.

[Developer to complete: how the debugging felt, and anything that took longer than it should have.]

## 2. A decision that was reversed, and why

- **Prisma was replaced with `pg` and SQL migrations.** Prisma's migration engine could not be downloaded in the build environment, so
  the database layer had to be one the code could run and test in that environment. The reasoning is in `ARCHITECTURE.md`, decision 1.
- **Groq models were left unpriced.** The first plan was to price every listed model. The Groq pricing page checked did not contain a
  per-model table, so no price was entered for those models, and they are excluded from calculations.
- **The lead flow was first built to store contact details only.** Report email was planned for later. The lead now sends the report
  link when email is configured, and the stored status records what happened.

[Developer to complete: any decision the developer reversed personally, with the reason.]

## 3. How the intake prompt evolved

- **First shape:** the first review screen expected `missingInformation` and `assumptionsToConfirm`, and the server's output did not
  match that. The screen was rewritten for the server's shape.
- **Current shape (`PROMPT_VERSION` 2026-12-17.1):** the schema has `questions` (at most five) and `estimatedFields`. The model may
  choose only models in the priced catalog, and the schema rejects extra keys.
- The user's text is wrapped in delimiters, and the delimiters are stripped from the text first.
- The reservation for each call uses the prompt size, so the prompt and the budget ledger were designed together.

Where it is still weak: the prompt has not been tested against a live model, so the rate of wrong but valid output is unknown. See
`PROMPTS.md`, limitations.

## 4. How AI coding tools were used, and where they were wrong

AI coding assistance wrote most of the code and tests in this build. The record shows where its output needed correction:

- **Wrong assumptions in tests.** A test assumed a cache-write price that did not match the catalog, a schema test was broader than it
  should have been, and a test checked a field that the result does not contain. Each was corrected by checking the code's behaviour.
- **A false statement in documentation.** `PROMPTS.md` first said the prompt was generated from the source files. It was copied from them,
  so the wording was corrected.
- **Stale documentation.** `ARCHITECTURE.md` still described Phases 5 to 8 as planned after they were built. It was rewritten.
- **A shell command that waited for input** because it had no file argument. This cost a timeout and was re-run correctly.
- **Overstated checks.** A page-level overflow check reported success while tables were clipped inside their wrappers. A table-level
  check was added to catch it.

The rule followed throughout: a test or check is reported as passing only after it has run and passed, and every number in the documents
comes from a file in the repository or from a command that was run.

[Developer to complete: how much of each step the developer reviewed directly, and what was accepted without review.]

## 5. Honest self-rating

[Developer to complete. The build record supports these observations, which should be weighed in the rating:]

- The application is built and tested locally: 117 server tests and 49 client tests pass.
- It is not deployed. The production database, the hosting, the live Gemini call, and the live email have not been run.
- Lighthouse was run on a local production build, not on the deployed site.
- The brief's six dated build-log entries could not be met honestly; the log has the two real dates.
- The assignment PDF was not provided, so the audit is against the master brief only.
