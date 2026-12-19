import { createApp } from "./app.js";
import { ConfigError, loadConfig } from "./config/env.js";
import { createPool } from "./config/database.js";
import { logEvent } from "./utils/logger.js";

function start() {
  let config;
  try {
    config = loadConfig();
  } catch (error) {
    if (error instanceof ConfigError) {
      // Names only. Values are never printed.
      console.error(error.message);
      process.exit(1);
    }
    throw error;
  }

  const pool = createPool(config.databaseUrl);
  const app = createApp({ config, pool });
  const server = app.listen(config.port, () => {
    logEvent("info", "server_started", { port: config.port, environment: config.nodeEnv });
  });

  const shutdown = (signal) => {
    logEvent("info", "shutdown_started", { signal });
    server.close(() => {
      pool.end().finally(() => process.exit(0));
    });
  };
  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));
}

start();
