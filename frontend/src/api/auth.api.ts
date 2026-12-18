import { apiRequest, requireData } from "./client";

import type {
  User,
  LoginInput,
  SignupInput,
} from "../types/auth";

export async function signup(
  input: SignupInput
): Promise<void> {
  await apiRequest("/auth/signup", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export async function login(
  input: LoginInput
): Promise<User> {
  return requireData(
    await apiRequest<User>("/auth/login", {
      method: "POST",
      body: JSON.stringify(input),
    })
  );
}

export async function logout(
  authId: string
): Promise<void> {
  await apiRequest("/auth/logout", {
    method: "POST",
    headers: {
      "X-Expected-Account": authId,
    },
  });
}

export async function getCurrentUser(
  signal?: AbortSignal
): Promise<User> {
  return requireData(
    await apiRequest<User>("/auth/me", {
      signal,
    })
  );
}