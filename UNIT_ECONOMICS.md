# Unit economics

**Every number in this document is an assumption.** Meterline has no customers, revenue, conversion data or acquisition costs yet.
The figures below show what would have to be true to reach $1M ARR in 18 months, so the assumptions can be tested. None of them is a
verified result, and none should be quoted as one.

## Assumptions

| Input | Value | Status |
|---|---|---|
| Annual contract value (ACV) per customer | $6,000 | Assumed |
| Gross margin | 80% | Assumed (covers hosting, database, email and the capped AI budget) |
| Saved report → lead (contact form) | 5% | Assumed |
| Lead → sales conversation | 20% | Assumed |
| Sales conversation → paying customer | 25% | Assumed |
| Blended acquisition cost per customer | $300 | Assumed (includes founder time; excludes paid ads) |
| Monthly churn | 3% | Assumed |
| Target ARR | $1,000,000 in 18 months | Goal |

## Calculations

**Customers needed.** ARR ÷ ACV = $1,000,000 ÷ $6,000 = 166.7, so 167 paying customers at month 18.

**Adds needed once churn is included.** With 3% monthly churn, customers acquired early leave. Over 18 months the accumulation
factor is (1 − 0.97¹⁸) ÷ 0.03 = 14.07. To hold 167 customers at month 18 requires 167 ÷ 14.07 = 11.9 new customers a month, about
214 in total.

**Funnel volumes for 214 new customers.** Each step is divided by its conversion rate:

- Sales conversations: 214 ÷ 0.25 = 856 calls.
- Leads: 856 ÷ 0.20 = 4,280 leads.
- Saved reports: 4,280 ÷ 0.05 = 85,600 reports (equal to 214 ÷ 0.0025), or about 4,760 a month on average.

Reports are free to create, so the cost is the traffic needed to produce them.

**Acquisition spend.** At $300 per customer, 214 customers cost about $64,200 in acquisition effort. Without churn it would be 167 × $300
= $50,100. These are effort estimates, not invoices.

**Payback.** Monthly gross profit per customer is $6,000 × 80% ÷ 12 = $400. Payback is $300 ÷ $400 = 0.75 months, which is only true if
the assumed acquisition cost is correct.

## Acquisition cost by channel

No channel has been measured. The plan (see `GTM.md`) relies on community posts, search and shared reports, which carry little cash
cost but real founder time. Paid channels are not assumed. If a paid channel is tested later, its cost per saved report must be
recorded from the platform's own reporting and divided by the funnel above.

## What would be required to reach $1M ARR in 18 months

- About 85,600 saved reports over 18 months, averaging about 4,760 a month, and rising through the period.
- A 5% report-to-lead rate. This is the least certain number and the one most worth testing first.
- About 860 sales conversations over the period, which needs one person's full attention.
- A plan for the AI budget. At the $5 daily cap, extraction spend is at most about $150 a month, which is small against the assumed
  margin. The cap is a ceiling, not a forecast: if most of the 85,600 reports used AI intake, the cap would be reached early each day
  and later visitors would use the manual form. The share of visitors who use AI intake is not known.

## Sensitivity

If the report-to-lead rate is 2% instead of 5%, the saved reports needed rise to 214,000 at the same downstream rates. If ACV is $3,000,
the customers needed double to 334. Either change makes the goal far harder, which is why the first test should be the report-to-lead rate.

## What this does not show

- Whether any customer would pay $6,000 a year. No pricing test has been run.
- Whether the savings estimates are accurate enough for a buyer to trust. They depend on list prices and assumptions that the visitor sees
  but has not confirmed against their own bills.
- Competitor pricing or market size. None has been researched for this document.
