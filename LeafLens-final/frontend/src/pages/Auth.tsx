
import { useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  signInWithEmailAndPassword,
  signInWithPopup,
  updateProfile,
} from "firebase/auth";
import { FirebaseError } from "firebase/app";

import Logo from "../components/Logo";
import heroSpecimen from "../assets/images/hero-specimen.jpg";
import { auth } from "../lib/firebase";

type AuthMode = "login" | "signup";

function getFirebaseErrorMessage(error: unknown): string {
  if (!(error instanceof FirebaseError)) {
    return "Something went wrong. Please try again.";
  }

  switch (error.code) {
    case "auth/email-already-in-use":
      return "This email is already registered. Please sign in instead.";

    case "auth/invalid-email":
      return "Please enter a valid email address.";

    case "auth/weak-password":
      return "Your password is too weak. Please use a stronger password.";

    case "auth/user-not-found":
    case "auth/wrong-password":
    case "auth/invalid-credential":
      return "Invalid email or password. Please check your details.";

    case "auth/user-disabled":
      return "This account has been disabled. Please contact support.";

    case "auth/too-many-requests":
      return "Too many attempts. Please wait a while and try again.";

    case "auth/popup-closed-by-user":
      return "Google sign-in was cancelled.";

    case "auth/popup-blocked":
      return "Your browser blocked the Google sign-in popup. Please allow popups and try again.";

    case "auth/unauthorized-domain":
      return "This domain is not authorized for Firebase sign-in. Check your Firebase authorized domains.";

    case "auth/operation-not-allowed":
      return "This sign-in method is not enabled in Firebase Authentication.";

    case "auth/account-exists-with-different-credential":
      return "An account already exists with this email using a different sign-in method.";

    case "auth/network-request-failed":
      return "Network error. Please check your internet connection.";

    default:
      return "Authentication failed. Please try again.";
  }
}

function GoogleMark() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5">
      <path fill="#4285F4" d="M21.6 12.23c0-.72-.06-1.42-.18-2.09H12v3.95h5.38a4.6 4.6 0 0 1-2 3.02v2.56h3.24c1.9-1.75 2.98-4.33 2.98-7.44Z" />
      <path fill="#34A853" d="M12 22c2.7 0 4.96-.9 6.62-2.43l-3.24-2.56c-.9.6-2.04.96-3.38.96-2.6 0-4.8-1.76-5.59-4.13H3.06v2.64A10 10 0 0 0 12 22Z" />
      <path fill="#FBBC05" d="M6.41 13.84a6 6 0 0 1 0-3.68V7.52H3.06a10 10 0 0 0 0 8.96l3.35-2.64Z" />
      <path fill="#EA4335" d="M12 5.97c1.47 0 2.79.5 3.82 1.5l2.87-2.87C16.95 2.98 14.7 2 12 2a10 10 0 0 0-8.94 5.52l3.35 2.64C7.2 7.73 9.4 5.97 12 5.97Z" />
    </svg>
  );
}

function EyeIcon({ visible }: { visible: boolean }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4" aria-hidden="true">
      {visible ? (
        <>
          <path d="M2.5 12s3.4-6 9.5-6 9.5 6 9.5 6-3.4 6-9.5 6-9.5-6-9.5-6Z" stroke="currentColor" strokeWidth="1.6" />
          <circle cx="12" cy="12" r="2.7" stroke="currentColor" strokeWidth="1.6" />
        </>
      ) : (
        <path d="m3 3 18 18M10.6 6.2A9.8 9.8 0 0 1 12 6c6.1 0 9.5 6 9.5 6a16 16 0 0 1-3.1 3.6M6.2 6.8C3.8 8.4 2.5 12 2.5 12s3.4 6 9.5 6c1.1 0 2.1-.2 3-.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      )}
    </svg>
  );
}

const inputClass = `
  h-[50px] w-full rounded-xl
  border border-[#e5e7e1]
  bg-[#fafbf9]
  px-4 text-[14px] text-[#171c27]
  outline-none transition-all duration-200
  placeholder:text-[#a1a69f]
  hover:border-[#c7cec1]
  focus:border-[#657d59]
  focus:bg-white
  focus:ring-4 focus:ring-[#657d59]/10
`;

export default function Auth() {
  const location = useLocation();
  const navigate = useNavigate();

  const mode: AuthMode =
    location.pathname === "/signup" ? "signup" : "login";

  const isSignup = mode === "signup";

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [notice, setNotice] = useState("");
  const [noticeType, setNoticeType] = useState<"info" | "error">("info");
  const [isLoading, setIsLoading] = useState(false);

  const showNotice = (
    message: string,
    type: "info" | "error" = "info",
  ) => {
    setNotice(message);
    setNoticeType(type);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (isLoading) return;

    setNotice("");

    if (isSignup && password !== confirmPassword) {
      showNotice(
        "Your passwords do not match. Please check and try again.",
        "error",
      );
      return;
    }

    setIsLoading(true);

    try {
      if (isSignup) {
        const userCredential = await createUserWithEmailAndPassword(
          auth,
          email.trim(),
          password,
        );

        await updateProfile(userCredential.user, {
          displayName: name.trim(),
        });
      } else {
        await signInWithEmailAndPassword(
          auth,
          email.trim(),
          password,
        );
      }

      navigate("/dashboard", { replace: true });
    } catch (error: unknown) {
      showNotice(getFirebaseErrorMessage(error), "error");
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogle = async () => {
    if (isLoading) return;

    setNotice("");
    setIsLoading(true);

    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({
        prompt: "select_account",
      });

      await signInWithPopup(auth, provider);

      // Google login successful: open Dashboard
      navigate("/dashboard", { replace: true });
    } catch (error: unknown) {
      showNotice(getFirebaseErrorMessage(error), "error");
    } finally {
      setIsLoading(false);
    }
  };

  // Helpers are called as functions to avoid input remounting on each keystroke.

  const GoogleButton = () => (
    <button
      type="button"
      onClick={handleGoogle}
      disabled={isLoading}
      className="flex h-[50px] w-full items-center justify-center gap-3 rounded-xl border border-[#e5e7e1] bg-white text-[13px] font-semibold text-[#343a34] transition-all duration-200 hover:border-[#bdc8b8] hover:bg-[#fafbf8] hover:shadow-sm active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
    >
      <GoogleMark />
      {isLoading ? "Please wait..." : "Continue with Google"}
    </button>
  );

  const Divider = () => (
    <div className="my-6 flex items-center gap-4">
      <span className="h-px flex-1 bg-[#e9ebe6]" />
      <span className="font-mono text-[9px] uppercase tracking-[0.17em] text-[#a0a69e]">
        or continue with email
      </span>
      <span className="h-px flex-1 bg-[#e9ebe6]" />
    </div>
  );

  const PasswordField = ({
    id,
    label,
    value,
    onChange,
    autoComplete,
  }: {
    id: string;
    label: string;
    value: string;
    onChange: (value: string) => void;
    autoComplete: string;
  }) => (
    <div>
      {label && (
        <label
          htmlFor={id}
          className="mb-2 block text-[13px] font-semibold text-[#343b35]"
        >
          {label}
        </label>
      )}

      <div className="relative">
        <input
          id={id}
          name={id}
          type={showPassword ? "text" : "password"}
          autoComplete={autoComplete}
          required
          minLength={8}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={
            id === "password"
              ? "Enter your password"
              : "Re-enter your password"
          }
          className={`${inputClass} pr-12`}
        />

        <button
          type="button"
          onClick={() => setShowPassword((current) => !current)}
          className="absolute inset-y-0 right-4 flex items-center text-[#8b9389] transition hover:text-[#303a30]"
          aria-label={showPassword ? "Hide password" : "Show password"}
        >
          <EyeIcon visible={showPassword} />
        </button>
      </div>
    </div>
  );

  const Notice = () =>
    notice ? (
      <p
        role="status"
        aria-live="polite"
        className={`rounded-xl border px-4 py-3 text-[12px] leading-5 ${
          noticeType === "error"
            ? "border-red-100 bg-red-50 text-red-700"
            : "border-[#dce6d5] bg-[#f2f6ef] text-[#496341]"
        }`}
      >
        {notice}
      </p>
    ) : null;

  const FooterLink = () => (
    <p className="text-center text-[13px] text-[#858b83]">
      {isSignup
        ? "Already have an account?"
        : "Don't have an account?"}{" "}
      <Link
        to={isSignup ? "/login" : "/signup"}
        className="font-semibold text-[#536b49] transition hover:text-[#344c2d]"
      >
        {isSignup ? "Sign in" : "Create account"}
      </Link>
    </p>
  );

  const FormFields = () => (
    <form onSubmit={handleSubmit} className="space-y-[18px]">
      {isSignup && (
        <div>
          <label
            htmlFor="full-name"
            className="mb-2 block text-[13px] font-semibold text-[#343b35]"
          >
            Full name
          </label>
          <input
            id="full-name"
            name="name"
            type="text"
            autoComplete="name"
            required
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Enter your full name"
            className={inputClass}
          />
        </div>
      )}

      <div>
        <label
          htmlFor="email"
          className="mb-2 block text-[13px] font-semibold text-[#343b35]"
        >
          Email address
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="you@example.com"
          className={inputClass}
        />
      </div>

      <div>
        {!isSignup && (
          <div className="mb-2 flex items-center justify-between gap-3">
            <label
              htmlFor="password"
              className="block text-[13px] font-semibold text-[#343b35]"
            >
              Password
            </label>

            <Link
              to="/forgot-password"
              className="text-[12px] font-semibold text-[#657d59] transition hover:text-[#3f5938]"
            >
              Forgot password?
            </Link>
          </div>
        )}

        {PasswordField({
          id: "password",
          label: isSignup ? "Password" : "",
          value: password,
          onChange: setPassword,
          autoComplete: isSignup ? "new-password" : "current-password",
        })}

        {isSignup && (
          <p className="mt-2 text-[11px] text-[#929990]">
            Use at least 8 characters.
          </p>
        )}
      </div>

      {isSignup &&
        PasswordField({
          id: "confirm-password",
          label: "Confirm password",
          value: confirmPassword,
          onChange: setConfirmPassword,
          autoComplete: "new-password",
        })}

      {Notice()}

      <button
        type="submit"
        disabled={isLoading}
        className="group flex h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-[#536b49] px-6 text-[13px] font-semibold text-white shadow-[0_8px_20px_rgba(83,107,73,0.18)] transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#405a37] hover:shadow-[0_12px_25px_rgba(83,107,73,0.25)] active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
      >
        {isLoading
          ? "Please wait..."
          : isSignup
            ? "Create account"
            : "Sign in"}

        {!isLoading && (
          <span className="transition-transform duration-200 group-hover:translate-x-1">
            →
          </span>
        )}
      </button>
    </form>
  );

  // SIGNUP: centered registration layout
  if (isSignup) {
    return (
      <main className="relative min-h-screen overflow-hidden bg-[#edf1e9] px-4 py-5 text-[#171c27] sm:px-6 sm:py-7">
        <div className="pointer-events-none absolute -left-36 -top-40 h-[430px] w-[430px] rounded-full bg-[#d6e1cf]/70 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-48 -right-36 h-[500px] w-[500px] rounded-full bg-[#dce5d5]/70 blur-3xl" />

        <div className="relative z-10 mx-auto flex min-h-[calc(100vh-40px)] max-w-[1200px] flex-col">
          <header className="flex items-center justify-between px-2 py-2 sm:px-5">
            <Link to="/" aria-label="LeafLens home">
              <Logo />
            </Link>

            <Link
              to="/"
              className="text-[13px] font-medium text-[#687168] transition hover:text-[#273c2a]"
            >
              Back to website <span aria-hidden="true">↗</span>
            </Link>
          </header>

          <section className="my-auto flex flex-1 items-center justify-center py-10">
            <div className="w-full max-w-[510px] rounded-[28px] border border-white/80 bg-white/90 px-6 py-8 shadow-[0_24px_80px_rgba(45,62,39,0.09)] backdrop-blur-xl sm:px-11 sm:py-10">
              <div className="mb-7 flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#edf3e9] text-[#536b49]">
                  <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden="true">
                    <path d="M19.5 4.5C10 4.5 5 8.2 5 14.1c0 3.1 2.1 5.4 5.1 5.4 6.2 0 9.4-7.2 9.4-15Z" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                    <path d="M3.5 21c2.2-5 6.2-8.4 11.3-10.8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                  </svg>
                </div>

                <div>
                  <p className="text-[12px] font-semibold text-[#344a30]">
                    Your plant journey
                  </p>
                  <p className="text-[10px] text-[#929990]">
                    A healthier way to grow
                  </p>
                </div>
              </div>

              <p className="font-mono text-[10px] font-medium uppercase tracking-[0.2em] text-[#718269]">
                Create your workspace
              </p>

              <h1 className="mt-3 font-display text-[2.4rem] leading-[1.08] tracking-[-0.055em] text-[#171c27] sm:text-[2.8rem]">
                A fresh start.
              </h1>

              <p className="mt-3 text-[14px] leading-6 text-[#777e77]">
                Create your LeafLens account and start understanding your plants better.
              </p>

              <div className="mt-7">
                {GoogleButton()}
              </div>

              {Divider()}

              {FormFields()}

              <div className="mt-7">
                {FooterLink()}
              </div>

              <div className="mt-7 border-t border-[#eff0ec] pt-5">
                <p className="text-center text-[10px] leading-5 text-[#a1a69e]">
                  LeafLens © 2026 · Plant health intelligence
                </p>
              </div>
            </div>
          </section>
        </div>
      </main>
    );
  }

  // LOGIN: botanical split-screen layout
  return (
    <main className="min-h-screen bg-[#f4f5f0] px-4 py-4 text-[#171c27] sm:px-6 sm:py-6">
      <div className="mx-auto flex min-h-[calc(100vh-32px)] max-w-[1440px] flex-col">
        <header className="flex items-center justify-between px-2 py-3 sm:px-5">
          <Link to="/" aria-label="LeafLens home">
            <Logo />
          </Link>

          <Link
            to="/"
            className="text-[13px] font-medium text-[#687168] transition hover:text-[#273c2a]"
          >
            Back to website <span aria-hidden="true">↗</span>
          </Link>
        </header>

        <div className="my-auto grid flex-1 items-center gap-6 py-6 lg:grid-cols-[0.92fr_1.08fr] lg:gap-10 lg:px-5 lg:py-8">
          <section className="relative hidden min-h-[650px] overflow-hidden rounded-[28px] bg-[#18291e] lg:flex lg:flex-col">
            <img
              src={heroSpecimen}
              alt="Close-up of a plant leaf showing visible disease symptoms"
              className="absolute inset-0 h-full w-full object-cover"
            />

            <div className="absolute inset-0 bg-gradient-to-b from-[#102016]/30 via-transparent to-[#102016]/90" />

            <div className="relative z-10 flex items-center justify-between p-8">
              <span className="rounded-full border border-white/25 bg-black/20 px-4 py-2 font-mono text-[10px] uppercase tracking-[0.18em] text-white/85 backdrop-blur-md">
                Your personal plant health journal
              </span>

              <span className="rounded-full border border-white/25 bg-black/20 px-3 py-2 font-mono text-[10px] tracking-widest text-white/80 backdrop-blur-md">
                LEAFLENS
              </span>
            </div>

            <div className="relative z-10 mt-auto p-8 pb-10">
              <div className="mb-5 flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-[#b5d49b]" />
                <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-white/65">
                  A clearer view of plant health
                </span>
              </div>

              <h1 className="max-w-lg font-display text-5xl leading-[1.08] tracking-[-0.055em] text-white xl:text-6xl">
                Every leaf has a story.
                <span className="mt-1 block text-[#c1d6ad]">
                  Let's understand it.
                </span>
              </h1>

              <p className="mt-5 max-w-sm text-[15px] leading-7 text-white/70">
                Understand plant health with intelligent insights.
                Make every observation count.
              </p>
            </div>
          </section>

          <section className="flex w-full items-center justify-center">
            <div className="w-full max-w-[470px] rounded-[26px] border border-[#e8e9e3] bg-white px-6 py-8 shadow-[0_18px_60px_rgba(27,39,28,0.06)] sm:px-10 sm:py-10 lg:px-11 lg:py-11">
              <div className="mb-9 lg:hidden">
                <Logo />
              </div>

              <p className="font-mono text-[10px] font-medium uppercase tracking-[0.2em] text-[#718269]">
                Welcome back
              </p>

              <h2 className="mt-3 font-display text-[2.45rem] leading-[1.08] tracking-[-0.055em] text-[#171c27] sm:text-[2.8rem]">
                Good to see you.
              </h2>

              <p className="mt-3 text-[14px] leading-6 text-[#777e77]">
                Sign in to continue your LeafLens journey.
              </p>

              <div className="mt-7">
                {GoogleButton()}
              </div>

              {Divider()}

              {FormFields()}

              <div className="mt-7">
                {FooterLink()}
              </div>

              <div className="mt-7 border-t border-[#eff0ec] pt-5">
                <p className="text-center text-[10px] leading-5 text-[#a1a69e]">
                  LeafLens © 2026 · Plant health intelligence
                </p>
              </div>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
