import { optimizeLine } from "./lineOptimizer.js";
import { BPS, microToUsd } from "./money.js";
import {
  COMMITTED_DISCOUNT_BPS,
  MONTHS_PER_YEAR,
  SAVINGS_ALERT_THRESHOLD_USD,
  SAVINGS_CTA_THRESHOLD_USD,
} from "./assumptions.js";
import { PRICING_CHECKED_ON, PRICING_VERSION } from "../data/pricingCatalog.js";

const LEVERS = Object.freeze(["downgrade", "routing", "caching", "batch", "committed_capacity"]);

/**
 * Deterministic cost calculation for a whole report. Pure: no I/O, no randomness, no AI.
 *
 * @param {object} input
 * @param {Array}  input.lines   validated workload lines (numbers)
 * @param {Array}  input.models  priced catalog entries: { id, provider, tier, label }
 * @returns {object} CostReport: totals, lever breakdown, per-line detail, assumptions and threshold flags
 */
export function calculateCostReport({ lines, models }) {
  if (lines.length === 0) {
    throw new Error("At least one workload line is required.");
  }
  const results = lines.map((line, index) => ({ index, modelId: line.modelId, provider: line.provider, ...optimizeLine(line, models) }));

  const currentMicro = sum(results.map((result) => result.currentMicro));
  const optimizedMicro = sum(results.map((result) => result.optimizedMicro));
  const savingsMicro = currentMicro - optimizedMicro;
  const annualSavingsMicro = savingsMicro * BigInt(MONTHS_PER_YEAR);

  const leverTotals = Object.fromEntries(
    LEVERS.map((lever) => [lever, sum(results.map((result) => result.savingsByLeverMicro[lever]))]),
  );

  const monthlySavingsUsd = microToUsd(savingsMicro);
  return {
    pricingVersion: PRICING_VERSION,
    totals: {
      currentMonthlyUsd: microToUsd(currentMicro),
      optimizedMonthlyUsd: microToUsd(optimizedMicro),
      monthlySavingsUsd,
      annualSavingsUsd: microToUsd(annualSavingsMicro),
      savingsPct: currentMicro === 0n ? 0 : Number((savingsMicro * BPS) / currentMicro) / 100,
      // Exact integer totals as strings, for storage. Floating-point USD values are for display only.
      currentMonthlyMicro: currentMicro.toString(),
      optimizedMonthlyMicro: optimizedMicro.toString(),
    },
    leverBreakdown: LEVERS.map((lever) => ({
      lever,
      savingsMonthlyUsd: microToUsd(leverTotals[lever]),
    })),
    lines: results.map(toPublicLine),
    assumptions: globalAssumptions(),
    thresholdFlags: thresholdFlags(savingsMicro, results),
  };
}

function toPublicLine(result) {
  const { savingsByLeverMicro: _levers, currentMicro: _current, optimizedMicro: _optimized, ...rest } = result;
  return {
    ...rest,
    currentMonthlyUsd: microToUsd(result.currentMicro),
    optimizedMonthlyUsd: microToUsd(result.optimizedMicro),
    savingsByLever: Object.fromEntries(
      Object.entries(result.savingsByLeverMicro).map(([lever, micro]) => [lever, microToUsd(micro)]),
    ),
  };
}

/**
 * Savings thresholds, decided here so the browser cannot change them.
 * Above $1,000 a month: show the Meterline call to action.
 * Below $50 a month, or no lever applies: say so honestly and offer a price-drop alert.
 */
function thresholdFlags(savingsMicro, results) {
  // Committed capacity is an assumed discount that applies to any list-price usage, so it does not
  // count as evidence that the workload can be improved. Only the four real levers count here.
  const anyLeverApplied = results.some((result) =>
    result.stages.some((stage) => stage.key !== "committed_capacity" && stage.applied && stage.savingsMonthlyUsd > 0),
  );
  const savingsUsd = microToUsd(savingsMicro);
  return {
    showMeterlineCta: savingsUsd > SAVINGS_CTA_THRESHOLD_USD,
    showPriceAlertSignup: savingsUsd < SAVINGS_ALERT_THRESHOLD_USD || !anyLeverApplied,
    alreadyEfficient: !anyLeverApplied,
  };
}

function globalAssumptions() {
  return [
    "Costs are calculated by a deterministic engine from published list prices and the figures you entered. No AI is used for prices, costs or savings.",
    `Prices are the list prices on each provider's pricing page, checked ${PRICING_CHECKED_ON} (pricing version ${PRICING_VERSION}). Models without a verified price are not included.`,
    `Committed capacity uses a flat ${COMMITTED_DISCOUNT_BPS / 100n}% discount. This is the assignment's assumption, not a publicly verified provider price.`,
    "Levers are applied in a fixed order (downgrade, routing, caching, batch, committed capacity). Each saving is measured after the levers before it, so no saving is counted twice.",
    "These are estimates, not guarantees. Real bills depend on actual usage, negotiated discounts and provider price changes.",
  ];
}

function sum(values) {
  return values.reduce((total, value) => total + value, 0n);
}
