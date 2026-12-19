import { z } from "zod";

/**
 * Validates process configuration once at startup.
 * Error messages name the variables that failed, never their values.
 */
const configSchema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    PORT: z.coerce.number().int().min(1).max(65535).default(5000),
    CLIENT_URL: z.url({ protocol: /^https?$/ }),
    APP_BASE_URL: z.url({ protocol: /^https?$/ }),
    // Public origin of this API. Needed so social previews can load the image from a crawler.
    PUBLIC_API_URL: z.url({ protocol: /^https?$/ }).optional(),
    DATABASE_URL: z.string().refine((value) => /^postgres(ql)?:\/\//.test(value), {
      message: "must be a postgres:// connection string",
    }),
    TRUST_PROXY: z.coerce.number().int().min(0).max(5).default(0),
    IP_HASH_SECRET: z.string().min(32, { message: "must be at least 32 characters" }),
    REPORT_TOKEN_SECRET: z.string().min(32).optional(),
    GEMINI_API_KEY: z.string().min(1).optional(),
    GEMINI_MODEL: z.string().min(1).optional(),
    RESEND_API_KEY: z.string().min(1).optional(),
    EMAIL_FROM: z.string().min(1).optional(),
    // The assignment caps Gemini spend at $5/day. The schema refuses any higher value.
    DAILY_GEMINI_BUDGET_USD: z.coerce.number().positive().max(5).default(5),
    GEMINI_MAX_INPUT_CHARS: z.coerce.number().int().min(100).max(10000).default(2000),
    GEMINI_MAX_OUTPUT_TOKENS: z.coerce.number().int().min(64).max(4096).default(1024),
    GEMINI_TIMEOUT_MS: z.coerce.number().int().min(1000).max(30000).default(15000),
    // Kept at zero by default to bound cost. Raise only after testing the chosen model with a real key.
    GEMINI_THINKING_BUDGET: z.coerce.number().int().min(0).max(512).default(0),
  })
  .superRefine((value, context) => {
    if (value.NODE_ENV === "production" && value.CLIENT_URL.startsWith("http://")) {
      context.addIssue({ code: "custom", path: ["CLIENT_URL"], message: "must use https in production" });
    }
  });

export class ConfigError extends Error {
  constructor(problems) {
    super(
      `Invalid configuration: ${problems.map((problem) => `${problem.name} (${problem.message})`).join(", ")}`,
    );
    this.name = "ConfigError";
    this.problems = problems;
  }
}

export function loadConfig(source = process.env) {
  const result = configSchema.safeParse(source);
  if (!result.success) {
    const problems = result.error.issues.map((issue) => ({
      name: issue.path.join(".") || "(root)",
      message: issue.message,
    }));
    throw new ConfigError(problems);
  }
  const env = result.data;
  return Object.freeze({
    nodeEnv: env.NODE_ENV,
    port: env.PORT,
    clientUrl: env.CLIENT_URL,
    appBaseUrl: env.APP_BASE_URL,
    publicApiUrl: env.PUBLIC_API_URL ?? null,
    databaseUrl: env.DATABASE_URL,
    trustProxy: env.TRUST_PROXY,
    ipHashSecret: env.IP_HASH_SECRET,
    reportTokenSecret: env.REPORT_TOKEN_SECRET ?? null,
    gemini: Object.freeze({
      apiKey: env.GEMINI_API_KEY ?? null,
      model: env.GEMINI_MODEL ?? null,
      dailyBudgetUsd: env.DAILY_GEMINI_BUDGET_USD,
      maxInputChars: env.GEMINI_MAX_INPUT_CHARS,
      maxOutputTokens: env.GEMINI_MAX_OUTPUT_TOKENS,
      timeoutMs: env.GEMINI_TIMEOUT_MS,
      thinkingBudget: env.GEMINI_THINKING_BUDGET,
    }),
    email: Object.freeze({
      apiKey: env.RESEND_API_KEY ?? null,
      from: env.EMAIL_FROM ?? null,
    }),
  });
}
