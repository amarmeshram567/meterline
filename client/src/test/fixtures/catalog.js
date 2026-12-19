/** Deterministic catalog used by page tests. Mirrors the server response shape. */
export const catalogFixture = Object.freeze({
  checkedOn: "2026-12-16",
  providers: [
    { id: "openai", label: "OpenAI" },
    { id: "anthropic", label: "Anthropic" },
  ],
  models: [
    { id: "gpt-6-luna", provider: "openai", label: "GPT-6 Luna", tier: "small", verification: "documented", sourceUrl: "https://example.test/openai", priced: true },
    { id: "gpt-6.2-sol", provider: "openai", label: "GPT-6.2 Sol", tier: "mid", verification: "documented", sourceUrl: "https://example.test/openai", priced: true },
    { id: "gpt-preview", provider: "openai", label: "GPT Preview", tier: "flagship", verification: "documented", sourceUrl: "https://example.test/openai", priced: false },
    { id: "claude-haiku-5-5", provider: "anthropic", label: "Claude Haiku 5.5", tier: "small", verification: "documented", sourceUrl: "https://example.test/anthropic", priced: true },
  ],
  taskTypes: [
    { id: "chat", label: "Chat" },
    { id: "summarization", label: "Summarization" },
  ],
  qualityRequirements: [
    { id: "must_stay_frontier", label: "Must stay frontier" },
    { id: "good_enough", label: "Good enough is fine" },
  ],
});

/** A calculation result shaped like POST /api/calculate (the shared result view). */
export const resultViewFixture = Object.freeze({
  pricingVersion: "2026-12-17",
  pricingCheckedOn: "2026-12-17",
  totals: {
    currentMonthlyUsd: 440,
    optimizedMonthlyUsd: 24,
    monthlySavingsUsd: 416,
    annualSavingsUsd: 4992,
    savingsPct: 94.54,
  },
  leverBreakdown: [
    { lever: "downgrade", savingsMonthlyUsd: 410 },
    { lever: "routing", savingsMonthlyUsd: 0 },
    { lever: "caching", savingsMonthlyUsd: 0 },
    { lever: "batch", savingsMonthlyUsd: 0 },
    { lever: "committed_capacity", savingsMonthlyUsd: 6 },
  ],
  thresholdFlags: { showMeterlineCta: false, showPriceAlertSignup: false, alreadyEfficient: false },
  assumptions: ["Costs are calculated by a deterministic engine. No AI is used for prices, costs or savings."],
  lines: [
    {
      modelId: "gpt-6.2-sol",
      modelLabel: "GPT-6.2 Sol",
      currentMonthlyUsd: 440,
      optimizedMonthlyUsd: 24,
      savingsByLever: { downgrade: 410, routing: 0, caching: 0, batch: 0, committed_capacity: 6 },
      stages: [
        { key: "baseline", label: "Current spend", monthlyUsd: 440, savingsMonthlyUsd: 0, applied: true, detail: null },
        { key: "downgrade", label: "Model downgrade", monthlyUsd: 30, savingsMonthlyUsd: 410, applied: true, detail: "Mistral Small 4" },
        { key: "routing", label: "Routing simple requests", monthlyUsd: 30, savingsMonthlyUsd: 0, applied: false, detail: "Routing does not apply after a downgrade." },
        { key: "committed_capacity", label: "Committed capacity (assumed 20%)", monthlyUsd: 24, savingsMonthlyUsd: 6, applied: true, detail: "Assignment assumption, not a provider price." },
      ],
      recommendation: {
        action: "downgrade",
        toModelId: "mistral-small-4-0-26-03",
        toModelLabel: "Mistral Small 4",
        reason: "Moving to Mistral Small 4 would save about $410 a month while still meeting a good-enough quality bar.",
        levers: ["downgrade"],
      },
      alternatives: [
        { label: "Mistral Small 4", provider: "mistral", tier: "mid", monthlyUsd: 30, differenceFromCurrentUsd: -410, tradeoff: "Cheaper, same quality bar. Tier placement is a judgment." },
      ],
      assumptions: ["Token counts are your averages."],
      longPromptApplied: false,
    },
  ],
});

export function jsonResponse(body, { status = 200, headers = {} } = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", ...headers },
  });
}
