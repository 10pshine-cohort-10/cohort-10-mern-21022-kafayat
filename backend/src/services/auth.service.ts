import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";

import {
  JWT_SECRET,
  JWT_EXPIRY_SECONDS,
  JWT_ISSUER,
  JWT_AUDIENCE,
} from "../config/auth";

import {
  createUser,
  findUserByEmail,
  findUserProfileByAuthId,
} from "../repositories/user.repository";

import {
  SignupInput,
  LoginInput,
} from "../schemas/auth.schema";

import { User } from "../types/user";
import { AppError } from "../utils/app-error";

const SALT_ROUNDS: number = 12;

const dummyHash: string = bcrypt.hashSync(
  "dummy-password-not-used-for-authentication",
  SALT_ROUNDS
);

interface LoginResult {
  user: User;
  token: string;
}

function generateToken(authId: string): string {
  return jwt.sign({}, JWT_SECRET, {
    algorithm: "HS256",
    subject: authId,
    issuer: JWT_ISSUER,
    audience: JWT_AUDIENCE,
    expiresIn: JWT_EXPIRY_SECONDS,
  });
}

export async function signup(
  input: SignupInput
): Promise<User> {
  try {
    const existingUser = await findUserByEmail(
      input.email
    );

    if (existingUser) {
      throw new AppError(
        "Email is already registered.",
        409
      );
    }

    const passwordHash: string = await bcrypt.hash(
      input.password,
      SALT_ROUNDS
    );

    return await createUser({
      name: input.name,
      email: input.email,
      passwordHash,
    });
  } catch (error: unknown) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "23505"
    ) {
      throw new AppError(
        "Email is already registered.",
        409
      );
    }

    throw error;
  }
}

export async function login(
  input: LoginInput
): Promise<LoginResult> {
  try {
    const user = await findUserByEmail(input.email);

    const validPassword: boolean = await bcrypt.compare(
      input.password,
      user?.password_hash ?? dummyHash
    );

    if (!user || !validPassword) {
      throw new AppError(
        "Invalid email or password.",
        401
      );
    }

    const publicUser: User = {
      id: user.id,
      auth_id: user.auth_id,
      name: user.name,
      email: user.email,
      created_at: user.created_at,
      updated_at: user.updated_at,
    };

    return {
      user: publicUser,
      token: generateToken(user.auth_id),
    };
  } catch (error: unknown) {
    throw error;
  }
}

export async function getCurrentUser(
  authId: string
): Promise<User> {
  try {
    const user = await findUserProfileByAuthId(authId);

    if (!user) {
      throw new AppError("User not found.", 404);
    }

    return user;
  } catch (error: unknown) {
    throw error;
  }
}
