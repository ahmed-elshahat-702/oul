import Link from "next/link";
import { getLocale } from "@/lib/get-locale";
import { getDictionary } from "@/i18n/get-dictionary";

export default async function NotFound() {
  const locale = await getLocale();
  const dict = await getDictionary(locale);
  const isAr = locale === "ar";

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
        {/* Signal illustration */}
        <div className="relative mx-auto mb-8 h-32 w-32">
          <span className="oul-signal inset-0" />
          <span className="oul-signal inset-0" />
          <span className="oul-signal inset-0" />
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="flex h-20 w-20 items-center justify-center rounded-2xl border border-border/70 bg-card/80 shadow-oul backdrop-blur-md">
              <svg
                className="h-8 w-8 text-subtle-foreground"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.4"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                <path d="M9 9h6M9 13h3" />
              </svg>
            </div>
          </div>
        </div>

        <p className="font-mono text-[11px] text-primary-300">404</p>
        <h1 className="mt-3 text-balance text-[clamp(2rem,5vw,2.8rem)] font-bold leading-tight tracking-[-0.02em]">
          {isAr ? "الرسالة ضاعت في الطريق" : "This message never arrived"}
        </h1>
        <p className="mx-auto mt-4 max-w-sm text-pretty text-[13px] leading-relaxed text-muted-foreground">
          {isAr
            ? "الرابط الذي تبحث عنه غير موجود، أو تم نقله، أو أن اسم المستخدم غير صحيح."
            : "The link you followed doesn't exist, moved, or the username is incorrect."}
        </p>

        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link
            href="/"
            className="sheen inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary-600 px-6 py-3 text-sm font-semibold text-white transition-all duration-200 ease-apple hover:bg-primary-500 active:scale-[0.98] sm:w-auto"
          >
            {isAr ? "العودة للرئيسية" : "Back home"}
            <svg
              className="h-4 w-4 rtl:rotate-180"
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
          </Link>
          <Link
            href="/inbox"
            className="inline-flex w-full items-center justify-center rounded-xl border border-border bg-card/50 px-6 py-3 text-sm font-medium text-foreground transition-colors hover:bg-muted/60 sm:w-auto"
          >
            {dict.nav?.inbox || (isAr ? "صندوق الرسائل" : "Inbox")}
          </Link>
        </div>

        <p className="mt-10 font-mono text-[10px] text-subtle-foreground">
          {isAr ? "هل تملك رابطاً خاصاً؟" : "Have a private link?"} {" "}
          <Link href="/login" className="text-primary-300 hover:text-primary-200">
            {dict.nav.login}
          </Link>
        </p>
      </div>
    </div>
  );
}
