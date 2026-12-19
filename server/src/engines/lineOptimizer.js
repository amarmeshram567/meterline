import { BPS, microToUsd, picoToMicro } from "./money.js";
import { COMMITTED_DISCOUNT_BPS, ROUTING_SIMPLE_SHARE_BPS } from "./assumptions.js";
import { resolveTier, priceSegment } from "./segmentCost.js";
import { allowsDowngrade, minimumRank, TIER_RANK, TASK_LABEL } from "./qualityPolicy.js";
import { lineAssumptions, recommendationReason } from "./explanations.js";

/**
 * Optimizes one workload line through the five levers, in this fixed order:
 *   0. baseline           current model, list price
 *   1. downgrade          whole line moves to the cheapest model that meets the quality bar
 *   2. routing            a share of simple requests moves to a smaller model (only if not downgraded)
 *   3. caching            repeated input prefix priced at cache rates, where cheaper
 *   4. batch              batch-eligible requests priced at batch rates, where cheaper
 *   5. committed capacity 20% assumed discount on remaining list-price usage
 *
 * Each stage is measured against the stage before it, so savings by lever add up exactly to
 * baseline minus final. A lever that does not reduce cost is not applied.
 *
 * @param {object} line   validated workload line (numbers, not strings)
 * @param {Array}  models catalog entries with an `id`, `provider`, `tier` and `label`
 */
export function optimizeLine(line, models) {
  const context = buildContext(line, models);
  const stages = [];

  // Stage 0: baseline.
  let segments = [{ tier: context.currentTier, requests: context.requests, useCache: false }];
  let state = evaluate(segments, { useBatch: false, context });
  stages.push(stage("baseline", "Current spend", state, segments, { applied: true }));

  // Stage 1: downgrade.
  const downgrade = findDowngrade(context);
  if (downgrade) {
    const candidate = [{ tier: downgrade.tier, requests: context.requests, useCache: false }];
    const next = evaluate(candidate, { useBatch: false, context });
    if (next.micro < state.micro) {
      segments = candidate;
      state = next;
      stages.push(stage("downgrade", "Model downgrade", state, segments, { applied: true, detail: downgrade.modelId }));
    } else {
      stages.push(stage("downgrade", "Model downgrade", state, segments, { applied: false, detail: "No cheaper model passed the cost check." }));
    }
  } else {
    stages.push(stage("downgrade", "Model downgrade", state, segments, { applied: false, detail: reasonNoDowngrade(line) }));
  }

  // Stage 2: routing (only when the line was not downgraded and the quality bar allows it).
  const routing = downgrade ? null : findRouting(context);
  if (routing) {
    const routedRequests = (context.requests * routing.shareBps) / BPS;
    const candidate = [
      { tier: context.currentTier, requests: context.requests - routedRequests, useCache: false },
      { tier: routing.tier, requests: routedRequests, useCache: false },
    ];
    const next = evaluate(candidate, { useBatch: false, context });
    if (next.micro < state.micro) {
      segments = candidate;
      state = next;
      stages.push(stage("routing", "Routing simple requests", state, segments, { applied: true, detail: routing.modelId, shareBps: routing.shareBps }));
    } else {
      stages.push(stage("routing", "Routing simple requests", state, segments, { applied: false, detail: "Routing did not lower cost." }));
    }
  } else {
    stages.push(stage("routing", "Routing simple requests", state, segments, { applied: false, detail: reasonNoRouting(line, downgrade) }));
  }

  // Stage 3: caching, chosen per segment and only where it is cheaper than no caching.
  const cachedSegments = segments.map((segment) => {
    const withCache = priceSegment(segmentArgs(segment, context, { useCache: true, useBatch: false }));
    const withoutCache = priceSegment(segmentArgs(segment, context, { useCache: false, useBatch: false }));
    const useCache = segment.tier.cache !== null && withCache.totalPico < withoutCache.totalPico;
    return { ...segment, useCache };
  });
  const cacheState = evaluate(cachedSegments, { useBatch: false, context });
  const cachingApplies = cacheState.micro < state.micro;
  if (cachingApplies) {
    segments = cachedSegments;
    state = cacheState;
  }
  stages.push(stage("caching", "Prompt caching", state, segments, {
    applied: cachingApplies,
    detail: cachingApplies ? null : reasonNoCaching(context),
    prefixBps: context.prefixBps,
  }));

  // Stage 4: batch, for the batch-eligible share only. Priced at whichever option is cheaper per segment.
  const batchState = evaluate(segments, { useBatch: true, context });
  const batchApplies = batchState.micro < state.micro;
  if (batchApplies) {
    state = batchState;
  }
  stages.push(stage("batch", "Batch pricing", state, segments, {
    applied: batchApplies,
    detail: batchApplies ? null : reasonNoBatch(context),
    batchBps: context.batchBps,
  }));

  // Stage 5: committed capacity, applied to list-price usage only.
  const discountPico = (state.listPico * COMMITTED_DISCOUNT_BPS) / BPS;
  const committedMicro = picoToMicro(state.totalPico - discountPico);
  const committedApplies = committedMicro < state.micro;
  stages.push({
    key: "committed_capacity",
    label: "Committed capacity (assumed 20%)",
    micro: committedApplies ? committedMicro : state.micro,
    applied: committedApplies,
    modelIds: uniqueModelIds(segments),
    detail: committedApplies ? "Assignment assumption, not a provider price." : "No list-price usage remained to discount.",
  });

  const finalMicro = committedApplies ? committedMicro : state.micro;
  const withSavings = withSavingsByStage(stages);
  const recommendation = buildRecommendation({ context, downgrade, routing, stages: withSavings });
  const alternatives = findAlternatives(context);
  const assumptions = lineAssumptions({ context, segments, routing, stages: withSavings });

  return {
    stages: withSavings.map(publicStage),
    currentMicro: stages[0].micro,
    optimizedMicro: finalMicro,
    savingsByLeverMicro: leverMap(withSavings),
    recommendation,
    alternatives,
    assumptions,
    longPromptApplied: context.currentTier.longPrompt,
  };
}

function buildContext(line, models) {
  const requests = BigInt(line.monthlyRequests);
  const inputTokens = BigInt(line.avgInputTokens);
  const outputTokens = BigInt(line.avgOutputTokens);
  const currentModel = models.find((model) => model.id === line.modelId);
  if (!currentModel) {
    throw new Error(`Model ${line.modelId} is not in the priced catalog.`);
  }
  const currentTier = resolveTier(currentModel.id, Number(inputTokens));
  return {
    line,
    models,
    currentModel,
    currentTier,
    requests,
    inputTokens,
    outputTokens,
    prefixBps: pctToBps(line.repeatedPrefixPct),
    batchBps: pctToBps(line.batchEligiblePct),
    minRank: minimumRank(line.taskType, line.qualityRequirement),
  };
}

/** Converts a percentage with at most two decimals into integer bps, exactly (no float rounding error). */
export function pctToBps(percent) {
  return BigInt(Math.round(Number(percent) * 100));
}

function segmentArgs(segment, context, { useCache, useBatch }) {
  const requests = segment.requests;
  return {
    tier: segment.tier,
    requests,
    inputTokens: context.inputTokens,
    outputTokens: context.outputTokens,
    prefixBps: context.prefixBps,
    batchBps: context.batchBps,
    useCache,
    useBatch,
  };
}

/** Prices every segment and sums them. Returns pico and micro totals plus the list-price portion. */
function evaluate(segments, { useBatch, context }) {
  let totalPico = 0n;
  let listPico = 0n;
  const perSegment = segments.map((segment) => {
    const priced = priceSegment(segmentArgs(segment, context, { useCache: segment.useCache === true, useBatch }));
    totalPico += priced.totalPico;
    listPico += priced.listPico;
    return { ...priced, modelId: segment.tier.modelId, requests: segment.requests, useCache: segment.useCache === true };
  });
  return { totalPico, listPico, micro: picoToMicro(totalPico), perSegment };
}

/** Cheapest priced model that meets the quality bar and costs less per monthly bill than the current model. */
function findDowngrade(context) {
  if (!allowsDowngrade(context.line.qualityRequirement)) {
    return null;
  }
  const current = priceSegment(segmentArgs({ tier: context.currentTier, requests: context.requests, useCache: false }, context, { useCache: false, useBatch: false }));
  let best = null;
  for (const model of context.models) {
    if (model.id === context.currentModel.id || TIER_RANK[model.tier] < context.minRank) {
      continue;
    }
    const tier = resolveTier(model.id, Number(context.inputTokens));
    if (!tier) {
      continue;
    }
    const cost = priceSegment(segmentArgs({ tier, requests: context.requests, useCache: false }, context, { useCache: false, useBatch: false }));
    if (cost.totalPico < current.totalPico && (best === null || cost.totalPico < best.cost || (cost.totalPico === best.cost && model.id < best.modelId))) {
      best = { modelId: model.id, tier, cost: cost.totalPico };
    }
  }
  return best;
}

/** Cheapest model for simple requests that is cheaper per request than the current model. */
function findRouting(context) {
  if (!allowsDowngrade(context.line.qualityRequirement)) {
    return null;
  }
  const shareBps = ROUTING_SIMPLE_SHARE_BPS[context.line.taskType];
  if (!shareBps || shareBps === 0n) {
    return null;
  }
  const perRequest = (tier) => context.inputTokens * tier.input + context.outputTokens * tier.output;
  const currentPerRequest = perRequest(context.currentTier);
  const minRoutingRank = minimumRank(context.line.taskType, "cheapest_that_works");
  let best = null;
  for (const model of context.models) {
    if (model.id === context.currentModel.id || TIER_RANK[model.tier] < minRoutingRank) {
      continue;
    }
    const tier = resolveTier(model.id, Number(context.inputTokens));
    if (!tier) {
      continue;
    }
    const cost = perRequest(tier);
    if (cost < currentPerRequest && (best === null || cost < best.cost || (cost === best.cost && model.id < best.modelId))) {
      best = { modelId: model.id, tier, cost };
    }
  }
  return best ? { ...best, shareBps } : null;
}

/** Top three other priced models that meet the quality bar, cheapest first, at list price with no levers. */
function findAlternatives(context) {
  const current = priceSegment(segmentArgs({ tier: context.currentTier, requests: context.requests, useCache: false }, context, { useCache: false, useBatch: false }));
  const options = [];
  for (const model of context.models) {
    if (model.id === context.currentModel.id || TIER_RANK[model.tier] < context.minRank) {
      continue;
    }
    const tier = resolveTier(model.id, Number(context.inputTokens));
    if (!tier) {
      continue;
    }
    const cost = priceSegment(segmentArgs({ tier, requests: context.requests, useCache: false }, context, { useCache: false, useBatch: false }));
    options.push({ model, tier, cost });
  }
  options.sort((a, b) => {
    if (a.cost.totalPico !== b.cost.totalPico) {
      return a.cost.totalPico < b.cost.totalPico ? -1 : 1;
    }
    return a.model.id < b.model.id ? -1 : a.model.id > b.model.id ? 1 : 0;
  });
  return options.slice(0, 3).map(({ model, cost }) => {
    const deltaPico = cost.totalPico - current.totalPico;
    const sameTier = TIER_RANK[model.tier] === TIER_RANK[context.currentModel.tier];
    return {
      modelId: model.id,
      label: model.label,
      provider: model.provider,
      tier: model.tier,
      monthlyUsd: microToUsd(picoToMicro(cost.totalPico)),
      differenceFromCurrentUsd: microToUsd(picoToMicro(deltaPico)),
      tradeoff: describeTradeoff({ model, sameTier, deltaPico, currentModel: context.currentModel, taskType: context.line.taskType }),
    };
  });
}

function describeTradeoff({ model, sameTier, deltaPico, currentModel, taskType }) {
  const direction = deltaPico < 0n ? "cheaper" : deltaPico > 0n ? "more expensive" : "the same cost";
  const tierText = sameTier ? `same tier as ${currentModel.label}` : `${model.tier} tier, compared with the ${currentModel.tier} tier of ${currentModel.label}`;
  return `${capitalise(direction)} at list price; ${tierText}. Meets the ${TASK_LABEL[taskType]} quality bar you set.`;
}

function reasonNoDowngrade(line) {
  if (!allowsDowngrade(line.qualityRequirement)) {
    return "Quality requirement is “must stay frontier”, so the model is not changed.";
  }
  return "No cheaper priced model meets this quality requirement.";
}

function reasonNoRouting(line, downgrade) {
  if (downgrade) {
    return "Not needed: the whole line was downgraded.";
  }
  if (!allowsDowngrade(line.qualityRequirement)) {
    return "Not applied to frontier lines.";
  }
  if (!ROUTING_SIMPLE_SHARE_BPS[line.taskType]) {
    return `Not applied: ${TASK_LABEL[line.taskType]} is treated as a complex task for routing.`;
  }
  return "No cheaper smaller model is available for simple requests.";
}

function reasonNoCaching(context) {
  if (context.prefixBps === 0n) {
    return "No repeated input prefix was entered.";
  }
  if (!context.currentTier.cache) {
    return "This model has no published cache pricing.";
  }
  return "Caching was not cheaper for this volume.";
}

function reasonNoBatch(context) {
  if (context.batchBps === 0n) {
    return "No requests were marked as able to wait up to 24 hours.";
  }
  if (!context.currentTier.batch) {
    return "This model has no published batch pricing.";
  }
  return "Batch was not cheaper for this line.";
}

function stage(key, label, state, segments, options) {
  return {
    key,
    label,
    micro: state.micro,
    applied: options.applied,
    modelIds: uniqueModelIds(segments),
    detail: options.detail ?? null,
    prefixBps: options.prefixBps,
    batchBps: options.batchBps,
    shareBps: options.shareBps,
  };
}

function uniqueModelIds(segments) {
  return [...new Set(segments.map((segment) => segment.tier.modelId))];
}

/** Each stage's saving is the drop from the stage before it, so the savings add up exactly. */
function withSavingsByStage(stages) {
  return stages.map((item, index) => ({
    ...item,
    savingsMicro: index === 0 ? 0n : stages[index - 1].micro - item.micro,
  }));
}

function publicStage(item) {
  return {
    key: item.key,
    label: item.label,
    monthlyUsd: microToUsd(item.micro),
    savingsMonthlyUsd: microToUsd(item.savingsMicro),
    applied: item.applied,
    modelIds: item.modelIds,
    detail: item.detail,
  };
}

/** Savings per lever in micro-USD (BigInt). Summed exactly across lines by the cost engine. */
function leverMap(stages) {
  const byKey = Object.fromEntries(stages.map((item) => [item.key, item]));
  return {
    downgrade: byKey.downgrade.savingsMicro,
    routing: byKey.routing.savingsMicro,
    caching: byKey.caching.savingsMicro,
    batch: byKey.batch.savingsMicro,
    committed_capacity: byKey.committed_capacity.savingsMicro,
  };
}

function buildRecommendation({ context, downgrade, routing, stages }) {
  const byKey = Object.fromEntries(stages.map((item) => [item.key, item]));
  let action = "keep";
  let toModelId = null;
  if (downgrade && byKey.downgrade.applied) {
    action = "downgrade";
    toModelId = downgrade.modelId;
  } else if (routing && byKey.routing.applied) {
    action = "route";
    toModelId = routing.modelId;
  }
  const reason = recommendationReason({ action, toModelId, context, stages, routing });
  return {
    action,
    toModelId,
    reason,
    levers: [
      lever("downgrade", byKey.downgrade),
      lever("routing", byKey.routing),
      lever("caching", byKey.caching),
      lever("batch", byKey.batch),
      lever("committed_capacity", byKey.committed_capacity),
    ],
  };
}

function lever(name, item) {
  return {
    lever: name,
    applied: item.applied,
    savingsMonthlyUsd: microToUsd(item.savingsMicro),
    reason: item.detail,
  };
}

function capitalise(text) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

