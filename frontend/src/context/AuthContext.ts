import { createContext } from "react";

import type {
  User,
  LoginInput,
  SignupInput,
} from "../types/auth";

export interface AuthContextType {
  user: User | null;
  sessionId: string | null;
  isLoading: boolean;
  error: string | null;
  login: (input: LoginInput) => Promise<void>;
  signup: (input: SignupInput) => Promise<void>;
  logout: () => Promise<void>;
  retrySession: () => void;
  expireSession: (authId: string, sessionId: string) => void;
}

export const AuthContext = createContext<
  AuthContextType | undefined
>(undefined);