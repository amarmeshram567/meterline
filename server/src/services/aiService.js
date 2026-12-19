import { AppError } from "../utils/errors.js";
import { logEvent } from "../utils/logger.js";
import { getPricing } from "../data/pricingCatalog.js";
import { parseMicroPerMillion } from "../engines/money.js";
import { createGeminiClient, ProviderError } from "../ai/geminiClient.js";
import { PROMPT_VERSION, SYSTEM_PROMPT, buildUserMessage } from "../ai/prompt.js";
import { EXTRACTION_JSON_SCHEMA, extractionOutputSchema } from "../ai/extractionSchema.js";
import { createBudgetLedger } from "./budgetLedger.js";

const UNAVAILABLE_MESSAGE =
  "Plain-English intake is unavailable right now. You can enter your workload manually.";

/**
 * Standard text prices for the configured Gemini model, in pico-USD per token (see money.js).
 * Returns null unless the model is in the priced catalog and belongs to Google.
 */
export function resolveGeminiRates(modelId) {
  const entry = modelId ? getPricing(modelId) : null;
  if (!entry || entry.provider !== "google") {
    return null;
  }
  return {
    input: parseMicroPerMillion(entry.standard.input),
    output: parseMicroPerMillion(entry.standard.output),
  };
}

/** Cost in micro-USD, rounded up so a charge is never understated. */
export function costMicroCeil(tokens, picoPerToken) {
  return (tokens * picoPerToken + 999_999n) / 1_000_000n;
}

function summarizeError(error) {
  if (!error || typeof error !== "object") {
    return { errorName: typeof error, errorMessage: String(error) };
  }
  return {
    errorName: error.name ?? "Error",
    errorCode: error.code ?? null,
    errorMessage: error.message ?? null,
    causeName: error.cause?.name ?? null,
    causeCode: error.cause?.code ?? null,
    causeMessage: error.cause?.message ?? null,
  };
}

/**
 * Plain-English workload intake. The server calls Gemini once per request, with a hard timeout,
 * validates the reply with a strict schema, and charges the daily budget before the call and
 * settles it after. Every outcome is recorded in ai_request_log without the description text.
 *
 * Outcomes and HTTP responses:
 *   ok                 200 with suggested lines (the visitor still reviews them)
 *   invalid_json       502 AI_INVALID_OUTPUT
 *   schema_failed      502 AI_INVALID_OUTPUT
 *   timeout            504 AI_TIMEOUT
 *   rate_limited       503 AI_UNAVAILABLE (retry after a minute, no cost charged)
 *   provider_error     503 AI_UNAVAILABLE
 *   budget_blocked     503 AI_BUDGET_EXHAUSTED
 *   ledger unavailable 503 AI_UNAVAILABLE (fails closed: no call is made)
 */
export function createAiService({ config, pool, geminiClient, ledger, now = () => new Date() }) {
  const gemini = config.gemini;
  const rates = resolveGeminiRates(gemini.model);
  const enabled = Boolean(gemini.apiKey && rates);
  const client = geminiClient ?? (enabled ? createGeminiClient({ apiKey: gemini.apiKey }) : null);
  const budgetLedger = ledger ?? createBudgetLedger(pool);
  const capMicro = BigInt(Math.round(gemini.dailyBudgetUsd * 1_000_000));
  const thinkingBudget = gemini.thinkingBudget ?? 0;
  const maxOutputTokens = gemini.maxOutputTokens;
  const timeoutMs = gemini.timeoutMs ?? 15_000;

  async function record(fields) {
    try {
      await budgetLedger.logRequest(fields);
    } catch (error) {
      logEvent("warn", "ai_log_failed", summarizeError(error));
    }
  }

  async function settle({ usageDate, reservedMicro, actualMicro, ipHash, inputChars, outcome }) {
    try {
      await budgetLedger.settle({ usageDate, reservedMicro, actualMicro });
    } catch (error) {
      // The reservation stays counted, which errs on the side of spending less.
      logEvent("error", "ai_settle_failed", summarizeError(error));
    }
    await record({ ipHash, usageDate, inputChars, outcome, reservedMicro, actualMicro });
  }

  return {
    isEnabled: () => enabled,

    /**
     * @param {object} input
     * @param {string} input.text      validated description (already trimmed and length-checked)
     * @param {string} input.ipHash    keyed hash of the client address, used only for the log
     * @param {string} input.requestId request correlation id
     */
    async extract({ text, ipHash, requestId }) {
      if (!enabled) {
        throw new AppError(503, "AI_DISABLED", UNAVAILABLE_MESSAGE);
      }

      const usageDate = now().toISOString().slice(0, 10);
      const userMessage = buildUserMessage(text);
      const inputChars = text.length;

      // Worst case before the call: every input byte as a token (bytes never undercount tokens),
      // the JSON schema the model also reads, and the full output and thinking allowance.
      const inputTokensUpper = BigInt(
        Buffer.byteLength(
          SYSTEM_PROMPT + userMessage + JSON.stringify(EXTRACTION_JSON_SCHEMA),
          "utf8",
        ),
      );
      const outputTokensUpper = BigInt(maxOutputTokens + thinkingBudget);
      const reservedMicro =
        costMicroCeil(inputTokensUpper, rates.input) +
        costMicroCeil(outputTokensUpper, rates.output);

      let admitted;
      try {
        admitted = await budgetLedger.reserve({
          usageDate,
          amountMicro: reservedMicro,
          capMicro,
        });
      } catch (error) {
        // Fail closed: if the budget cannot be read, no call is made.
        logEvent("error", "ai_ledger_unavailable", {
          requestId,
          ...summarizeError(error),
        });
        throw new AppError(503, "AI_UNAVAILABLE", UNAVAILABLE_MESSAGE);
      }

      if (!admitted) {
        await record({
          ipHash,
          usageDate,
          inputChars,
          outcome: "budget_blocked",
          reservedMicro: 0n,
          actualMicro: 0n,
        });
        throw new AppError(
          503,
          "AI_BUDGET_EXHAUSTED",
          "Plain-English intake has reached today's limit. You can enter your workload manually, or try again tomorrow.",
        );
      }

      const settleFields = { usageDate, reservedMicro, ipHash, inputChars };
      let response;
      try {
        response = await client.generate({
          model: gemini.model,
          systemInstruction: SYSTEM_PROMPT,
          userText: userMessage,
          responseJsonSchema: EXTRACTION_JSON_SCHEMA,
          maxOutputTokens,
          thinkingBudget,
          timeoutMs,
        });
      } catch (error) {
        const isProviderErr = error instanceof ProviderError;
        const kind = isProviderErr ? error.kind : "provider_error";
        const providerStatus = isProviderErr ? (error.status ?? null) : null;

        logEvent(kind === "provider_error" ? "error" : "warn", "ai_provider_failed", {
          requestId,
          providerErrorKind: kind,
          providerStatus,
          ...summarizeError(error),
        });

        if (kind === "timeout") {
          await settle({ ...settleFields, actualMicro: reservedMicro, outcome: "timeout" });
          throw new AppError(
            504,
            "AI_TIMEOUT",
            "Plain-English intake took too long. You can enter your workload manually.",
          );
        }

        if (kind === "rate_limited") {
          // The provider refused before generating, so nothing was billed.
          await settle({ ...settleFields, actualMicro: 0n, outcome: "rate_limited" });
          throw new AppError(503, "AI_UNAVAILABLE", UNAVAILABLE_MESSAGE, {
            retryAfterSeconds: 60,
          });
        }

        await settle({ ...settleFields, actualMicro: reservedMicro, outcome: "provider_error" });
        throw new AppError(503, "AI_UNAVAILABLE", UNAVAILABLE_MESSAGE);
      }

      const actualMicro = actualCostMicro(response.usage, rates) ?? reservedMicro;

      let parsed;
      try {
        parsed = JSON.parse(response.text);
      } catch (error) {
        logEvent("warn", "ai_parse_failed", { requestId, ...summarizeError(error) });
        await settle({ ...settleFields, actualMicro, outcome: "invalid_json" });
        throw new AppError(
          502,
          "AI_INVALID_OUTPUT",
          "We could not read that description. You can enter your workload manually.",
        );
      }

      const checked = extractionOutputSchema.safeParse(parsed);
      if (!checked.success) {
        logEvent("warn", "ai_schema_failed", {
          requestId,
          issues: checked.error.issues?.slice(0, 5),
        });
        await settle({ ...settleFields, actualMicro, outcome: "schema_failed" });
        throw new AppError(
          502,
          "AI_INVALID_OUTPUT",
          "We could not read that description. You can enter your workload manually.",
        );
      }

      await settle({ ...settleFields, actualMicro, outcome: "ok" });
      return {
        lines: checked.data.lines,
        questions: checked.data.questions,
        promptVersion: PROMPT_VERSION,
      };
    },
  };
}

/** Measured cost from the provider's usage metadata, or null when the response carried none. */
function actualCostMicro(usage, rates) {
  if (!usage || typeof usage.promptTokenCount !== "number") {
    return null;
  }
  const inputTokens = BigInt(usage.promptTokenCount);
  // Thinking tokens are billed as output tokens.
  const outputTokens = BigInt(
    (usage.candidatesTokenCount ?? 0) + (usage.thoughtsTokenCount ?? 0),
  );
  return costMicroCeil(inputTokens, rates.input) + costMicroCeil(outputTokens, rates.output);
}