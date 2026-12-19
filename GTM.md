# Go-to-market plan

This is a plan, not a record. No users, interviews or launch results exist yet. Targets are goals to measure against, not forecasts.

## Exact target user

A backend or platform engineer, or a technical founder, at a company of 5 to 100 people that already calls a hosted LLM API from
production code and receives the invoices. They own or influence the model choice, and they are asked "why is the AI bill so high?"
but have no tool that shows which change would save money.

## The moment they need this

- The monthly invoice jumped after a feature launch, or a new model was released and someone asked whether to switch.
- Finance or a founder has asked for a number, and the honest answer today is "about a guess."
- A team is about to add prompt caching or batching and wants to see the saving before spending time on it.

The product answers the question in about five minutes, with each assumption shown.

## Where they are

- **Hacker News:** a Show HN post with the calculator and one real saved report. Post when the calculator works without sign-in.
- **Reddit:** r/MachineLearning and r/LocalLLaMA, where model pricing is discussed often. Share the report and the method, not a
  sales pitch, and follow each subreddit's self-promotion rules.
- **Developer communities around LLM SDKs:** the discussion boards of LLM frameworks and their GitHub issue threads about cost. Answer
  real cost questions with a link to the relevant lever, and only where it fits.
- **LinkedIn:** short posts aimed at engineering managers about the bill, with one example estimate.
- **dev.to and personal blogs:** a worked example of one workload through all five levers, with the arithmetic shown.

## First 100 users in 30 days, no paid advertising

Target, not result:

- **Days 1–7:** build the list of 30 communities and threads above. Post one useful answer per day where a cost question is open.
- **Days 8–14:** publish the worked example and the Show HN post. Track which posts send visitors who reach the results page.
- **Days 15–21:** send a short email to anyone who saved a report and asked for the report link (opt-in only). Ask one question: what
  workload did you estimate?
- **Days 22–30:** repeat the channels that produced saved reports. Drop the rest.

Counting a "user" as a saved report with a visitor who asked for the link by email, 100 in 30 days is the target. Visits and
calculations are not counted as users.

## Distribution channel unique to Meterline

Each saved report has a public URL with a preview image that shows the estimated monthly saving. A team that shares its report in a
Slack thread, a pull request or a planning doc gives its colleagues a link that explains the savings and leads back to the calculator.
The report is the product's artefact, so distribution happens every time someone shares a result.

Limits: the link is only shared if the visitor chooses to share it, and the preview image depends on the deployed `/share` route working
for crawlers. Neither is verified yet.

## Week-one success metrics (targets)

| Metric | Target | How it is measured |
|---|---|---|
| Visitors who calculate a workload | 15% of landing visitors | Event counts on the calculate action (not yet instrumented) |
| Reports saved | 30 | Rows in `reports` |
| Report link emails sent | 10 | `leads` rows with `email_status = sent` |
| Lead form submissions | 5 | Rows in `leads` |
| Saved reports that are shared | 3 visible shares | Not measurable with current data; needs analytics consent and a share event |
| Bounce from the results page | Under 60% | Analytics (not yet set up) |

Instrumentation is not in place. These metrics cannot be read from the product as it stands, except the database counts.
