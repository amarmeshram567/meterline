import { AppError, notFound } from "../utils/errors.js";
import { logEvent } from "../utils/logger.js";

export function notFoundHandler(req, res, next) {
  next(notFound("That address does not exist."));
}

/**
 * The only place that writes error responses. Unknown errors are reduced to a generic
 * message. Their details go to the log without the message text, because database or
 * provider error messages can contain sensitive values.
 */
export function errorHandler(error, req, res, _next) {
  if (res.headersSent) {
    return;
  }

  let appError = error;
  if (error?.type === "entity.too.large") {
    appError = new AppError(413, "BODY_TOO_LARGE", "The request is too large.");
  } else if (error?.type === "entity.parse.failed") {
    appError = new AppError(400, "MALFORMED_JSON", "The request body is not valid JSON.");
  }

  if (!(appError instanceof AppError)) {
    logEvent("error", "unhandled_error", {
      requestId: req.id,
      errorName: error?.name ?? "UnknownError",
      errorCode: error?.code ?? null,
    });
    appError = new AppError(500, "INTERNAL_ERROR", "Something went wrong on our side. Please try again.");
  }

  const body = {
    error: {
      code: appError.code,
      message: appError.message,
      requestId: req.id,
    },
  };
  if (appError.fields) {
    body.error.fields = appError.fields;
  }
  if (appError.retryAfterSeconds) {
    res.set("Retry-After", String(appError.retryAfterSeconds));
  }
  res.status(appError.status).json(body);
}
