"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { registerUser, signInWithGoogle, type AuthState } from "@/actions/users";
import { authClient } from "@/lib/auth/client";
import type { Dictionary } from "@/i18n/get-dictionary";
import { toast } from "@/components/ui/toast";
import { Button, Input, Label } from "@/components/ui";

function GoogleMark() {
  return (
    <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 01-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"
        fill="#4285F4"
      />
      <path
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
        fill="#34A853"
      />
      <path
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
        fill="#FBBC05"
      />
      <path
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
        fill="#EA4335"
      />
    </svg>
  );
}

const fieldIcon =
  "pointer-events-none absolute inset-y-0 inset-s-3.5 z-10 flex items-center text-subtle-foreground";

export default function RegisterForm({ dict }: { dict: Dictionary }) {
  const [state, formAction, isPending] = useActionState<AuthState, FormData>(
    registerUser,
    null,
  );
  const [showPassword, setShowPassword] = useState(false);

  const errorMessage = state?.error
    ? dict.auth[state.error as keyof typeof dict.auth] || dict.auth.registerError
    : null;

  const lastShownErrorRef = useRef<string | null>(null);
  useEffect(() => {
    if (errorMessage && errorMessage !== lastShownErrorRef.current) {
      lastShownErrorRef.current = errorMessage;
      toast.error(errorMessage);
    }
  }, [errorMessage]);

  const handleGoogleSignIn = async () => {
    try {
      await authClient.signIn.social({
        provider: "google",
        callbackURL: "/inbox",
      });
    } catch {
      await signInWithGoogle();
    }
  };

  return (
    <div className="space-y-5">
      {/* Registration form */}
      <form action={formAction} className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="username">{dict.auth.username}</Label>
          <div className="relative">
            <span className="pointer-events-none absolute inset-y-0 inset-s-3.5 z-10 flex items-center font-mono text-sm text-primary-300">
              @
            </span>
            <Input
              id="username"
              name="username"
              type="text"
              required
              autoComplete="username"
              pattern="^[a-zA-Z0-9_]{3,20}$"
              placeholder="ahmed_123"
              dir="ltr"
              className="ps-9"
            />
          </div>
          <p className="text-[10px] leading-relaxed text-muted-foreground">
            {dict.auth.usernameInvalid}
          </p>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="email">{dict.auth.email}</Label>
          <div className="relative">
            <span className={fieldIcon}>
              <svg
                className="h-4 w-4"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <rect width="20" height="16" x="2" y="4" rx="3" />
                <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
              </svg>
            </span>
            <Input
              id="email"
              name="email"
              type="email"
              required
              autoComplete="email"
              dir="ltr"
              placeholder="you@example.com"
              className="ps-10"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <Label htmlFor="password" className="mb-0">
              {dict.auth.password}
            </Label>
            <span className="text-[10px] text-subtle-foreground">
              {dict.auth.passwordMin}
            </span>
          </div>
          <div className="relative">
            <span className={fieldIcon}>
              <svg
                className="h-4 w-4"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <rect x="3" y="11" width="18" height="11" rx="2" />
                <path d="M7 11V7a5 5 0 0 1 10 0v4" />
              </svg>
            </span>
            <Input
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              required
              minLength={8}
              autoComplete="new-password"
              className="ps-10 pe-12"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={
                showPassword
                  ? dict.auth.password + " — hide"
                  : dict.auth.password + " — show"
              }
              className="absolute inset-y-0 inset-e-1 z-10 my-auto flex h-10 w-10 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted/60 hover:text-foreground cursor-pointer"
            >
              {showPassword ? (
                <svg
                  className="h-4 w-4"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" />
                  <path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68" />
                  <path d="M6.61 6.61A13.5 13.5 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61" />
                  <line x1="2" y1="2" x2="22" y2="22" />
                </svg>
              ) : (
                <svg
                  className="h-4 w-4"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
                  <circle cx="12" cy="12" r="3" />
                </svg>
              )}
            </button>
          </div>
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="anim-slide-up flex items-start gap-3 rounded-xl border border-destructive/25 bg-destructive/10 px-4 py-3 text-start text-[13px] text-destructive"
          >
            <svg
              className="mt-0.5 h-4 w-4 shrink-0"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="10" />
              <path d="M12 8v4" />
              <path d="M12 16h.01" />
            </svg>
            <span className="leading-relaxed">{errorMessage}</span>
          </div>
        )}

        <Button
          type="submit"
          size="lg"
          disabled={isPending}
          className="sheen group w-full"
        >
          {isPending ? (
            <>
              <svg
                className="h-4 w-4 animate-spin"
                viewBox="0 0 24 24"
                fill="none"
                aria-hidden="true"
              >
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                />
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 0 1 8-8v4a4 4 0 0 0-4 4H4z"
                />
              </svg>
              {dict.common.loading}
            </>
          ) : (
            <>
              {dict.auth.signUpButton}
              <svg
                className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 rtl:rotate-180 rtl:group-hover:-translate-x-0.5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M5 12h14" />
                <path d="m12 5 7 7-7 7" />
              </svg>
            </>
          )}
        </Button>
      </form>

      {/* Divider */}
      <div className="flex items-center gap-3" aria-hidden="true">
        <span className="h-px flex-1 bg-border/70" />
        <span className="text-[11px] font-medium text-subtle-foreground">
          {dict.common.or}
        </span>
        <span className="h-px flex-1 bg-border/70" />
      </div>

      {/* Google sign-in */}
      <Button
        type="button"
        variant="outline"
        size="lg"
        onClick={handleGoogleSignIn}
        className="w-full bg-card/60"
      >
        <GoogleMark />
        {dict.auth.loginWithGoogle}
      </Button>

      {/* Footer link */}
      <p className="text-center text-[13px] text-muted-foreground">
        {dict.auth.hasAccount}{" "}
        <Link
          href="/login"
          className="link-draw font-semibold text-primary-300 transition-colors hover:text-primary-200"
        >
          {dict.auth.signInButton}
        </Link>
      </p>
    </div>
  );
}
