import express from "express";
import {
  alertCreateSchema,
  calculateCreateSchema,
  createExtractSchema,
  leadCreateSchema,
  reportCreateSchema,
  slugParamSchema,
} from "../validators/schemas.js";
import { validate } from "../middleware/validate.js";

/**
 * Route table. Each route lists its validation and its rate limiter explicitly,
 * so a reader can see the protection on every endpoint without following imports.
 */
export function createApiRouter({ controllers, limiters, maxAiInputChars }) {
  const router = express.Router();
  const extractSchema = createExtractSchema(maxAiInputChars);

  router.get("/health", controllers.health);
  router.get("/catalog", controllers.catalog);

  router.post(
    "/calculate",
    limiters.write,
    validate({ body: calculateCreateSchema }),
    controllers.calculate,
  );

  router.post(
    "/reports",
    limiters.write,
    validate({ body: reportCreateSchema }),
    controllers.createReport,
  );
  router.get("/reports/:slug", validate({ params: slugParamSchema }), controllers.getReport);
  router.get(
    "/reports/:slug/og.png",
    validate({ params: slugParamSchema }),
    controllers.getOgImage,
  );
  router.post(
    "/alerts",
    limiters.alert,
    validate({ body: alertCreateSchema }),
    controllers.createAlert,
  );
  router.post(
    "/reports/:slug/lead",
    limiters.lead,
    validate({ params: slugParamSchema, body: leadCreateSchema }),
    controllers.createLead,
  );

  router.post(
    "/ai/extract",
    limiters.aiExtract,
    validate({ body: extractSchema }),
    controllers.extractWorkload,
  );

  return router;
}
