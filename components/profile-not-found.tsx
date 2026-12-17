import Link from "next/link";
import { getLocale } from "@/lib/get-locale";
import { getDictionary } from "@/i18n/get-dictionary";

export default async function ProfileNotFound() {
  const locale = await getLocale();
  const dict = await getDictionary(locale);
  const isAr = locale === "ar";

  return (
    <div className="relative flex min-h-[72vh] items-center justify-center px-4 py-16">
      <div className="page-enter relative w-full max-w-md text-center">
        <div className="relative mx-auto mb-6 h-24 w-24">
          <span className="oul-signal inset-0" />
          <span className="oul-signal inset-0" />
          <div className="relative flex h-24 w-24 items-center justify-center rounded-full border border-border/70 bg-card/80 text-3xl font-semibold text-muted-foreground shadow-oul backdrop-blur-md">
            ?
          </div>
        </div>

        <p className="font-mono text-[11px] text-primary-300">404</p>
        <h1 className="mt-2 text-balance text-2xl font-bold tracking-tight sm:text-3xl">
          {isAr ? "هذا الملف غير موجود" : "This profile doesn't exist"}
        </h1>
        <p className="mx-auto mt-3 max-w-xs text-pretty text-[12px] leading-relaxed text-muted-foreground">
          {isAr
            ? "قد يكون اسم المستخدم غير صحيح أو تم تغييره. جرّب البحث عن الرابط الصحيح."
            : "The username may be incorrect or may have changed. Check the link you were given."}
        </p>

        <div className="mt-7 flex flex-col items-center justify-center gap-2.5 sm:flex-row">
          <Link
            href="/"
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary-600 px-5 py-2.5 text-[13px] font-semibold text-white transition-all duration-200 ease-apple hover:bg-primary-500 active:scale-[0.98] sm:w-auto"
          >
            {isAr ? "العودة للرئيسية" : "Back home"}
          </Link>
          <Link
            href="/register"
            className="inline-flex w-full items-center justify-center rounded-xl border border-border bg-card/50 px-5 py-2.5 text-[13px] font-medium text-foreground transition-colors hover:bg-muted/60 sm:w-auto"
          >
            {dict.nav.register}
          </Link>
        </div>
      </div>
    </div>
  );
}
