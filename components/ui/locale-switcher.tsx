"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { localeNames, locales, type Locale } from "@/i18n/config";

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
    <div
      className="inline-flex items-center gap-0.5 rounded-lg border border-border/70 bg-muted/40 p-0.5"
      role="group"
      aria-label={`Switch to ${localeNames[nextLocale]}`}
    >
      {locales.map((loc) => {
        const isActive = loc === currentLocale;

        return (
          <button
            key={loc}
            type="button"
            onClick={() => {
              if (!isActive) switchLocale();
            }}
            disabled={isPending}
            aria-pressed={isActive}
            aria-label={localeNames[loc]}
            className={`inline-flex min-h-11 min-w-10 items-center justify-center rounded-md px-2 text-[11px] font-semibold transition-all duration-200 ease-apple active:scale-[0.97] disabled:opacity-60 sm:min-h-0 sm:min-w-8 sm:py-1 ${
              isActive
                ? "bg-primary-600 text-white shadow-oul-sm"
                : "text-muted-foreground hover:bg-muted/70 hover:text-foreground"
            }`}
          >
            {loc}
          </button>
        );
      })}
    </div>
  );
}
