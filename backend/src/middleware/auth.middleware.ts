import {
  Request,
  Response,
  NextFunction,
} from "express";

import jwt from "jsonwebtoken";

import {
  JWT_SECRET,
  JWT_ISSUER,
  JWT_AUDIENCE,
  AUTH_COOKIE_NAME,
} from "../config/auth";

import { AppError } from "../utils/app-error";

export function authenticate(
  req: Request,
  _res: Response,
  next: NextFunction
): void {
  const token: unknown =
    req.cookies?.[AUTH_COOKIE_NAME];

  if (typeof token !== "string" || !token) {
    next(new AppError("Authentication required.", 401));
    return;
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET, {
      algorithms: ["HS256"],
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE,
    });

    if (
      typeof decoded === "string" ||
      typeof decoded.sub !== "string" ||
      !/^[1-9]\d*$/.test(decoded.sub)
    ) {
      throw new Error("Invalid token payload.");
    }

    const userId: number = Number(decoded.sub);

    if (
      !Number.isSafeInteger(userId) ||
      userId > 2147483647
    ) {
      throw new Error("Invalid user ID.");
    }

    req.user = { id: userId };

    next();
  } catch {
    next(
      new AppError("Invalid or expired session.", 401)
    );
  }
}
