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
      <div className="w-16 h-16 rounded-2xl bg-red-100 dark:bg-red-950/40 text-red-600 dark:text-red-400 flex items-center justify-center text-3xl mb-6 shadow-sm">
        ⚠️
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
          className="rounded-xl bg-primary-600 hover:bg-primary-700 text-white font-semibold text-sm px-5 py-2.5 transition-all shadow-sm active:scale-95"
        >
          إعادة المحاولة 🔄
        </button>
        <Link
          href="/"
          className="rounded-xl border border-border bg-card hover:bg-muted text-foreground font-medium text-sm px-5 py-2.5 transition-colors"
        >
          الصفحة الرئيسية
        </Link>
      </div>
    </div>
  );
}
