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

import {
  findUserByAuthId,
} from "../repositories/user.repository";

import { AppError } from "../utils/app-error";

const UUID_PATTERN: RegExp =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function authenticate(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  const token: unknown =
    req.cookies?.[AUTH_COOKIE_NAME];

  if (typeof token !== "string" || !token) {
    next(
      new AppError("Authentication required.", 401)
    );
    return;
  }

  let authId: string;

  try {
    const decoded = jwt.verify(token, JWT_SECRET, {
      algorithms: ["HS256"],
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE,
    });

    if (
      typeof decoded === "string" ||
      typeof decoded.sub !== "string" ||
      !UUID_PATTERN.test(decoded.sub)
    ) {
      throw new Error("Invalid token subject.");
    }

    authId = decoded.sub;
  } catch {
    next(
      new AppError("Invalid or expired session.", 401)
    );
    return;
  }

  try {
    const user = await findUserByAuthId(authId);

    if (!user) {
      next(
        new AppError("Invalid or expired session.", 401)
      );
      return;
    }

    req.user = { id: user.id, auth_id: user.auth_id };
  } catch (error: unknown) {
    next(error);
    return;
  }

  next();
}
