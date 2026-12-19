import axios from "axios";
import { loadClientConfig } from "../config/env.js";

const REQUEST_TIMEOUT_MS = 65_000;

/** A failed API call, carrying the stable code and the safe message from the server. */
export class ApiError extends Error {
  constructor({ status, code, message, fields = [], retryAfterSeconds = null }) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.fields = fields;
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

const GENERIC_MESSAGE = "Something went wrong. Please try again.";

/**
 * Sends a JSON request to the API. Every failure, including network loss and timeouts,
 * is thrown as an ApiError so that callers handle one error type.
 */
export async function requestJson(path, { method = "GET", body, signal } = {}) {
  const { apiBaseUrl } = loadClientConfig();
  try {
    const response = await axios.request({
      baseURL: apiBaseUrl,
      url: path,
      method,
      headers: {
        Accept: "application/json",
        ...(body === undefined ? {} : { "Content-Type": "application/json" }),
      },
      data: body,
      signal,
      timeout: REQUEST_TIMEOUT_MS,
      transitional: { clarifyTimeoutError: true },
    });

    return response.data;

  } catch (error) {
    if (signal?.aborted) {
      throw error;
    }
    if (!axios.isAxiosError(error)) {
      throw error;
    }

    if (!error.response) {
      const timedOut = error.code === "ETIMEDOUT" || error.code === "ECONNABORTED";
      throw new ApiError({
        status: 0,
        code: timedOut ? "REQUEST_TIMEOUT" : "NETWORK_ERROR",
        message: timedOut
          ? "The request took too long. Please try again."
          : "We could not reach the server. Check your connection and try again.",
      });
    }

    const payload = error.response.data;
    const retryAfterHeader =
      error.response.headers?.get?.("Retry-After") ??
      error.response.headers?.["retry-after"] ??
      error.response.headers?.["Retry-After"];
    const retryAfter = Number(retryAfterHeader);
    throw new ApiError({
      status: error.response.status,
      code: payload?.error?.code ?? "HTTP_ERROR",
      message: payload?.error?.message ?? GENERIC_MESSAGE,
      fields: payload?.error?.fields ?? [],
      retryAfterSeconds: Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter : null,
    });
  }
}
