import pino, { Logger } from "pino";

const logger: Logger = pino({
  level: process.env.NODE_ENV === "test" ? "silent" : "info",

  redact: {
    paths: [
      "req.headers.authorization",
      "req.headers.cookie",
      "res.headers['set-cookie']",
      "password",
      "password_hash",
      "token",
    ],
    censor: "[REDACTED]",
  },
});

export default logger;