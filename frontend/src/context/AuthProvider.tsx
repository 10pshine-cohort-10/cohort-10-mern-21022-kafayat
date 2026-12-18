import { useState, useEffect, useCallback } from "react";
import type { ReactElement, ReactNode } from "react";

import { AuthContext } from "./AuthContext";
import * as authApi from "../api/auth.api";
import { ApiError, getErrorMessage } from "../api/client";

import type {
  User,
  LoginInput,
  SignupInput,
} from "../types/auth";

interface AuthProviderProps {
  children: ReactNode;
}

function AuthProvider({
  children,
}: AuthProviderProps): ReactElement {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function restoreSession(): Promise<void> {
      try {
        const currentUser = await authApi.getCurrentUser(
          controller.signal
        );

        if (!controller.signal.aborted) {
          setUser(currentUser);
          setError(null);
        }
      } catch (error: unknown) {
        if (controller.signal.aborted) {
          return;
        }

        setUser(null);

        if (error instanceof ApiError && error.status === 401) {
          setError(null);
        } else {
          setError(getErrorMessage(error));
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    void restoreSession();

    return () => controller.abort();
  }, [attempt]);

  function retrySession(): void {
    setIsLoading(true);
    setError(null);
    setAttempt((previous) => previous + 1);
  }

  const expireSession = useCallback((): void => {
    setUser(null);
    setError(null);
  }, []);

  async function login(input: LoginInput): Promise<void> {
    await authApi.login(input);

    const currentUser = await authApi.getCurrentUser();

    setUser(currentUser);
    setError(null);
  }

  async function signup(input: SignupInput): Promise<void> {
    await authApi.signup(input);
  }

  async function logout(): Promise<void> {
    await authApi.logout();
    expireSession();
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        error,
        login,
        signup,
        logout,
        retrySession,
        expireSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export default AuthProvider;