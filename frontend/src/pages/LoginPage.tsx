
import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";
import {
  ArrowRight,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  Sparkles,
} from "lucide-react";

import { useAuth } from "../context/useAuth";
import "./AuthPages.css";

function LoginPage() {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);

    try {
      const user = await login({
        email: email.trim(),
        password,
      });

      navigate(user.role === "ADMIN" ? "/admin" : "/events", {
        replace: true,
      });
    } catch (err) {
      if (axios.isAxiosError(err)) {
        const errorCode = err.response?.data?.error;

        setError(
          errorCode === "INVALID_CREDENTIALS"
            ? "Incorrect email or password. Please try again."
            : errorCode === "VALIDATION_ERROR"
              ? "Please check your email and password."
              : "Unable to connect. Please try again."
        );
      } else {
        setError("Something went wrong. Please try again.");
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="auth-shell">
      <section className="auth-visual">
        <Link to="/" className="auth-brand">
          <span className="auth-brand-icon">e</span>
          evently<span>.</span>
        </Link>

        <div className="auth-visual-content">
          <div className="auth-label">
            <Sparkles size={15} />
            YOUR NEXT EXPERIENCE AWAITS
          </div>

          <h1>
            Great moments
            <br />
            start with
            <br />
            <span>great plans.</span>
          </h1>

          <p>
            Your favourite events, exciting experiences and
            unforgettable memories are just a sign-in away.
          </p>

          <div className="auth-art-card">
            <span className="auth-art-top">EVENTLY EXPERIENCE</span>

            <div className="auth-art-visual">
              <div className="auth-art-shape shape-one" />
              <div className="auth-art-shape shape-two" />
              <div className="auth-art-shape shape-three" />
              <span className="auth-art-star">✳</span>
            </div>

            <div className="auth-art-caption">
              <span>DISCOVER SOMETHING NEW</span>
              <strong>Make it memorable.</strong>
            </div>
          </div>
        </div>

        <div className="auth-visual-footer">
          © {new Date().getFullYear()} Evently. Made for memorable moments.
        </div>
      </section>

      <section className="auth-main">
        <div className="auth-top-link">
          <span>New to Evently?</span>
          <Link to="/register">Create account</Link>
        </div>

        <div className="auth-form-container">
          <div className="auth-mobile-brand">
            <Link to="/" className="auth-brand">
              <span className="auth-brand-icon">e</span>
              evently<span>.</span>
            </Link>
          </div>

          <div className="auth-heading">
            <span className="auth-heading-icon">
              <LockKeyhole size={21} />
            </span>

            <span className="auth-heading-kicker">
              WELCOME BACK
            </span>

            <h2>Sign in to Evently</h2>

            <p>
              Enter your account details to continue your
              experience.
            </p>
          </div>

          <form className="auth-form" onSubmit={handleSubmit}>
            <div className="auth-field">
              <label htmlFor="email">Email address</label>

              <div className="auth-input-wrapper">
                <Mail size={18} />
                <input
                  id="email"
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  autoComplete="email"
                  required
                />
              </div>
            </div>

            <div className="auth-field">
              <div className="auth-label-row">
                <label htmlFor="password">Password</label>
              </div>

              <div className="auth-input-wrapper">
                <LockKeyhole size={18} />
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  autoComplete="current-password"
                  required
                />

                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword((value) => !value)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? (
                    <EyeOff size={18} />
                  ) : (
                    <Eye size={18} />
                  )}
                </button>
              </div>
            </div>

            {error && (
              <div className="auth-error" role="alert">
                {error}
              </div>
            )}

            <button
              type="submit"
              className="auth-submit"
              disabled={isSubmitting}
            >
              {isSubmitting ? "Signing in..." : "Sign in"}
              {!isSubmitting && <ArrowRight size={18} />}
            </button>
          </form>

          <div className="auth-divider">
            <span>YOUR EXPERIENCE STARTS HERE</span>
          </div>

          <p className="auth-switch">
            Don't have an account?
            <Link to="/register"> Create one</Link>
          </p>
        </div>

        <div className="auth-bottom-note">
          Secure access to your Evently account
        </div>
      </section>
    </main>
  );
}

export default LoginPage;
