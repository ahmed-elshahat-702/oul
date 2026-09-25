"use client";

import { useActionState, useState, useEffect, useRef } from "react";
import {
  completeUsername,
  checkUsernameAvailable,
  type AuthState,
} from "@/actions/users";
import type { Dictionary } from "@/i18n/get-dictionary";

export default function CompleteProfileForm({ dict }: { dict: Dictionary }) {
  const [state, formAction, isPending] = useActionState<AuthState, FormData>(
    completeUsername,
    null,
  );
  const [username, setUsername] = useState("");
  const [availability, setAvailability] = useState<
    "idle" | "checking" | "available" | "taken" | "invalid"
  >("idle");
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Debounced username availability check
  useEffect(() => {
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }

    debounceRef.current = setTimeout(async () => {
      if (!username || username.length < 3) {
        setAvailability("idle");
        return;
      }

      if (!/^[a-zA-Z0-9_]{3,20}$/.test(username)) {
        setAvailability("invalid");
        return;
      }

      setAvailability("checking");
      const result = await checkUsernameAvailable(username);
      setAvailability(result.available ? "available" : "taken");
    }, 500);

    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
    };
  }, [username]);

  const errorMessage = state?.error
    ? dict.auth[state.error as keyof typeof dict.auth] || dict.common.error
    : null;

  return (
    <div className="space-y-6">
      <div className="text-center">
        <h1 className="text-2xl font-bold">
          {dict.auth.completeProfileTitle}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {dict.auth.completeProfileDescription}
        </p>
      </div>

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
            {dict.auth.chooseUsername}
          </label>
          <input
            id="username"
            name="username"
            type="text"
            required
            autoComplete="username"
            pattern="^[a-zA-Z0-9_]{3,20}$"
            dir="ltr"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className="w-full rounded-md border border-input bg-background px-4 py-2.5 text-sm placeholder:text-muted-foreground focus:ring-2 focus:ring-ring focus:border-transparent"
            placeholder="ahmed_123"
          />

          {/* Availability feedback */}
          <div className="mt-1.5 text-xs">
            {availability === "checking" && (
              <span className="text-muted-foreground">
                {dict.common.loading}
              </span>
            )}
            {availability === "available" && (
              <span className="text-green-600 dark:text-green-400">
                {dict.auth.usernameAvailable}
              </span>
            )}
            {availability === "taken" && (
              <span className="text-red-600 dark:text-red-400">
                {dict.auth.usernameTaken}
              </span>
            )}
            {availability === "invalid" && (
              <span className="text-red-600 dark:text-red-400">
                {dict.auth.usernameInvalid}
              </span>
            )}
            {availability === "idle" && (
              <span className="text-muted-foreground">
                {dict.auth.usernameInvalid}
              </span>
            )}
          </div>
        </div>

        <button
          type="submit"
          disabled={
            isPending || availability === "taken" || availability === "invalid"
          }
          className="w-full rounded-md bg-primary-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-primary-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isPending ? dict.common.loading : dict.auth.continueButton}
        </button>
      </form>
    </div>
  );
}
