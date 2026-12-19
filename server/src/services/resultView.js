import { MODELS } from "../data/modelCatalog.js";
import { PRICING_CHECKED_ON } from "../data/pricingCatalog.js";

/**
 * The one public shape for a calculation. Used by POST /api/calculate and by stored public reports,
 * so the results page and the public report render the same thing. Every field is picked explicitly.
 */
export const labelFor = (modelId) => MODELS.find((model) => model.id === modelId)?.label ?? modelId;

const LEVERS_NAMING_MODEL = new Set(["downgrade", "routing"]);

export function toResultView(calculation) {
  const { totals } = calculation;
  return {
    pricingVersion: calculation.pricingVersion,
    pricingCheckedOn: PRICING_CHECKED_ON,
    totals: {
      currentMonthlyUsd: totals.currentMonthlyUsd,
      optimizedMonthlyUsd: totals.optimizedMonthlyUsd,
      monthlySavingsUsd: totals.monthlySavingsUsd,
      annualSavingsUsd: totals.annualSavingsUsd,
      savingsPct: totals.savingsPct,
    },
    leverBreakdown: calculation.leverBreakdown.map(({ lever, savingsMonthlyUsd }) => ({ lever, savingsMonthlyUsd })),
    thresholdFlags: calculation.thresholdFlags,
    assumptions: calculation.assumptions,
    lines: calculation.lines.map(toLineView),
  };
}

function toLineView(result) {
  return {
    modelId: result.modelId,
    modelLabel: labelFor(result.modelId),
    currentMonthlyUsd: result.currentMonthlyUsd,
    optimizedMonthlyUsd: result.optimizedMonthlyUsd,
    savingsByLever: result.savingsByLever,
    stages: result.stages.map((stage) => ({
      key: stage.key,
      label: stage.label,
      monthlyUsd: stage.monthlyUsd,
      savingsMonthlyUsd: stage.savingsMonthlyUsd,
      applied: stage.applied,
      // When a lever moved the line to another model, show that model's name, not its id.
      detail: stage.applied && LEVERS_NAMING_MODEL.has(stage.key) ? labelFor(stage.detail) : stage.detail,
    })),
    recommendation: {
      action: result.recommendation.action,
      toModelId: result.recommendation.toModelId,
      toModelLabel: result.recommendation.toModelId ? labelFor(result.recommendation.toModelId) : null,
      reason: result.recommendation.reason,
      levers: result.recommendation.levers,
    },
    alternatives: result.alternatives.map((alternative) => ({
      label: alternative.label,
      provider: alternative.provider,
      tier: alternative.tier,
      monthlyUsd: alternative.monthlyUsd,
      differenceFromCurrentUsd: alternative.differenceFromCurrentUsd,
      tradeoff: alternative.tradeoff,
    })),
    assumptions: result.assumptions,
    longPromptApplied: result.longPromptApplied,
  };
}
