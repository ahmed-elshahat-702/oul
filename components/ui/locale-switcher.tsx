"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { localeNames, type Locale } from "@/i18n/config";

export default function LocaleSwitcher({
  currentLocale,
}: {
  currentLocale: Locale;
}) {
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  const nextLocale: Locale = currentLocale === "ar" ? "en" : "ar";

  function switchLocale() {
    startTransition(() => {
      document.cookie = `locale=${nextLocale};path=/;max-age=${60 * 60 * 24 * 365}`;
      router.refresh();
    });
  }

  return (
    <button
      onClick={switchLocale}
      disabled={isPending}
      className="text-sm px-3 py-1.5 rounded-lg border border-border hover:bg-muted transition-colors disabled:opacity-50"
      aria-label={`Switch to ${localeNames[nextLocale]}`}
    >
      {isPending ? "..." : localeNames[nextLocale]}
    </button>
  );
}
