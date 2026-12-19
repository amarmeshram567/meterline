import {
  CHECKED_ON,
  MODELS,
  PROVIDERS,
  QUALITY_REQUIREMENTS,
  TASK_TYPES,
} from "../data/modelCatalog.js";
import { isPriced } from "../data/pricedModels.js";

/**
 * Read-only catalog for the builder. It says which models have a verified price (`priced`),
 * so the builder can disable the others. It contains no prices: those stay on the server.
 */
export function getCatalog() {
  return {
    checkedOn: CHECKED_ON,
    providers: PROVIDERS,
    models: MODELS.map((model) => ({
      id: model.id,
      provider: model.provider,
      label: model.label,
      tier: model.tier,
      verification: model.verification,
      sourceUrl: model.sourceUrl,
      priced: isPriced(model),
    })),
    taskTypes: TASK_TYPES,
    qualityRequirements: QUALITY_REQUIREMENTS,
  };
}
