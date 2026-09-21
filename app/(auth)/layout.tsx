import { getLocale } from "@/lib/get-locale";
import { getDictionary } from "@/i18n/get-dictionary";
import LocaleSwitcher from "@/components/ui/locale-switcher";
import Link from "next/link";

export default async function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const locale = await getLocale();
  const dict = await getDictionary(locale);

  return (
    <div className="flex flex-1 flex-col items-center justify-center bg-gradient-to-br from-primary-50 via-white to-primary-100 dark:from-primary-950/30 dark:via-zinc-950 dark:to-zinc-900 px-4 py-8">
      {/* Top bar with logo and locale switcher */}
      <div className="absolute top-4 inset-x-4 flex items-center justify-between">
        <Link
          href="/"
          className="text-xl font-bold text-primary-600 dark:text-primary-400"
        >
          {dict.common.appName}
        </Link>
        <LocaleSwitcher currentLocale={locale} />
      </div>

      {/* Auth card */}
      <div className="w-full max-w-md">
        <div className="bg-card text-card-foreground rounded-2xl border border-border shadow-lg p-8">
          {children}
        </div>
      </div>
    </div>
  );
}
