# Pricing sources

Every price the cost engine uses is listed here, with its source page and the date it was recorded. The
machine-readable copy is `server/src/data/pricingCatalog.js`. If the two ever disagree, the catalog file is what
the engine runs on, so fix this document to match it.

**Rules the catalog follows**

- Prices are USD per 1,000,000 tokens, stored as strings so they parse exactly.
- A value a provider page did not state is `null`. Nothing is estimated or filled in from another model.
- A model with no entry here is not priced. The engine refuses to calculate with it (HTTP 422 `UNPRICED_MODEL`).
- Batch and cache discounts are used only where the provider page states them. Where stacking is not documented,
  the engine does not stack them (see the rules in `server/src/engines/segmentCost.js`).

**Recorded:** 2026-12-17 (`PRICING_CHECKED_ON`). See *Open items* below for dates that do not yet agree.

## Price table

Units: USD per 1M tokens. `—` means the page did not list that price.

| Provider | Model ID | Input | Output | Cache read | Cache write | Batch input / output | Stacks with cache? |
|---|---|---|---|---|---|---|---|
| Anthropic | `claude-fable-5-2` | 8.00 | 40.00 | 0.20 | 16.00 (1h TTL) | 4.00 / 20.00 | Yes, per page |
| Anthropic | `claude-opus-5-5` | 4.00 | 20.00 | 0.20 | 8.00 (1h TTL) | 2.00 / 10.00 | Yes, per page |
| Anthropic | `claude-sonnet-5-5` | 2.00 | 10.00 | 0.10 | 4.00 (1h TTL) | 1.00 / 5.00 | Yes, per page |
| Anthropic | `claude-haiku-5-5` | 0.10 | 0.50 | 0.01 | 0.20 (1h TTL) | 0.05 / 0.25 | Yes, per page |
| Anthropic | `claude-haiku-5-5`, input over 100k tokens | 0.50 | 2.50 | 0.05 | 1.00 (1h TTL) | 0.25 / 1.25 | Yes, per page |
| OpenAI | `gpt-6.3-astra` | 8.00 | 40.00 | 0.40 | — (billed at input price) | 4.00 / 20.00 | Not documented |
| OpenAI | `gpt-6.2-sol` | 2.00 | 10.00 | 0.10 | — (billed at input price) | 1.00 / 5.00 | Not documented |
| OpenAI | `gpt-6-luna` | 0.10 | 0.50 | 0.01 | — (billed at input price) | 0.05 / 0.25 | Not documented |
| Google | `gemini-3.1-pro-preview` | 2.00 | 12.00 | 0.20 | — (billed at input price) | 1.00 / 6.00 | Not documented |
| Google | `gemini-3.1-pro-preview`, input over 200k tokens | 4.00 | 18.00 | 0.40 | — | 2.00 / 9.00 | Not documented |
| Google | `gemini-3.5-flash` | 1.50 | 9.00 | 0.15 | — | 0.75 / 4.50 | Not documented |
| Google | `gemini-3.1-flash-lite` | 0.25 | 1.50 | 0.025 | — | 0.125 / 0.75 | Not documented |
| Mistral | `mistral-large-4-0` | 0.70 | 2.10 | 0.07 | — | — | — |
| Mistral | `mistral-small-4-0-26-03` | 0.15 | 0.60 | — | — | — | — |
| Mistral | `ministral-3-3b-25-12` | 0.10 | 0.10 | — | — | — | — |
| DeepSeek | `deepseek-v4-pro` | 1.32 | 3.96 | 0.044 | — | — | — |
| DeepSeek | `deepseek-flash` | 0.30 | 1.20 | 0.006 | — | — | — |

**Google storage:** context caching also has a storage price per 1M tokens per hour: `gemini-3.1-pro-preview` 4.50,
`gemini-3.5-flash` 1.00, `gemini-3.1-flash-lite` 1.00. The engine charges it for the cached tokens held over a month.

**Source pages**

- Anthropic: https://platform.claude.com/docs/en/about-claude/pricing
- Google Gemini: https://ai.google.dev/gemini-api/docs/pricing
- OpenAI: https://developers.openai.com/api/docs/pricing.md
- Mistral: https://docs.mistral.ai/inference/pricing
- DeepSeek: https://api-docs.deepseek.com/quick_start/pricing

## How the catalog treats specific cases

- **Anthropic cache writes** use the 1-hour TTL rate, the higher of the two rates. This overstates cache-write cost
  slightly for the 5-minute TTL and is the deliberately conservative choice.
- **OpenAI cache writes** have no separate charge, so the write price equals the input price.
- **Google cache writes** are assumed to bill at the standard input price. The page does not give a separate write
  price, so this is an assumption, labelled as such.
- **DeepSeek** prices time-of-day. The engine uses the peak rate for every hour, because it is the higher documented
  rate, so cost is not understated.
- **Mistral** API identifiers were taken from documentation URL slugs, not a model list. They are marked
  `pending_api_check` in `modelCatalog.js` and must be confirmed against the live API before launch.
- **Long-context tiers** (Anthropic Haiku above 100k input tokens, Gemini 3.1 Pro above 200k) are applied per
  request by `resolveTier`. A line that exceeds the threshold is reported with `longPromptApplied`.

## Not priced (on purpose)

These models appear in the model list but have no entry here, so they cannot be calculated.

- **Groq** (`openai/gpt-oss-120b`, `llama-3.3-70b-versatile`, `llama-3.1-8b-instant`). The Groq pricing page at
  https://console.groq.com/docs/models is not a per-model price table, and the page checked did not give one.
  No price is invented.
- **Gemini 4 Argon** and **Gemini 3.8 Flash**. Listed on the Google models page but without a price on the pricing
  page used.

## Open items

1. **Dates disagree.** `pricingCatalog.js` records 2026-12-17. `modelCatalog.js` records `CHECKED_ON` as 2026-12-16
   and notes that the Google model page copy was stored on 2026-11-02 and should be re-checked before launch. Every
   price must be re-read from its source page before launch, and the dates set from that re-read.
2. **Mistral model IDs** are not confirmed against a live API.
3. **Google cache write price** is an assumption, not a published figure.
4. **Batch stacking** is applied only where the Anthropic page documents it. Other providers' stacking is treated as
   not documented.
5. **Live re-verification** of the figures above was not run in this build. Treat this file as the record of what the
   catalog was built from, not as a live price feed.
