/**
 * An error whose message is safe to show to a visitor. Anything that is not an AppError
 * is reported to the client as a generic INTERNAL_ERROR.
 *
 * `fields` lists which input fields failed validation. It never contains submitted values.
 */
export class AppError extends Error {
  constructor(status, code, message, { retryAfterSeconds, fields } = {}) {
    super(message);
    this.name = "AppError";
    this.status = status;
    this.code = code;
    this.retryAfterSeconds = retryAfterSeconds;
    this.fields = fields;
  }
}

export const notFound = (message = "We could not find that page.") =>
  new AppError(404, "NOT_FOUND", message);
