import { randomUUID } from "node:crypto";
import { logEvent } from "../utils/logger.js";

/** Gives every request an id, returns it to the client, and logs one metadata line per response. */
export function requestContext(req, res, next) {
  const incomingId = req.get("x-request-id");
  req.id = incomingId && /^[A-Za-z0-9-]{8,64}$/.test(incomingId) ? incomingId : randomUUID();
  res.set("X-Request-Id", req.id);

  const startedAt = process.hrtime.bigint();
  res.on("finish", () => {
    const durationMs = Number(process.hrtime.bigint() - startedAt) / 1e6;
    logEvent("info", "request", {
      requestId: req.id,
      method: req.method,
      route: req.route?.path ?? "unmatched",
      status: res.statusCode,
      durationMs: Math.round(durationMs),
    });
  });
  next();
}
