import { afterEach, describe, expect, it, vi } from "vitest";
import axios, { AxiosError, AxiosHeaders } from "axios";
import { ApiError, requestJson } from "./apiClient.js";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("requestJson", () => {
  it("returns the parsed body on success", async () => {
    vi.spyOn(axios, "request").mockResolvedValue({ data: { ok: true } });
    await expect(requestJson("/health")).resolves.toEqual({ ok: true });
    expect(axios.request).toHaveBeenCalledWith(
      expect.objectContaining({ timeout: 65_000 }),
    );
  });

  it("turns a server error body into an ApiError with the safe message and fields", async () => {
    vi.spyOn(axios, "request").mockRejectedValue(
      new AxiosError("Request failed", "ERR_BAD_REQUEST", {}, {}, {
        status: 400,
        data: {
          error: {
            code: "VALIDATION_FAILED",
            message: "Choose a model",
            fields: [{ field: "modelId", message: "Choose a model" }],
          },
        },
        headers: new AxiosHeaders(),
      }),
    );
    const error = await requestJson("/reports", { method: "POST", body: {} }).catch((caught) => caught);
    expect(error).toBeInstanceOf(ApiError);
    expect(error.status).toBe(400);
    expect(error.code).toBe("VALIDATION_FAILED");
    expect(error.fields).toEqual([{ field: "modelId", message: "Choose a model" }]);
  });

  it("reads Retry-After so the UI can tell the visitor when to try again", async () => {
    vi.spyOn(axios, "request").mockRejectedValue(
      new AxiosError("Request failed", "ERR_BAD_REQUEST", {}, {}, {
        status: 429,
        data: { error: { code: "RATE_LIMITED", message: "Slow down" } },
        headers: new AxiosHeaders({ "Retry-After": "42" }),
      }),
    );
    const error = await requestJson("/ai/extract", { method: "POST", body: { text: "x" } }).catch((caught) => caught);
    expect(error.retryAfterSeconds).toBe(42);
  });

  it("reports a network failure as NETWORK_ERROR without exposing the underlying error", async () => {
    vi.spyOn(axios, "request").mockRejectedValue(
      new AxiosError("Failed to fetch http://secret.internal", "ERR_NETWORK"),
    );
    const error = await requestJson("/catalog").catch((caught) => caught);
    expect(error.code).toBe("NETWORK_ERROR");
    expect(error.message).not.toContain("secret.internal");
  });

  it("reports an Axios timeout as REQUEST_TIMEOUT", async () => {
    vi.spyOn(axios, "request").mockRejectedValue(new AxiosError("timeout", "ETIMEDOUT"));
    const error = await requestJson("/catalog").catch((caught) => caught);
    expect(error.code).toBe("REQUEST_TIMEOUT");
  });

  it("falls back to a generic message when the error body is not JSON", async () => {
    vi.spyOn(axios, "request").mockRejectedValue(
      new AxiosError("Request failed", "ERR_BAD_RESPONSE", {}, {}, {
        status: 502,
        data: "<html>502</html>",
        headers: new AxiosHeaders(),
      }),
    );
    const error = await requestJson("/catalog").catch((caught) => caught);
    expect(error.code).toBe("HTTP_ERROR");
    expect(error.message).toMatch(/Something went wrong/);
  });
});
