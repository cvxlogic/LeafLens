
import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { sendPasswordResetEmail } from "firebase/auth";
import { FirebaseError } from "firebase/app";

import Logo from "../components/Logo";
import { auth } from "../lib/firebase";

function getResetErrorMessage(error: unknown): string {
  if (!(error instanceof FirebaseError)) {
    return "Something went wrong. Please try again.";
  }

  switch (error.code) {
    case "auth/invalid-email":
      return "Please enter a valid email address.";

    case "auth/user-not-found":
      return "If an account exists for this email, password reset instructions will be sent.";

    case "auth/too-many-requests":
      return "Too many attempts. Please wait a while and try again.";

    case "auth/network-request-failed":
      return "Network error. Please check your internet connection.";

    case "auth/operation-not-allowed":
      return "Password reset is not enabled in Firebase Authentication.";

    default:
      return "Unable to send reset instructions. Please try again.";
  }
}

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (isLoading) return;

    setErrorMessage("");
    setIsLoading(true);

    try {
      await sendPasswordResetEmail(auth, email.trim());
      setSubmitted(true);
    } catch (error: unknown) {
      setErrorMessage(getResetErrorMessage(error));
    } finally {
      setIsLoading(false);
    }
  };

  const handleTryAnotherEmail = () => {
    setSubmitted(false);
    setErrorMessage("");
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-paper px-5 py-10 text-ink">
      <div className="w-full max-w-[460px]">
        <div className="mb-12 flex items-center justify-between">
          <Link to="/" aria-label="LeafLens home">
            <Logo />
          </Link>

          <Link
            to="/login"
            className="text-sm text-ink/60 transition hover:text-ink"
          >
            Back to login
          </Link>
        </div>

        <div className="rounded-[2rem] border border-ink/10 bg-white p-7 shadow-xl shadow-ink/5 sm:p-10">
          <div className="mb-7 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#e9eee5] text-2xl text-[#667b5c]">
            {submitted ? "✓" : "✉"}
          </div>

          <p className="mono-label">
            {submitted ? "Request received" : "Account recovery"}
          </p>

          <h1 className="display mt-4 text-4xl sm:text-5xl">
            {submitted ? "Check your inbox." : "Forgot your password?"}
          </h1>

          <p className="mt-4 text-sm leading-6 text-ink/60 sm:text-base">
            {submitted
              ? `If an account exists for ${email}, password reset instructions will be sent to that address.`
              : "It happens. Enter the email address associated with your LeafLens account and we'll help you reset your password."}
          </p>

          {!submitted ? (
            <form onSubmit={handleSubmit} className="mt-8 space-y-5">
              <div>
                <label
                  htmlFor="recovery-email"
                  className="mb-2 block text-sm font-medium"
                >
                  Email address
                </label>

                <input
                  id="recovery-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(event) => {
                    setEmail(event.target.value);
                    setErrorMessage("");
                  }}
                  placeholder="you@example.com"
                  className="h-12 w-full rounded-xl border border-ink/15 bg-[#fafbf9] px-4 text-sm outline-none transition placeholder:text-ink/35 hover:border-ink/30 focus:border-accent focus:ring-2 focus:ring-accent/10"
                />
              </div>

              {errorMessage && (
                <p
                  role="alert"
                  className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-xs leading-5 text-red-700"
                >
                  {errorMessage}
                </p>
              )}

              <button
                type="submit"
                disabled={isLoading}
                className="flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-accent px-6 text-sm font-semibold text-white transition hover:-translate-y-0.5 hover:bg-[#4338ca] disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
              >
                {isLoading ? (
                  "Sending..."
                ) : (
                  <>
                    Send reset instructions
                    <span aria-hidden="true">→</span>
                  </>
                )}
              </button>
            </form>
          ) : (
            <button
              type="button"
              onClick={handleTryAnotherEmail}
              className="mt-8 w-full rounded-full border border-ink/15 py-3 text-sm font-medium transition hover:bg-[#f7f7f4]"
            >
              Try another email
            </button>
          )}

          <div className="mt-8 border-t border-ink/10 pt-6 text-center">
            <Link
              to="/login"
              className="text-sm font-semibold text-accent transition hover:text-[#3730a3]"
            >
              ← Back to sign in
            </Link>
          </div>
        </div>

        <p className="mt-7 text-center font-mono text-[0.62rem] uppercase tracking-[0.14em] text-ink/40">
          LeafLens · Plant health intelligence
        </p>
      </div>
    </main>
  );
}
