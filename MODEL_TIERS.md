# Model tiers

Each model in the workload builder has a tier: `small`, `mid` or `flagship`. The tier decides which alternatives the
engine may suggest and what each suggestion's trade-off text says.

**Read this first:** a tier is a judgment about where a model sits in its provider's own lineup. It is not a
benchmark result. No quality score, evaluation, or test run was used to set a tier, and no tier should be presented
as one. The results page repeats this caveat next to every alternatives table.

The tier labels are in `server/src/data/modelCatalog.js`. The rules for which tier may replace which, for each task
and quality requirement, are in `server/src/engines/qualityPolicy.js`.

## Basis for each placement

Each model's tier comes from the label the provider gives it on its own models page. The provider's naming is the
only source. Models are placed relative to the others from the same provider, not compared across providers.

| Provider | Model | Tier | Basis | Verification |
|---|---|---|---|---|
| OpenAI | GPT-6.3 Astra | flagship | Largest model in the provider's listed lineup (judgment) | Documented |
| OpenAI | GPT-6.2 Sol | mid | Middle of the three listed (judgment) | Documented |
| OpenAI | GPT-6 Luna | small | Smallest of the three listed (judgment) | Documented |
| Anthropic | Claude Fable 5.2 | flagship | Highest published tier in the Claude lineup (judgment) | Documented |
| Anthropic | Claude Opus 5.5 | flagship | Upper published tier (judgment) | Documented |
| Anthropic | Claude Sonnet 5.5 | mid | Middle tier (judgment) | Documented |
| Anthropic | Claude Haiku 5.5 | small | Smallest tier (judgment) | Documented |
| Google | Gemini 3.1 Pro (preview) | flagship | Pro-class model (judgment) | Documented |
| Google | Gemini 3.5 Flash | mid | Flash-class model (judgment) | Documented |
| Google | Gemini 3.1 Flash-Lite | small | Lite-class model (judgment) | Documented |
| Mistral | Mistral Large 4 | flagship | Large-class model (judgment) | Pending API check |
| Mistral | Mistral Small 4 | mid | Small-class model within the Mistral 4 generation (judgment) | Pending API check |
| Mistral | Ministral 3 3B | small | 3B-parameter model (judgment) | Pending API check |
| DeepSeek | DeepSeek V4 Pro | flagship | Pro-class model (judgment) | Documented |
| DeepSeek | DeepSeek Flash | small | Flash-class model (judgment) | Documented |

**Not priced, so no placement is used in calculations:** Gemini 4 Argon and Gemini 3.8 Flash (tiers listed in the
catalog but excluded from pricing); Groq's three hosted open-weight models (GPT-OSS 120B, Llama 3.3 70B, Llama 3.1 8B).

Models that have no price are shown in the workload builder but disabled, with the note "no verified price yet".

## Per-task rules (minimum tier)

The engine uses this matrix, in `server/src/engines/qualityPolicy.js`, to decide whether a cheaper model may replace the
current one. Ranks: 1 = small, 2 = mid-tier, 3 = flagship. "Must stay frontier" always needs rank 3 and never downgrades.

| Task type | Good enough is fine | Cheapest that works |
|---|---|---|
| Chat | mid-tier | small |
| Classification and extraction | small | small |
| Summarization | mid-tier | small |
| Code generation | mid-tier | mid-tier |
| RAG and Q&A | mid-tier | mid-tier |
| Agentic, multi-step | flagship | mid-tier |

**Status of these rules: subjective judgment.** No benchmark, leaderboard or provider evaluation was used to set them. The brief asks
for each placement to have a public benchmark or provider documentation source. The provider pages used here describe model names
and tiers, not task quality, so they cannot support these rules. They are presented as Meterline's starting assumptions and must be
tested against each user's own workload before anyone relies on them.

## Sources for each placement

Each row links to the provider page the model was listed on, as stored in `server/src/data/modelCatalog.js`. The page establishes
that the model exists and what the provider calls it. The tier itself is a judgment.

| Provider | Models page used |
|---|---|
| OpenAI | https://developers.openai.com/api/docs/models |
| Anthropic | https://platform.claude.com/docs/en/about-claude/models/overview |
| Google Gemini | https://ai.google.dev/gemini-api/docs/models |
| Mistral | https://docs.mistral.ai/models/overview (identifiers not confirmed against the API) |
| DeepSeek | https://api-docs.deepseek.com/quick_start/pricing (the page checked listed no mid-tier model) |

## Gaps against the brief

- No public benchmark or leaderboard result is cited for any placement or per-task rule.
- Tiers are not defined per model *and* per task in the catalog; the per-task matrix above is the only task-level definition.
- The Groq models and two Gemini models are not priced and do not take part in any recommendation.

## What a tier does and does not claim

- A `flagship` model is not assumed to be better for any particular task. The engine only uses tiers to decide
  whether a cheaper model is allowed to replace a more expensive one under the quality requirement the user chose.
- "Must stay frontier" blocks any downgrade. "Good enough is fine" and "cheapest that works" allow downgrades within
  the rules in `qualityPolicy.js`.
- A downgrade or routing suggestion is always labelled as a judgment and asks the user to test on their own workload.
  See the caveat added in `server/src/engines/explanations.js`.

## Changing a tier

Change the label in `modelCatalog.js` and the basis in this table in the same commit. Do not change a tier to make a
result look better, and do not add a benchmark claim unless a source for it is recorded here with its URL and date.
