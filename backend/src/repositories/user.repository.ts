import pool from "../config/database";

import {
  User,
  UserWithPassword,
  CreateUserInput,
  AuthenticatedUser,
} from "../types/user";

export async function findUserByEmail(
  email: string
): Promise<UserWithPassword | null> {
  try {
    const result = await pool.query<UserWithPassword>(
      `SELECT id, auth_id, name, email, password_hash,
              created_at, updated_at
       FROM public.users
       WHERE email = $1`,
      [email]
    );

    return result.rows[0] ?? null;
  } catch (error: unknown) {
    throw error;
  }
}

export async function findUserProfileByAuthId(
  authId: string
): Promise<User | null> {
  try {
    const result = await pool.query<User>(
      `SELECT id, auth_id, name, email, created_at, updated_at
       FROM public.users
       WHERE auth_id = $1`,
      [authId]
    );

    return result.rows[0] ?? null;
  } catch (error: unknown) {
    throw error;
  }
}

export async function findUserByAuthId(
  authId: string
): Promise<AuthenticatedUser | null> {
  try {
    const result = await pool.query<AuthenticatedUser>(
      `SELECT id, auth_id
       FROM public.users
       WHERE auth_id = $1`,
      [authId]
    );

    return result.rows[0] ?? null;
  } catch (error: unknown) {
    throw error;
  }
}

export async function createUser(
  input: CreateUserInput
): Promise<User> {
  try {
    const result = await pool.query<User>(
      `INSERT INTO public.users
         (name, email, password_hash)
       VALUES ($1, $2, $3)
       RETURNING id, auth_id, name, email, created_at, updated_at`,
      [
        input.name,
        input.email,
        input.passwordHash,
      ]
    );

    const user = result.rows[0];

    if (!user) {
      throw new Error(
        "User creation returned no record."
      );
    }

    return user;
  } catch (error: unknown) {
    throw error;
  }
}
