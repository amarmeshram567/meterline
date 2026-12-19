import { z } from "zod";

/**
 * Only public configuration belongs here. Anything prefixed VITE_ is bundled into
 * the JavaScript that every visitor downloads, so API keys, database URLs, and
 * server secrets must never be given a VITE_ name.
 */
const envSchema = z.object({
  VITE_API_BASE_URL: z.url({ protocol: /^https?$/ }),
});

export class ClientConfigError extends Error {
  constructor(message) {
    super(message);
    this.name = "ClientConfigError";
  }
}

export function loadClientConfig(source = import.meta.env) {
  const parsed = envSchema.safeParse({
    VITE_API_BASE_URL: source.VITE_API_BASE_URL || (source.DEV ? "https://meterline-psi.vercel.app/api" : undefined),
  });
  if (!parsed.success) {
    throw new ClientConfigError("The app is not configured: VITE_API_BASE_URL must be a valid URL.");
  }
  return Object.freeze({
    apiBaseUrl: parsed.data.VITE_API_BASE_URL.replace(/\/+$/, ""),
  });
}
