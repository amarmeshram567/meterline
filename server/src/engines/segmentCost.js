import { BPS, parseMicroPerMillion } from "./money.js";
import { HOURS_PER_MONTH, SECONDS_PER_MONTH } from "./assumptions.js";
import { getPricing } from "../data/pricingCatalog.js";

/**
 * Prices one group of requests that share a model and token profile.
 *
 * A segment is a share of a workload's monthly requests on one model. Its cost depends on:
 *   - the model's tier (standard or long-prompt), chosen from average input tokens,
 *   - the repeated-prefix share p (bps of input tokens that may be cached),
 *   - the batch-eligible share b (bps of requests that may use batch pricing),
 *   - whether caching and batch are applied, which the caller decides stage by stage.
 *
 * Units. Costs are returned in pico-USD (see money.js). Request counts passed to the price
 * functions are "request units": true requests multiplied by BPS. Each bps fraction (requests,
 * prefix share, write share) adds one BPS divisor, so every division is exact or floored once.
 */

/** Converts a catalog pricing entry into BigInt micro-USD-per-million values for one token profile. */
export function resolveTier(modelId, avgInputTokens) {
  const entry = getPricing(modelId);
  if (!entry) {
    return null;
  }
  const useLongPrompt = Boolean(entry.longPrompt) && avgInputTokens > entry.longPrompt.thresholdTokens;
  const tier = useLongPrompt ? entry.longPrompt.pricing : entry.standard;
  const input = parseMicroPerMillion(tier.input);
  const output = parseMicroPerMillion(tier.output);
  const cache = tier.cache
    ? {
        read: parseMicroPerMillion(tier.cache.read),
        // A null write price means writes are billed at the standard input price.
        write: tier.cache.write === null ? input : parseMicroPerMillion(tier.cache.write),
        writeTtlSeconds: tier.cache.writeTtlSeconds,
        storage: tier.cache.storagePerMTokenHour === null ? null : parseMicroPerMillion(tier.cache.storagePerMTokenHour),
      }
    : null;
  const batch = tier.batch
    ? {
        input: parseMicroPerMillion(tier.batch.input),
        output: parseMicroPerMillion(tier.batch.output),
        stacksWithCache: tier.batch.stacksWithCache,
      }
    : null;
  return {
    modelId,
    provider: entry.provider,
    sourceUrl: entry.sourceUrl,
    longPrompt: useLongPrompt,
    input,
    output,
    cache,
    batch,
  };
}

/**
 * Share of requests that write the cache, in bps.
 * A cache lifetime lasts `writeTtlSeconds`, so on average one write happens every
 * (requests per second * TTL) requests. This is a steady-traffic approximation, capped at one write per request.
 */
export function cacheWriteShareBps(requests, writeTtlSeconds) {
  if (!writeTtlSeconds || requests <= 0n) {
    return BPS;
  }
  const share = (BPS * BigInt(SECONDS_PER_MONTH)) / (requests * BigInt(writeTtlSeconds));
  return share > BPS ? BPS : share;
}

/**
 * Prices one segment under the given caching and batch choices.
 *
 * @returns {{ totalPico: bigint, listPico: bigint, cachePico: bigint, batchPico: bigint,
 *            eligibleChoice: string, writeShareBps: bigint, longPrompt: boolean }}
 */
export function priceSegment({ tier, requests, inputTokens: I, outputTokens: O, prefixBps: p, batchBps: b, useCache, useBatch }) {
  if (requests === 0n) {
    return emptySegment(tier.longPrompt);
  }
  const cacheOn = useCache && tier.cache !== null;
  const writeBps = cacheOn ? cacheWriteShareBps(requests, tier.cache.writeTtlSeconds) : 0n;
  // Cost of one prefix token, scaled by BPS: write share at write price, the rest at read price.
  const prefixScaled = cacheOn ? writeBps * tier.cache.write + (BPS - writeBps) * tier.cache.read : 0n;

  const nonBatch = priceRequestGroup({
    tier, I, O, p, cacheOn, prefixScaled,
    requestUnits: requests * (BPS - b),
  });
  const eligible = priceRequestGroup({
    tier, I, O, p, cacheOn, prefixScaled,
    requestUnits: requests * b,
  });

  // Google charges storage for the cached prefix once per month, for one cache object.
  const storagePico = cacheOn && tier.cache.storage !== null
    ? (I * p * tier.cache.storage * BigInt(HOURS_PER_MONTH)) / BPS
    : 0n;

  const options = [{ kind: "standard", pico: eligible.total, listPico: eligible.list, cachePico: eligible.cache }];
  if (useBatch && tier.batch && b > 0n) {
    const batchRequests = requests * b; // request units
    const batchOnly = (batchRequests * (I * tier.batch.input + O * tier.batch.output)) / BPS;
    options.push({ kind: "batch", pico: batchOnly, listPico: 0n, cachePico: 0n });
    if (cacheOn && tier.batch.stacksWithCache) {
      // Documented stacking: the batch multiplier applies to cache-priced input as well.
      const stackedInput = (eligible.inputTotal * tier.batch.input) / tier.input;
      const stackedOutput = (batchRequests * O * tier.batch.output) / BPS;
      options.push({ kind: "cache_and_batch", pico: stackedInput + stackedOutput, listPico: 0n, cachePico: 0n });
    }
  }
  // Ties keep the earlier option, so the choice is deterministic: standard, then batch, then cache_and_batch.
  const chosen = options.reduce((best, option) => (option.pico < best.pico ? option : best));

  return {
    totalPico: nonBatch.total + storagePico + chosen.pico,
    listPico: nonBatch.list + chosen.listPico,
    cachePico: nonBatch.cache + chosen.cachePico + storagePico,
    batchPico: chosen.kind === "batch" || chosen.kind === "cache_and_batch" ? chosen.pico : 0n,
    eligibleChoice: chosen.kind,
    writeShareBps: writeBps,
    longPrompt: tier.longPrompt,
  };
}

/**
 * Prices a group of requests. `requestUnits` is true requests * BPS (a bps share is already applied).
 *
 * Standard input list cost (cache on):  units * I * (BPS - p) * in / BPS^2   (BPS for units, BPS for p)
 * Cache-priced prefix cost:             units * I * p * prefixScaled / BPS^3  (units, p, and prefix scale)
 * Output cost:                          units * O * out / BPS
 */
function priceRequestGroup({ tier, I, O, p, cacheOn, prefixScaled, requestUnits }) {
  if (requestUnits === 0n) {
    return { total: 0n, inputTotal: 0n, list: 0n, cache: 0n };
  }
  let inputList;
  let inputCache = 0n;
  if (cacheOn) {
    inputList = (requestUnits * I * (BPS - p) * tier.input) / (BPS * BPS);
    inputCache = (requestUnits * I * p * prefixScaled) / (BPS * BPS * BPS);
  } else {
    inputList = (requestUnits * I * tier.input) / BPS;
  }
  const outputList = (requestUnits * O * tier.output) / BPS;
  const inputTotal = inputList + inputCache;
  return {
    total: inputTotal + outputList,
    inputTotal,
    list: inputList + outputList,
    cache: inputCache,
  };
}

function emptySegment(longPrompt) {
  return {
    totalPico: 0n,
    listPico: 0n,
    cachePico: 0n,
    batchPico: 0n,
    eligibleChoice: "none",
    writeShareBps: 0n,
    longPrompt,
  };
}
