"use client";

import { useEffect } from "react";
import Link from "next/link";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[App Error Boundary]:", error);
  }, [error]);

  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center px-4 text-center">
      <div className="w-12 h-12 rounded-lg bg-destructive/10 text-destructive flex items-center justify-center mb-6">
        <svg
          className="w-6 h-6"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="10" />
          <line x1="12" y1="8" x2="12" y2="12" />
          <line x1="12" y1="16" x2="12.01" y2="16" />
        </svg>
      </div>

      <h2 className="text-2xl font-bold text-foreground mb-2">
        حدث خطأ غير متوقع
      </h2>

      <p className="text-sm text-muted-foreground max-w-md mx-auto mb-6 leading-relaxed">
        نعتذر عن هذا الخطأ المؤقت. تم تسجيل المشكلة ويمكنك إعادة المحاولة مجدداً أو العودة للصفحة الرئيسية.
      </p>

      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => reset()}
          className="rounded-md bg-primary-600 hover:bg-primary-700 text-white font-semibold text-sm px-5 py-2.5 transition-colors cursor-pointer"
        >
          إعادة المحاولة
        </button>
        <Link
          href="/"
          className="rounded-md border border-border bg-card hover:bg-muted text-foreground font-medium text-sm px-5 py-2.5 transition-colors"
        >
          الصفحة الرئيسية
        </Link>
      </div>
    </div>
  );
}
