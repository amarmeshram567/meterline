const RESEND_ENDPOINT = "https://api.resend.com/emails";
const DEFAULT_TIMEOUT_MS = 10_000;

/**
 * Failure from the email provider. `kind` is one of: disabled, timeout, rate_limited, provider_error.
 * The message is fixed text. Provider response bodies and the API key are never copied into it.
 */
export class EmailError extends Error {
  constructor(kind, { status = null } = {}) {
    super(`Email could not be sent (${kind}).`);
    this.name = "EmailError";
    this.kind = kind;
    this.status = status;
  }
}

/**
 * Sends plain-text email through Resend's HTTP API. Plain text only, so no email can carry markup
 * that a mail client would render. The API key is read from configuration and sent only in the
 * Authorization header to Resend.
 *
 * `fetchImpl` is injectable so tests can check the request without a network call.
 */
export function createEmailService({ apiKey, from, fetchImpl = globalThis.fetch, timeoutMs = DEFAULT_TIMEOUT_MS }) {
  const enabled = Boolean(apiKey && from);

  return {
    isEnabled() {
      return enabled;
    },

    async send({ to, subject, text }) {
      if (!enabled) {
        throw new EmailError("disabled");
      }

      let response;
      try {
        response = await fetchImpl(RESEND_ENDPOINT, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${apiKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ from, to: [to], subject, text }),
          signal: AbortSignal.timeout(timeoutMs),
        });
      } catch (error) {
        if (error?.name === "TimeoutError" || error?.name === "AbortError") {
          throw new EmailError("timeout");
        }
        throw new EmailError("provider_error");
      }

      if (response.status === 429) {
        throw new EmailError("rate_limited", { status: 429 });
      }
      if (!response.ok) {
        throw new EmailError("provider_error", { status: response.status });
      }
      return { sent: true };
    },
  };
}
