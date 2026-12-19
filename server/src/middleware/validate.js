import { AppError } from "../utils/errors.js";

/**
 * Validates request parts with Zod and replaces them with the parsed values.
 * Error responses list the failing fields and their messages, never the submitted values.
 */
export function validate({ body, params } = {}) {
  return (req, res, next) => {
    try {
      if (params) {
        req.params = parseOrThrow(params, req.params);
      }
      if (body) {
        req.body = parseOrThrow(body, req.body);
      }
      next();
    } catch (error) {
      next(error);
    }
  };
}

function parseOrThrow(schema, input) {
  const result = schema.safeParse(input ?? {});
  if (result.success) {
    return result.data;
  }
  const fields = result.error.issues.map((issue) => ({
    field: issue.path.join("."),
    message: issue.message,
  }));
  throw new AppError(400, "VALIDATION_FAILED", fields[0].message, { fields });
}
