import {
  Request,
  Response,
  NextFunction,
} from "express";

import logger from "../config/logger";
import { AppError } from "../utils/app-error";

export function notFound(
  _req: Request,
  _res: Response,
  next: NextFunction
): void {
  next(new AppError("Route not found.", 404));
}

export function errorHandler(
  error: unknown,
  req: Request,
  res: Response,
  next: NextFunction
): void {
  if (res.headersSent) {
    next(error);
    return;
  }

  const requestLogger = req.log ?? logger;

  if (error instanceof AppError) {
    requestLogger.warn(
      {
        statusCode: error.statusCode,
        message: error.message,
      },
      "Application request failed"
    );

    res.status(error.statusCode).json({
      success: false,
      message: error.message,
    });

    return;
  }

  if (
    typeof error === "object" &&
    error !== null &&
    "status" in error
  ) {
    if (
      error.status === 400 &&
      "expose" in error &&
      error.expose === true
    ) {
      res.status(400).json({
        success: false,
        message: "Invalid request body.",
      });

      return;
    }

    if (error.status === 413) {
      res.status(413).json({
        success: false,
        message: "Request body is too large.",
      });

      return;
    }

    if (error.status === 415) {
      requestLogger.warn(
        { statusCode: 415 },
        "Unsupported request media type or encoding"
      );

      res.status(415).json({
        success: false,
        message: "Unsupported media type or encoding.",
      });

      return;
    }
  }

  requestLogger.error(
    {
      errorName:
        error instanceof Error
          ? error.name
          : "UnknownError",
    },
    "Unexpected application error"
  );

  res.status(500).json({
    success: false,
    message: "Internal server error.",
  });
}
