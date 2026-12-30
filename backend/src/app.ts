import express from "express";

import type {
  Application,
  Request,
  Response,
  NextFunction,
} from "express";

import cors from "cors";
import cookieParser from "cookie-parser";
import pinoHttp from "pino-http";

import type {
  SerializedRequest,
  SerializedResponse,
} from "pino-std-serializers";

import logger from "./config/logger";
import { TRUST_PROXY_HOPS } from "./config/proxy";

import authRoutes from "./routes/auth.routes";
import noteRoutes from "./routes/note.routes";

import { AppError } from "./utils/app-error";

import {
  notFound,
  errorHandler,
} from "./middleware/error.middleware";

const app: Application = express();

const frontendUrl: string =
  process.env.FRONTEND_URL ??
  "http://localhost:5173";

app.disable("x-powered-by");

app.set("trust proxy", TRUST_PROXY_HOPS);

app.use(
  pinoHttp({
    logger,
    wrapSerializers: true,
    serializers: {
      req: (req: SerializedRequest) => ({
        id: req.id,
        method: req.method,
        url: req.url?.split("?")[0],
      }),
      res: (res: SerializedResponse) => ({
        statusCode: res.statusCode,
      }),
    },
  })
);

app.use(
  cors({
    origin: frontendUrl,
    credentials: true,
  })
);

app.use(
  (
    req: Request,
    _res: Response,
    next: NextFunction
  ): void => {
    const safeMethods = [
      "GET",
      "HEAD",
      "OPTIONS",
    ];

    const origin = req.get("origin");

    if (
      !safeMethods.includes(req.method) &&
      origin &&
      origin !== frontendUrl
    ) {
      next(
        new AppError(
          "Request origin is not allowed.",
          403
        )
      );
      return;
    }

    next();
  }
);

app.use(express.json({ limit: "1mb" }));
app.use(cookieParser());

app.get(
  "/",
  (_req: Request, res: Response): void => {
    res.send("Notes App API is running");
  }
);

app.use("/api/auth", authRoutes);
app.use("/api/notes", noteRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;