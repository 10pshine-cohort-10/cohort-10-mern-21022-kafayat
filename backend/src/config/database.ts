import { Pool } from "pg";
import logger from "./logger";

const requiredVariables: string[] = [
  "DB_HOST",
  "DB_PORT",
  "DB_NAME",
  "DB_USER",
  "DB_PASSWORD",
];

for (const variable of requiredVariables) {
  if (!process.env[variable]) {
    throw new Error(
      `Missing required environment variable: ${variable}`
    );
  }
}

const port: number = Number(process.env.DB_PORT);

if (
  !Number.isInteger(port) ||
  port < 1 ||
  port > 65535
) {
  throw new Error("Invalid database port.");
}

const pool: Pool = new Pool({
  host: process.env.DB_HOST,
  port,
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
  statement_timeout: 4500,
  query_timeout: 5000,
});

pool.on("error", (error: Error): void => {
  logger.error(
    { errorName: error.name },
    "Unexpected database pool error"
  );
});

export default pool;