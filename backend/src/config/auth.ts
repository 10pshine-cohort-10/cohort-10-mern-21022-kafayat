import { CookieOptions } from "express";

const secret: string | undefined = process.env.JWT_SECRET;

if (
  !secret ||
  Buffer.byteLength(secret, "utf8") < 32 ||
  secret === "your_secure_jwt_secret"
) {
  throw new Error("A secure JWT_SECRET is required.");
}

export const JWT_SECRET: string = secret;

export const JWT_ISSUER: string = "notes-app";

export const JWT_AUDIENCE: string = "notes-app-users";

export const JWT_EXPIRY_SECONDS: number = 60 * 60;

export const AUTH_COOKIE_NAME: string = "access_token";

export const authCookieOptions: CookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "strict",
  path: "/",
};