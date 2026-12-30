import {
  Request,
  Response,
  NextFunction,
} from "express";

import { rateLimit } from "express-rate-limit";
import { AppError } from "../utils/app-error";

export const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,

  handler: (
    _req: Request,
    _res: Response,
    next: NextFunction
  ): void => {
    next(
      new AppError(
        "Too many login attempts. Please try again later.",
        429
      )
    );
  },
});

export const signupLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 5,
  standardHeaders: "draft-8",
  legacyHeaders: false,

  handler: (
    _req: Request,
    _res: Response,
    next: NextFunction
  ): void => {
    next(
      new AppError(
        "Too many signup attempts. Please try again later.",
        429
      )
    );
  },
});