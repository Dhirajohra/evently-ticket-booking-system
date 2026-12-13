
import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import {
  ArrowRight,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  UserRound,
  Sparkles,
  CheckCircle2,
} from "lucide-react";

import { useAuth } from "../context/useAuth";

function RegisterPage() {
  const { register } = useAuth();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (password !== confirmPassword) {
      setError("Your passwords do not match.");
      return;
    }

    if (password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    setIsSubmitting(true);

    try {
      await register({
        name: name.trim(),
        email: email.trim(),
        password,
      });

      setSuccess(true);
    } catch (err) {
      if (axios.isAxiosError(err)) {
        const errorCode = err.response?.data?.error;

        setError(
          errorCode === "EMAIL_ALREADY_EXISTS"
            ? "An account with this email already exists."
            : errorCode === "VALIDATION_ERROR"
              ? "Please check your registration details."
              : "Unable to create your account. Please try again."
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
            More than
            <br />
            just events.
            <br />
            <span>Make memories.</span>
          </h1>

          <p>
            Create your Evently account and discover experiences
            that bring people together.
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
              <span>YOUR STORY STARTS HERE</span>
              <strong>Find your people.</strong>
            </div>
          </div>
        </div>

        <div className="auth-visual-footer">
          © {new Date().getFullYear()} Evently. Made for memorable moments.
        </div>
      </section>

      <section className="auth-main">
        <div className="auth-top-link">
          <span>Already a member?</span>
          <Link to="/login">Sign in</Link>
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
              <Sparkles size={21} />
            </span>

            <span className="auth-heading-kicker">
              CREATE YOUR ACCOUNT
            </span>

            <h2>Join Evently</h2>

            <p>
              Sign up and start discovering experiences worth remembering.
            </p>
          </div>

          {success ? (
            <div className="auth-success">
              <CheckCircle2 size={38} />

              <h3>Account created successfully!</h3>

              <p>
                Your Evently account is ready. Sign in to explore upcoming events.
              </p>

              <Link to="/login" className="auth-submit">
                Continue to sign in <ArrowRight size={18} />
              </Link>
            </div>
          ) : (
            <form className="auth-form" onSubmit={handleSubmit}>
              <div className="auth-field">
                <label htmlFor="name">Full name</label>

                <div className="auth-input-wrapper">
                  <UserRound size={18} />

                  <input
                    id="name"
                    type="text"
                    placeholder="Enter your full name"
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    autoComplete="name"
                    minLength={2}
                    maxLength={120}
                    required
                  />
                </div>
              </div>

              <div className="auth-field">
                <label htmlFor="register-email">Email address</label>

                <div className="auth-input-wrapper">
                  <Mail size={18} />

                  <input
                    id="register-email"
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
                <label htmlFor="register-password">Password</label>

                <div className="auth-input-wrapper">
                  <LockKeyhole size={18} />

                  <input
                    id="register-password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Create a password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    autoComplete="new-password"
                    minLength={8}
                    required
                  />

                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() => setShowPassword((value) => !value)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
                <p className="register-hint">Use at least 8 characters.</p>
              </div>

              <div className="auth-field">
                <label htmlFor="confirm-password">Confirm password</label>

                <div className="auth-input-wrapper">
                  <LockKeyhole size={18} />

                  <input
                    id="confirm-password"
                    type={showConfirmPassword ? "text" : "password"}
                    placeholder="Re-enter your password"
                    value={confirmPassword}
                    onChange={(event) => setConfirmPassword(event.target.value)}
                    autoComplete="new-password"
                    required
                  />

                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() =>
                      setShowConfirmPassword((value) => !value)
                    }
                    aria-label={
                      showConfirmPassword ? "Hide password" : "Show password"
                    }
                  >
                    {showConfirmPassword ? (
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
                {isSubmitting ? "Creating account..." : "Create account"}
                {!isSubmitting && <ArrowRight size={18} />}
              </button>
            </form>
          )}

          {!success && (
            <>
              <div className="auth-divider">
                <span>START YOUR EVENTLY JOURNEY</span>
              </div>

              <p className="auth-switch">
                Already have an account?
                <Link to="/login"> Sign in</Link>
              </p>
            </>
          )}
        </div>

        <div className="auth-bottom-note">
          Your next memorable experience starts here.
        </div>
      </section>
    </main>
  );
}

export default RegisterPage;
