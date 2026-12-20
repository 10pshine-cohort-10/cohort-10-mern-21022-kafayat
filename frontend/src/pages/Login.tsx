import { useState } from "react";
import type { ReactElement, SubmitEvent } from "react";
import { Link, useNavigate } from "react-router-dom";

import { useAuth } from "../hooks/useAuth";
import { getErrorMessage } from "../api/client";
import "../styles/auth.css";

function Login(): ReactElement {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();

  async function handleSubmit(
    event: SubmitEvent<HTMLFormElement>
  ): Promise<void> {
    event.preventDefault();

    if (isSubmitting) {
      return;
    }

    setError("");

    if (!email.trim() || !password) {
      setError("Please fill in all fields.");
      return;
    }

    const address = email.trim();
    const at = address.indexOf("@");
    const domain = address.slice(at + 1);
    const dot = domain.lastIndexOf(".");
    const validEmail = at > 0 && at === address.lastIndexOf("@") &&
      !/\s/.test(address) && dot > 0 && dot < domain.length - 1;

    if (!validEmail) {
      setError("Please enter a valid email address.");
      return;
    }

    setIsSubmitting(true);

    try {
      await login({
        email: email.trim(),
        password,
      });

      void navigate("/dashboard", { replace: true });
    } catch (error: unknown) {
      setError(getErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="auth-container">
      <div className="auth-card">
        <h1>Welcome back</h1>

        <p className="auth-subtitle">
          Log in to your Notes App account
        </p>

        <form
          aria-busy={isSubmitting}
          onSubmit={(event) => void handleSubmit(event)}
        >
          <div className="form-group">
            <label htmlFor="email">Email address</label>

            <input
              id="email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@example.com"
              autoComplete="email"
              required
              disabled={isSubmitting}
            />
          </div>

          <div className="form-group">
            <label htmlFor="password">Password</label>

            <input
              id="password"
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Enter your password"
              autoComplete="current-password"
              required
              disabled={isSubmitting}
            />
          </div>

          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}

          <button
            type="submit"
            className="auth-button"
            disabled={isSubmitting}
          >
            {isSubmitting ? "Logging in..." : "Log in"}
          </button>
        </form>

        <p className="auth-footer">
          Don't have an account?{" "}
          <Link
            to="/signup"
            aria-disabled={isSubmitting}
            onClick={(event) => {
              if (isSubmitting) event.preventDefault();
            }}
          >
            Sign up
          </Link>
        </p>
      </div>
    </main>
  );
}

export default Login;
