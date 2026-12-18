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

interface Session {
  user: User;
  id: string;
}

function createSession(user: User): Session {
  return {
    user,
    id: crypto.randomUUID(),
  };
}

function AuthProvider({
  children,
}: AuthProviderProps): ReactElement {
  const [session, setSession] = useState<Session | null>(null);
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
          setSession(createSession(currentUser));
          setError(null);
        }
      } catch (error: unknown) {
        if (controller.signal.aborted) {
          return;
        }

        setSession(null);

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

  const expireSession = useCallback(
    (authId: string, sessionId: string): void => {
      setSession((current) =>
        current?.user.auth_id === authId &&
        current.id === sessionId
          ? null
          : current
      );
    },
    []
  );

  async function login(input: LoginInput): Promise<void> {
    const currentUser = await authApi.login(input);

    setSession(createSession(currentUser));
    setError(null);
  }

  async function signup(input: SignupInput): Promise<void> {
    await authApi.signup(input);
  }

  async function logout(): Promise<void> {
    if (!session) {
      return;
    }

    const authId = session.user.auth_id;
    const sessionId = session.id;

    try {
      await authApi.logout(authId);
      expireSession(authId, sessionId);
    } catch (error: unknown) {
      if (
        error instanceof ApiError &&
        (error.status === 401 || error.status === 409)
      ) {
        expireSession(authId, sessionId);
        return;
      }

      throw error;
    }
  }

  return (
    <AuthContext.Provider
      value={{
        user: session?.user ?? null,
        sessionId: session?.id ?? null,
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