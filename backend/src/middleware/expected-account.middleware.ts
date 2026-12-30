import type {
  Request,
  Response,
  NextFunction,
} from "express";

import { AppError } from "../utils/app-error";

const UUID_PATTERN: RegExp =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function requireExpectedAccount(
  req: Request,
  _res: Response,
  next: NextFunction
): void {
  if (!req.user) {
    next(
      new AppError("Authentication required.", 401)
    );
    return;
  }

  const expectedAccount = req.get(
    "X-Expected-Account"
  );

  if (
    !expectedAccount ||
    !UUID_PATTERN.test(expectedAccount)
  ) {
    next(
      new AppError(
        "A valid expected account is required.",
        400
      )
    );
    return;
  }

  if (
    expectedAccount.toLowerCase() !==
    req.user.auth_id.toLowerCase()
  ) {
    next(
      new AppError(
        "The active account has changed. Sign in again before continuing.",
        409
      )
    );
    return;
  }

  next();
}