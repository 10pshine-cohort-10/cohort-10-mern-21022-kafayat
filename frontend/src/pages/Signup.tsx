import { useState } from "react";
import type { ReactElement, FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import "../styles/auth.css";

type SignupField =
  | "name"
  | "email"
  | "password"
  | "confirmPassword";

interface SignupError {
  field: SignupField;
  message: string;
}

function Signup(): ReactElement {
  const [name, setName] = useState<string>("");
  const [email, setEmail] = useState<string>("");
  const [password, setPassword] = useState<string>("");

  const [confirmPassword, setConfirmPassword] =
    useState<string>("");

  const [error, setError] =
    useState<SignupError | null>(null);

  const navigate = useNavigate();

  function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ): void {
    event.preventDefault();
    setError(null);

    if (name.trim().length < 2) {
      setError({
        field: "name",
        message: "Name must contain at least 2 characters.",
      });
      return;
    }

    const emailRegex: RegExp =
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    const emailInput =
      event.currentTarget.querySelector<HTMLInputElement>(
        "#email"
      );

    if (
      !emailInput ||
      !emailInput.validity.valid ||
      !emailRegex.test(email.trim())
    ) {
      setError({
        field: "email",
        message: "Please enter a valid email address.",
      });
      return;
    }

    const passwordRegex: RegExp =
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9\s]).{8,}$/;

    if (!passwordRegex.test(password)) {
      setError({
        field: "password",
        message:
          "Password must contain at least 8 characters, including uppercase, lowercase, number and special character.",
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

    // Temporary navigation until backend integration.
    navigate("/login");
  }

  function isInvalid(field: SignupField): boolean {
    return error?.field === field;
  }

  function getErrorId(
    field: SignupField
  ): string | undefined {
    return isInvalid(field)
      ? "signup-error"
      : undefined;
  }

  return (
    <main className="auth-container">
      <div className="auth-card">
        <h1>Create account</h1>

        <p className="auth-subtitle">
          Start organizing your notes today
        </p>

        <form noValidate onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="name">Full name</label>

            <input
              id="name"
              type="text"
              value={name}
              onChange={(event) =>
                setName(event.target.value)
              }
              placeholder="Enter your full name"
              autoComplete="name"
              required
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
              onChange={(event) =>
                setEmail(event.target.value)
              }
              placeholder="you@example.com"
              autoComplete="email"
              required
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
              onChange={(event) =>
                setPassword(event.target.value)
              }
              placeholder="At least 8 characters"
              autoComplete="new-password"
              required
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
              onChange={(event) =>
                setConfirmPassword(event.target.value)
              }
              placeholder="Re-enter your password"
              autoComplete="new-password"
              required
              aria-invalid={isInvalid("confirmPassword")}
              aria-describedby={
                getErrorId("confirmPassword")
              }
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

          <button type="submit" className="auth-button">
            Sign up
          </button>
        </form>

        <p className="auth-footer">
          Already have an account?{" "}
          <Link to="/login">Log in</Link>
        </p>
      </div>
    </main>
  );
}

export default Signup;