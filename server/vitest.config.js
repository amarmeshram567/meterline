import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["tests/**/*.test.js"],
    globalSetup: ["tests/support/globalSetup.js"],
    // All database tests share one database, so files run one at a time.
    fileParallelism: false,
    testTimeout: 15_000,
  },
});
