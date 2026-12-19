import { rateLimit } from "express-rate-limit";
import { AppError } from "../utils/errors.js";

/**
 * Per-IP limiter. The client address comes from req.ip, which depends on the
 * TRUST_PROXY setting. Set TRUST_PROXY to the number of reverse proxies in front of
 * the app (for example 1 on Render). Leaving it at 0 when a proxy is present would
 * make every visitor share one address.
 */
export function createRateLimiter({ name, windowMs, limit }) {
  return rateLimit({
    windowMs,
    limit,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    handler: (req, res, next, options) => {
      const resetAt = req.rateLimit?.resetTime?.getTime() ?? Date.now() + options.windowMs;
      const retryAfterSeconds = Math.max(1, Math.ceil((resetAt - Date.now()) / 1000));
      next(
        new AppError(429, "RATE_LIMITED", `Too many requests to ${name}. Please wait and try again.`, {
          retryAfterSeconds,
        }),
      );
    },
  });
}
