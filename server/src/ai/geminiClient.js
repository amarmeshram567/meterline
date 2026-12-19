import { GoogleGenAI } from "@google/genai";


export class ProviderError extends Error {
  constructor(kind, { status, cause, debugMessage } = {}) {
    super(`Gemini request failed (${kind}).`);
    this.name = "ProviderError";
    this.kind = kind;
    this.status = status;
    if (cause !== undefined) {
      this.cause = cause;
    }
    if (debugMessage) {
      this.debugMessage = debugMessage;
    }
  }
}

function extractStatus(error) {
  const candidates = [
    error?.status,
    error?.statusCode,
    error?.response?.status,
    error?.cause?.status,
  ];
  for (const value of candidates) {
    const num = Number(value);
    if (Number.isFinite(num) && num > 0) {
      return num;
    }
  }
  return undefined;
}

function sanitizeDebugMessage(error) {
  const raw = error?.message ?? error?.cause?.message;
  if (typeof raw !== "string" || !raw) {
    return undefined;
  }
  return raw.replace(/key=[^&\s]+/gi, "key=[REDACTED]").slice(0, 400);
}

export function toProviderError(error, aborted) {
  if (aborted || error?.name === "AbortError") {
    return new ProviderError("timeout", { cause: error });
  }
  const status = extractStatus(error);
  const debugMessage = sanitizeDebugMessage(error);

  if (status === 429) {
    return new ProviderError("rate_limited", { status, cause: error, debugMessage });
  }
  return new ProviderError("provider_error", { status, cause: error, debugMessage });
}

function isRetryableStatus(status) {
  return status === 500 || status === 502 || status === 503 || status === 504;
}

function sleep(ms, signal) {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException("Aborted", "AbortError"));
      return;
    }
    const id = setTimeout(() => {
      cleanup();
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(id);
      reject(new DOMException("Aborted", "AbortError"));
    };
    const cleanup = () => {
      signal?.removeEventListener("abort", onAbort);
    };
    signal?.addEventListener("abort", onAbort, { once: true });
  });
}

export function createGeminiClient({ apiKey, maxRetries = 0, retryBaseDelayMs = 600 }) {
  const ai = new GoogleGenAI({ apiKey });

  return {
    /**
     * One non-streaming call with a hard timeout and optional retry on transient 5xx overload.
     * Returns the raw text and the usage metadata so the caller can parse, validate and price it.
     */
    async generate({
      model,
      systemInstruction,
      userText,
      responseJsonSchema,
      maxOutputTokens,
      thinkingBudget,
      timeoutMs,
    }) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);

      try {
        let attempt = 0;
        while (true) {
          try {
            const config = {
              systemInstruction,
              responseMimeType: "application/json",
              maxOutputTokens,
              temperature: 0,
              abortSignal: controller.signal,
            };

            if (typeof thinkingBudget === "number" && thinkingBudget > 0) {
              config.thinkingConfig = { thinkingBudget };
            }

            // Comment out this block if responseJsonSchema causes slowness/timeouts on your model.
            if (responseJsonSchema) {
              config.responseJsonSchema = responseJsonSchema;
            }

            const response = await ai.models.generateContent({
              model,
              contents: userText,
              config,
            });

            return {
              text: typeof response.text === "string" ? response.text : "",
              usage: response.usageMetadata ?? null,
            };
          } catch (error) {
            const mapped = toProviderError(error, controller.signal.aborted);
            const canRetry =
              attempt < maxRetries &&
              !controller.signal.aborted &&
              mapped.kind === "provider_error" &&
              isRetryableStatus(mapped.status);

            if (!canRetry) {
              throw mapped;
            }

            attempt += 1;
            const delayMs = retryBaseDelayMs * 2 ** (attempt - 1);
            await sleep(delayMs, controller.signal);
          }
        }
      } finally {
        clearTimeout(timer);
      }
    },
  };
}