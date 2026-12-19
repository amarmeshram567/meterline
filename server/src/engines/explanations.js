import { cacheWriteShareBps } from "./segmentCost.js";
import { DAYS_PER_MONTH, COMMITTED_DISCOUNT_BPS } from "./assumptions.js";
import { PRICING_CHECKED_ON, getPricing } from "../data/pricingCatalog.js";
import { TASK_LABEL, TIER_LABEL, minimumRank, TIER_RANK } from "./qualityPolicy.js";

/** Plain-English notes that explain a line's numbers. Every figure here is taken from the calculation. */

export function lineAssumptions({ context, segments, routing, stages }) {
  const { line, currentModel, currentTier } = context;
  const byKey = Object.fromEntries(stages.map((item) => [item.key, item]));
  const notes = [
    `${formatNumber(line.avgInputTokens)} input and ${formatNumber(line.avgOutputTokens)} output tokens per request, ${formatNumber(line.monthlyRequests)} requests per month (a ${DAYS_PER_MONTH}-day month).`,
  ];
  const provider = currentModel.provider;
  if (currentTier.longPrompt) {
    notes.push("Average input is above the long-prompt threshold, so the higher long-prompt rates apply to the current model.");
  }
  if (byKey.downgrade.applied || byKey.routing.applied) {
    notes.push("Model tier placements are judgments based on each provider's model lineup, not benchmark results. Test the recommended model on your own workload before you switch.");
  }
  if (byKey.routing.applied && routing) {
    const shareText = percentText(routing.shareBps);
    notes.push(`Routing assumes ${shareText} of ${TASK_LABEL[line.taskType]} requests are simple enough for ${labelFor(context, routing.modelId)}. This is a judgment, not a measured share.`);
  }
  if (byKey.caching.applied) {
    const cachedSegment = segments.find((segment) => segment.useCache);
    const writeShare = cachedSegment
      ? cacheWriteShareBps(cachedSegment.requests, cachedSegment.tier.cache.writeTtlSeconds)
      : 0n;
    notes.push(`Cache writes are estimated at one per cache lifetime, so about ${percentText(writeShare)} of requests write the cache. Repeated prefix: ${percentText(context.prefixBps)} of input tokens.`);
    if (provider === "anthropic") {
      notes.push("Anthropic cache writes are priced at the 1-hour rate, the higher of its two write rates, so the estimate is conservative.");
    }
    if (provider === "google") {
      notes.push("Google context-cache storage is included for one cached prefix for the month. Cache writes are assumed to bill at the standard input price.");
    }
  }
  if (byKey.batch.applied) {
    const stacks = segments.some((segment) => getPricing(segment.tier.modelId)?.standard.batch?.stacksWithCache && segment.useCache);
    notes.push(stacks
      ? `Batch applies to ${percentText(context.batchBps)} of requests that can wait; the provider documents that batch and cache discounts combine.`
      : `Batch applies to ${percentText(context.batchBps)} of requests that can wait. Batch and caching are not documented to combine for this provider, so each eligible request uses whichever is cheaper.`);
  }
  if (provider === "deepseek") {
    notes.push("DeepSeek prices vary by hour. The estimate uses its peak-hour rates for every hour, which are the higher documented rates.");
  }
  if (byKey["committed_capacity"].applied) {
    notes.push(`Committed capacity: a flat ${percentText(COMMITTED_DISCOUNT_BPS)} discount on list-price usage. This is the assignment's assumption, not a verified provider price.`);
  }
  notes.push(`Prices: ${PROVIDER_NAMES[provider]} list prices checked ${PRICING_CHECKED_ON}; see PRICING_SOURCES.md.`);
  return notes;
}

/** One sentence explaining the primary recommendation for a line. */
export function recommendationReason({ action, toModelId, context, stages, routing }) {
  const { currentModel, line } = context;
  const byKey = Object.fromEntries(stages.map((item) => [item.key, item]));
  const task = TASK_LABEL[line.taskType];
  if (action === "downgrade") {
    const minimum = TIER_LABEL[tierForRank(minimumRank(line.taskType, line.qualityRequirement))];
    return `Move from ${currentModel.label} to ${labelFor(context, toModelId)}: it is the cheapest priced model that meets a ${minimum} bar for ${task}, and it lowers this line's list cost by $${formatUsd(byKey.downgrade.savingsMicro)} a month.`;
  }
  if (action === "route") {
    return `Keep ${currentModel.label} for complex requests and send ${percentText(routing.shareBps)} of ${task} requests to ${labelFor(context, toModelId)}, a cheaper model, saving $${formatUsd(byKey.routing.savingsMicro)} a month.`;
  }
  if (line.qualityRequirement === "must_stay_frontier") {
    return `Keep ${currentModel.label}: the quality requirement is “must stay frontier”, so no smaller model is considered for this line.`;
  }
  if (TIER_RANK[currentModel.tier] === 1) {
    return `Keep ${currentModel.label}: it is already a small-tier model, and no cheaper priced model meets the ${task} quality bar.`;
  }
  return `Keep ${currentModel.label}: no cheaper priced model meets the quality bar for ${task}.`;
}

const PROVIDER_NAMES = Object.freeze({
  anthropic: "Anthropic",
  openai: "OpenAI",
  google: "Google",
  mistral: "Mistral",
  deepseek: "DeepSeek",
  groq: "Groq",
});

function labelFor(context, modelId) {
  return context.models.find((model) => model.id === modelId)?.label ?? modelId;
}

function tierForRank(rank) {
  return Object.keys(TIER_RANK).find((tier) => TIER_RANK[tier] === rank) ?? "small";
}

function percentText(bps) {
  const whole = bps / 100n;
  const fraction = bps % 100n;
  return fraction === 0n ? `${whole}%` : `${whole}.${fraction.toString().padStart(2, "0").replace(/0$/, "")}%`;
}

function formatNumber(value) {
  return Number(value).toLocaleString("en-US");
}

/** Formats micro-USD as dollars with cents, for sentences only (values in calculations stay exact). */
function formatUsd(micro) {
  const cents = micro / 10_000n;
  return `${cents / 100n}.${(cents % 100n).toString().padStart(2, "0")}`;
}

