import Link from "next/link";
import { getLocale } from "@/lib/get-locale";
import { getDictionary } from "@/i18n/get-dictionary";

export default async function NotFound() {
  const locale = await getLocale();
  const dict = await getDictionary(locale);

  return (
    <div className="min-h-[80vh] flex flex-col items-center justify-center px-4 text-center">
      <div className="relative mb-6">
        <span className="text-8xl sm:text-9xl font-black text-primary-500/20 select-none">
          404
        </span>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="text-4xl sm:text-5xl">🔍</span>
        </div>
      </div>

      <h1 className="text-2xl sm:text-3xl font-extrabold text-foreground tracking-tight mb-3">
        {locale === "ar" ? "الصفحة غير موجودة" : "Page Not Found"}
      </h1>

      <p className="text-sm sm:text-base text-muted-foreground max-w-md mx-auto mb-8 leading-relaxed">
        {locale === "ar"
          ? "عذراً، الرابط الذي تبحث عنه غير متوفر أو تم نقله أو ربما يكون اسم المستخدم غير صحيح."
          : "Sorry, the page you are looking for does not exist or may have been moved."}
      </p>

      <div className="flex flex-wrap items-center justify-center gap-3">
        <Link
          href="/"
          className="rounded-xl bg-primary-600 hover:bg-primary-700 text-white font-semibold text-sm px-6 py-2.5 shadow-sm shadow-primary-600/20 transition-all active:scale-95"
        >
          {locale === "ar" ? "العودة للرئيسية" : "Back to Home"}
        </Link>
        <Link
          href="/inbox"
          className="rounded-xl border border-border bg-card hover:bg-muted text-foreground font-medium text-sm px-6 py-2.5 transition-colors"
        >
          {dict.nav?.inbox || (locale === "ar" ? "صندوق الرسائل" : "Inbox")}
        </Link>
      </div>
    </div>
  );
}
