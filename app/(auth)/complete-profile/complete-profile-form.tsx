"use client";

import { useActionState, useState, useEffect, useRef } from "react";
import {
  completeUsername,
  checkUsernameAvailable,
  type AuthState,
} from "@/actions/users";
import type { Dictionary } from "@/i18n/get-dictionary";
import { Badge, Button, Input, Label } from "@/components/ui";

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
    <div className="space-y-7">
      {/* Header block */}
      <header>
        <div className="flex items-center gap-2">
          <span className="h-1.5 w-1.5 rounded-full bg-primary-400" />
          <span className="text-[12px] font-medium text-primary-300">
            {dict.common.appName}
          </span>
        </div>
        <h1 className="mt-3 text-[30px] font-bold leading-tight tracking-[-0.025em] text-foreground sm:text-[34px]">
          {dict.auth.completeProfileTitle}
        </h1>
        <p className="mt-2.5 max-w-sm text-pretty text-[13px] leading-relaxed text-muted-foreground">
          {dict.auth.completeProfileDescription}
        </p>
      </header>

      <form action={formAction} className="space-y-5">
        <div className="space-y-1.5">
          <Label htmlFor="username">{dict.auth.chooseUsername}</Label>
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
              dir="ltr"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="ahmed_123"
              className="ps-9"
            />
          </div>

          {/* Availability feedback */}
          <div className="min-h-6 pt-0.5" aria-live="polite">
            {availability === "checking" && (
              <Badge variant="neutral">
                <svg
                  className="h-3 w-3 animate-spin"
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
              </Badge>
            )}
            {availability === "available" && (
              <Badge variant="success">
                <svg
                  className="h-3 w-3"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M20 6 9 17l-5-5" />
                </svg>
                {dict.auth.usernameAvailable}
              </Badge>
            )}
            {availability === "taken" && (
              <Badge variant="danger">
                <svg
                  className="h-3 w-3"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M18 6 6 18" />
                  <path d="m6 6 12 12" />
                </svg>
                {dict.auth.usernameTaken}
              </Badge>
            )}
            {availability === "invalid" && (
              <Badge variant="danger">
                <svg
                  className="h-3 w-3"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M18 6 6 18" />
                  <path d="m6 6 12 12" />
                </svg>
                {dict.auth.usernameInvalid}
              </Badge>
            )}
            {availability === "idle" && (
              <p className="text-xs leading-relaxed text-muted-foreground">
                {dict.auth.usernameInvalid}
              </p>
            )}
          </div>
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="flex items-start gap-3 rounded-xl border border-destructive/25 bg-destructive/10 px-4 py-3 text-start text-sm text-destructive"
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
          disabled={
            isPending || availability === "taken" || availability === "invalid"
          }
          className="w-full"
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
            dict.auth.continueButton
          )}
        </Button>
      </form>
    </div>
  );
}
