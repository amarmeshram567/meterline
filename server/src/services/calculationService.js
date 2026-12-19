import { findModel } from "../data/modelCatalog.js";
import { isPriced, PRICED_CATALOG } from "../data/pricedModels.js";
import { calculateCostReport } from "../engines/costEngine.js";
import { AppError } from "../utils/errors.js";

/**
 * Runs the deterministic cost engine on validated workload lines. No I/O, no AI.
 * Refuses the whole request if any line uses a model without a verified price, so a report
 * never shows a total that silently leaves a line out.
 */
export function calculateReport(lines) {
  const unpriced = [];
  lines.forEach((line, index) => {
    const model = findModel(line.provider, line.modelId);
    if (!model || !isPriced(model)) {
      unpriced.push({ field: `lines.${index}.modelId`, message: "This model has no verified price yet." });
    }
  });
  if (unpriced.length > 0) {
    throw new AppError(
      422,
      "UNPRICED_MODEL",
      "Some models have no verified price yet, so their cost cannot be calculated. Choose another model for those lines.",
      { fields: unpriced },
    );
  }
  return calculateCostReport({ lines, models: PRICED_CATALOG });
}
