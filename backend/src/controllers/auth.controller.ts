import { Request, Response } from "express";

import * as authService from "../services/auth.service";

import {
  AUTH_COOKIE_NAME,
  JWT_EXPIRY_SECONDS,
  authCookieOptions,
} from "../config/auth";

import {
  SignupInput,
  LoginInput,
} from "../schemas/auth.schema";

import { AppError } from "../utils/app-error";

export async function signup(
  req: Request,
  res: Response
): Promise<void> {
  const input: SignupInput = req.body;

  const user = await authService.signup(input);

  req.log.info(
    { userId: user.id },
    "User registered"
  );

  res.status(201).json({
    success: true,
    message: "Account created successfully.",
    data: user,
  });
}

export async function login(
  req: Request,
  res: Response
): Promise<void> {
  const input: LoginInput = req.body;

  const result = await authService.login(input);

  res.cookie(AUTH_COOKIE_NAME, result.token, {
    ...authCookieOptions,
    maxAge: JWT_EXPIRY_SECONDS * 1000,
  });

  req.log.info(
    { userId: result.user.id },
    "User logged in"
  );

  res.status(200).json({
    success: true,
    message: "Login successful.",
    data: result.user,
  });
}

export function logout(
  req: Request,
  res: Response
): void {
  res.clearCookie(
    AUTH_COOKIE_NAME,
    authCookieOptions
  );

  req.log.info("Logout requested; session cookie cleared");

  res.status(200).json({
    success: true,
    message: "Logged out successfully.",
  });
}

export async function getMe(
  req: Request,
  res: Response
): Promise<void> {
  if (!req.user) {
    throw new AppError(
      "Authentication required.",
      401
    );
  }

  const user = await authService.getCurrentUser(
    req.user.id
  );

  res.status(200).json({
    success: true,
    data: user,
  });
}
