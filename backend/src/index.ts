import type { Application } from "express";
import type { Pool } from "pg";

import logger from "./config/logger";

const PORT: number = Number(process.env.PORT ?? 5000);

async function startServer(): Promise<void> {
  try {
    if (
      !Number.isInteger(PORT) ||
      PORT < 1 ||
      PORT > 65535
    ) {
      throw new Error("Invalid server port.");
    }

    const pool: Pool =
      require("./config/database").default;

    const app: Application =
      require("./app").default;

    await pool.query("SELECT 1");

    logger.info("PostgreSQL connected successfully");

    app.listen(PORT, (error?: Error): void => {
      if (error) {
        logger.error(
          { err: error },
          "Failed to start server"
        );

        process.exit(1);
      }

      logger.info(
        { port: PORT },
        `Server running on port ${PORT}`
      );
    });
  } catch (error: unknown) {
    logger.error(
      {
        errorName:
          error instanceof Error
            ? error.name
            : "UnknownError",
        errorMessage:
          error instanceof Error
            ? error.message
            : "Unknown startup error",
      },
      "Failed to initialize application"
    );

    process.exit(1);
  }
}

void startServer();