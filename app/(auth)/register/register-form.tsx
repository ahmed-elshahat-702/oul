"use client";

import { useActionState, useEffect, useRef } from "react";
import Link from "next/link";
import { registerUser, signInWithGoogle, type AuthState } from "@/actions/users";
import { authClient } from "@/lib/auth/client";
import type { Dictionary } from "@/i18n/get-dictionary";
import { toast } from "@/components/ui/toast";

export default function RegisterForm({ dict }: { dict: Dictionary }) {
  const [state, formAction, isPending] = useActionState<AuthState, FormData>(
    registerUser,
    null,
  );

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
    <div className="space-y-6">
      <div className="text-center">
        <h1 className="text-2xl font-bold">{dict.auth.registerTitle}</h1>
      </div>

      {/* Google sign-in */}
      <button
        type="button"
        onClick={handleGoogleSignIn}
        className="w-full flex items-center justify-center gap-3 rounded-md border border-border bg-background px-4 py-2.5 text-sm font-medium hover:bg-muted transition-colors cursor-pointer"
      >
        <svg className="h-5 w-5" viewBox="0 0 24 24">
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
        {dict.auth.loginWithGoogle}
      </button>

      {/* Divider */}
      <div className="relative">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-t border-border" />
        </div>
        <div className="relative flex justify-center text-xs uppercase">
          <span className="bg-card px-2 text-muted-foreground">
            {dict.common.or}
          </span>
        </div>
      </div>

      {/* Registration form */}
      <form action={formAction} className="space-y-4">
        {errorMessage && (
          <div className="rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 p-3 text-sm text-red-600 dark:text-red-400">
            {errorMessage}
          </div>
        )}

        <div>
          <label
            htmlFor="username"
            className="block text-sm font-medium mb-1.5"
          >
            {dict.auth.username}
          </label>
          <input
            id="username"
            name="username"
            type="text"
            required
            autoComplete="username"
            pattern="^[a-zA-Z0-9_]{3,20}$"
            placeholder="ahmed_123"
            dir="ltr"
            className="w-full rounded-md border border-input bg-background px-4 py-2.5 text-sm placeholder:text-muted-foreground focus:ring-2 focus:ring-ring focus:border-transparent"
          />
          <p className="mt-1 text-xs text-muted-foreground">
            {dict.auth.usernameInvalid}
          </p>
        </div>

        <div>
          <label htmlFor="email" className="block text-sm font-medium mb-1.5">
            {dict.auth.email}
          </label>
          <input
            id="email"
            name="email"
            type="email"
            required
            autoComplete="email"
            dir="ltr"
            className="w-full rounded-md border border-input bg-background px-4 py-2.5 text-sm placeholder:text-muted-foreground focus:ring-2 focus:ring-ring focus:border-transparent"
          />
        </div>

        <div>
          <label
            htmlFor="password"
            className="block text-sm font-medium mb-1.5"
          >
            {dict.auth.password}
          </label>
          <input
            id="password"
            name="password"
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            className="w-full rounded-md border border-input bg-background px-4 py-2.5 text-sm placeholder:text-muted-foreground focus:ring-2 focus:ring-ring focus:border-transparent"
          />
          <p className="mt-1 text-xs text-muted-foreground">
            {dict.auth.passwordMin}
          </p>
        </div>

        <button
          type="submit"
          disabled={isPending}
          className="w-full rounded-md bg-primary-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-primary-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isPending ? dict.common.loading : dict.auth.signUpButton}
        </button>
      </form>

      {/* Link to login */}
      <p className="text-center text-sm text-muted-foreground">
        {dict.auth.hasAccount}{" "}
        <Link
          href="/login"
          className="font-medium text-primary-600 hover:text-primary-700 dark:text-primary-400"
        >
          {dict.auth.signInButton}
        </Link>
      </p>
    </div>
  );
}
