import cors from "cors";
import express from "express";
import helmet from "helmet";
import { createControllers } from "./controllers/controllers.js";
import { createApiRouter } from "./routes/api.js";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler.js";
import { requestContext } from "./middleware/requestContext.js";
import { createRateLimiter } from "./middleware/rateLimit.js";
import { createReportRepository } from "./repositories/reportRepository.js";
import { createLeadRepository } from "./repositories/leadRepository.js";
import { createAlertRepository } from "./repositories/alertRepository.js";
import { createAiService } from "./services/aiService.js";
import { createAlertService } from "./services/alertService.js";
import { createLeadService } from "./services/leadService.js";
import { createEmailService } from "./services/emailService.js";
import { createReportService } from "./services/reportService.js";

export const DEFAULT_RATE_LIMITS = Object.freeze({
  global: { windowMs: 60_000, limit: 120 },
  write: { windowMs: 60_000, limit: 60 },
  lead: { windowMs: 60 * 60_000, limit: 5 },
  alert: { windowMs: 60 * 60_000, limit: 5 },
  aiExtract: { windowMs: 10 * 60_000, limit: 5 },
});

/**
 * Builds the Express application. Dependencies are passed in so tests can supply a
 * test database pool and tighter rate limits without touching module state.
 */
export function createApp({ config, pool, rateLimits = DEFAULT_RATE_LIMITS, geminiClient, emailService: emailOverride }) {
  const app = express();
  app.set("trust proxy", config.trustProxy);

  const reportRepository = createReportRepository(pool);
  const leadRepository = createLeadRepository(pool);
  const alertRepository = createAlertRepository(pool);
  const reportService = createReportService({ reportRepository });
  const emailService = emailOverride ?? createEmailService({ apiKey: config.email.apiKey, from: config.email.from });
  const leadService = createLeadService({
    reportRepository,
    leadRepository,
    reportService,
    emailService,
    appBaseUrl: config.appBaseUrl,
  });
  const alertService = createAlertService({ reportRepository, alertRepository });
  const aiService = createAiService({ config, pool, geminiClient });
  const controllers = createControllers({
    pool,
    reportService,
    leadService,
    alertService,
    aiService,
    ipHashSecret: config.ipHashSecret,
    appBaseUrl: config.appBaseUrl,
    publicApiUrl: config.publicApiUrl,
  });

  const limiters = {
    write: createRateLimiter({ name: "this action", ...rateLimits.write }),
    lead: createRateLimiter({ name: "contact form", ...rateLimits.lead }),
    alert: createRateLimiter({ name: "price alert sign-up", ...rateLimits.alert }),
    aiExtract: createRateLimiter({ name: "plain-English intake", ...rateLimits.aiExtract }),
  };

  app.use(requestContext);
  app.use(helmet());
  app.use(
    cors({
      origin: config.clientUrl,
      methods: ["GET", "POST", "OPTIONS"],
      allowedHeaders: ["Content-Type", "X-Request-Id"],
      exposedHeaders: ["X-Request-Id", "Retry-After", "RateLimit"],
      maxAge: 600,
    }),
  );
  app.use(express.json({ limit: "32kb", type: "application/json" }));

  app.use("/api", createRateLimiter({ name: "this API", ...rateLimits.global }));
  app.use(
    "/api",
    createApiRouter({
      controllers,
      limiters,
      maxAiInputChars: config.gemini.maxInputChars,
    }),
  );

  // Social-preview page for crawlers. Outside /api so it can sit at a clean public path.
  app.get("/share/:slug", controllers.getShare);

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
