"use client";

import { useEffect, useSyncExternalStore } from "react";
import Link from "next/link";
import { Button } from "@/components/ui";

const emptySubscribe = () => () => {};

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const locale = useSyncExternalStore(
    emptySubscribe,
    () => document.documentElement.lang,
    () => "ar",
  );
  const isAr = locale === "ar";

  useEffect(() => {
    console.error("[App Error Boundary]:", error);
  }, [error]);

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-background px-4 py-16 text-foreground">
      {/* Atmosphere */}
      <div
        className="pointer-events-none absolute inset-0 -z-10"
        aria-hidden="true"
      >
        <div className="oul-aurora opacity-70" />
        <div className="absolute inset-0 oul-grid opacity-30" />
      </div>

      <div className="page-enter relative w-full max-w-lg text-center">
        <div className="relative mx-auto mb-8 h-28 w-28">
          <div
            className="absolute inset-0 rounded-full bg-destructive/20 blur-2xl"
            aria-hidden="true"
          />
          <div className="relative flex h-28 w-28 items-center justify-center rounded-2xl border border-destructive/25 bg-card/80 shadow-oul backdrop-blur-md">
            <svg
              className="h-10 w-10 text-destructive"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M12 3v9" />
              <circle cx="12" cy="17.5" r="1" fill="currentColor" stroke="none" />
              <circle cx="12" cy="12" r="9" />
            </svg>
          </div>
        </div>

        <p className="font-mono text-[11px] text-destructive">
          {error.digest ? `ERR · ${error.digest.slice(0, 8)}` : "ERR · 500"}
        </p>
        <h1 className="mt-3 text-balance text-[clamp(2rem,5vw,2.8rem)] font-bold leading-tight tracking-[-0.02em]">
          {isAr ? "انقطع الإرسال" : "Something went wrong"}
        </h1>
        <p className="mx-auto mt-4 max-w-sm text-pretty text-[13px] leading-relaxed text-muted-foreground">
          {isAr
            ? "حدث خطأ مؤقت أثناء تحميل هذه المساحة. جرّب مرة أخرى — عادةً يزول من تلقاء نفسه."
            : "A temporary error occurred while loading this page. Try again; it usually resolves on its own."}
        </p>

        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Button
            type="button"
            size="lg"
            onClick={() => reset()}
            className="w-full sm:w-auto"
          >
            {isAr ? "إعادة المحاولة" : "Try again"}
            <svg
              className="h-4 w-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M21 12a9 9 0 1 1-2.64-6.36" />
              <polyline points="21 3 21 9 15 9" />
            </svg>
          </Button>
          <Link
            href="/"
            className="inline-flex w-full items-center justify-center rounded-xl border border-border bg-card/50 px-6 py-3 text-sm font-medium text-foreground transition-colors hover:bg-muted/60 sm:w-auto"
          >
            {isAr ? "الصفحة الرئيسية" : "Home"}
          </Link>
        </div>
      </div>
    </div>
  );
}
