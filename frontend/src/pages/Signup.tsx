import { useState } from "react";
import type { ReactElement, SubmitEvent } from "react";
import { Link, useNavigate } from "react-router-dom";

import { useAuth } from "../hooks/useAuth";
import { getErrorMessage } from "../api/client";
import "../styles/auth.css";

type SignupField =
  | "name"
  | "email"
  | "password"
  | "confirmPassword"
  | "form";

interface SignupError {
  field: SignupField;
  message: string;
}

function Signup(): ReactElement {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<SignupError | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { signup } = useAuth();
  const navigate = useNavigate();

  async function handleSubmit(
    event: SubmitEvent<HTMLFormElement>
  ): Promise<void> {
    event.preventDefault();

    if (isSubmitting) {
      return;
    }

    setError(null);

    if (
      name.trim().length < 2 ||
      name.trim().length > 100 ||
      name.includes("\u0000")
    ) {
      setError({
        field: "name",
        message: "Please enter a valid name of 2–100 characters.",
      });
      return;
    }

    const address = email.trim();
    const at = address.indexOf("@");
    const domain = address.slice(at + 1);
    const dot = domain.lastIndexOf(".");
    const validEmail = at > 0 && at === address.lastIndexOf("@") &&
      !/\s/.test(address) && dot > 0 && dot < domain.length - 1;

    const emailInput =
      event.currentTarget.querySelector<HTMLInputElement>(
        "#email"
      );

    if (
      !emailInput ||
      !emailInput.validity.valid ||
      !validEmail ||
      email.trim().length > 255
    ) {
      setError({
        field: "email",
        message: "Please enter a valid email address.",
      });
      return;
    }

    const passwordRegex =
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9\s]).{8,}$/;

    if (!passwordRegex.test(password)) {
      setError({
        field: "password",
        message:
          "Password must contain at least 8 characters, including uppercase, lowercase, number and special character.",
      });
      return;
    }

    if (new TextEncoder().encode(password).length > 72) {
      setError({
        field: "password",
        message: "Password must not exceed 72 bytes.",
      });
      return;
    }

    if (password !== confirmPassword) {
      setError({
        field: "confirmPassword",
        message: "Passwords do not match.",
      });
      return;
    }

    setIsSubmitting(true);

    try {
      await signup({
        name: name.trim(),
        email: email.trim(),
        password,
      });

      void navigate("/login", { replace: true });
    } catch (error: unknown) {
      setError({
        field: "form",
        message: getErrorMessage(error),
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  function isInvalid(field: SignupField): boolean {
    return error?.field === field;
  }

  function getErrorId(
    field: SignupField
  ): string | undefined {
    return isInvalid(field) ? "signup-error" : undefined;
  }

  return (
    <main className="auth-container">
      <div className="auth-card">
        <h1>Create account</h1>

        <p className="auth-subtitle">
          Start organizing your notes today
        </p>

        <form
          noValidate
          aria-busy={isSubmitting}
          onSubmit={(event) => void handleSubmit(event)}
        >
          <div className="form-group">
            <label htmlFor="name">Full name</label>

            <input
              id="name"
              type="text"
              value={name}
              onChange={(event) => { setName(event.target.value); setError(null); }}
              placeholder="Enter your full name"
              autoComplete="name"
              required
              maxLength={100}
              disabled={isSubmitting}
              aria-invalid={isInvalid("name")}
              aria-describedby={getErrorId("name")}
            />
          </div>

          <div className="form-group">
            <label htmlFor="email">Email address</label>

            <input
              id="email"
              type="email"
              value={email}
              onChange={(event) => { setEmail(event.target.value); setError(null); }}
              placeholder="you@example.com"
              autoComplete="email"
              required
              maxLength={255}
              disabled={isSubmitting}
              aria-invalid={isInvalid("email")}
              aria-describedby={getErrorId("email")}
            />
          </div>

          <div className="form-group">
            <label htmlFor="password">Password</label>

            <input
              id="password"
              type="password"
              value={password}
              onChange={(event) => { setPassword(event.target.value); setError(null); }}
              placeholder="At least 8 characters"
              autoComplete="new-password"
              required
              disabled={isSubmitting}
              aria-invalid={isInvalid("password")}
              aria-describedby={getErrorId("password")}
            />
          </div>

          <div className="form-group">
            <label htmlFor="confirmPassword">
              Confirm password
            </label>

            <input
              id="confirmPassword"
              type="password"
              value={confirmPassword}
              onChange={(event) => { setConfirmPassword(event.target.value); setError(null); }}
              placeholder="Re-enter your password"
              autoComplete="new-password"
              required
              disabled={isSubmitting}
              aria-invalid={isInvalid("confirmPassword")}
              aria-describedby={getErrorId("confirmPassword")}
            />
          </div>

          {error && (
            <p
              id="signup-error"
              className="form-error"
              role="alert"
            >
              {error.message}
            </p>
          )}

          <button
            type="submit"
            className="auth-button"
            disabled={isSubmitting}
          >
            {isSubmitting ? "Creating account..." : "Sign up"}
          </button>
        </form>

        <p className="auth-footer">
          Already have an account?{" "}
          <Link
            to="/login"
            aria-disabled={isSubmitting}
            onClick={(event) => {
              if (isSubmitting) event.preventDefault();
            }}
          >
            Log in
          </Link>
        </p>
      </div>
    </main>
  );
}

export default Signup;
