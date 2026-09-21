import { getLocale } from "@/lib/get-locale";
import LocaleSwitcher from "@/components/ui/locale-switcher";
import { getDictionary } from "@/i18n/get-dictionary";
import Link from "next/link";

export default async function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const locale = await getLocale();
  const dict = await getDictionary(locale);

  return (
    <div className="flex flex-1 flex-col min-h-full">
      {/* Minimal header */}
      <header className="border-b border-border bg-card">
        <div className="max-w-2xl mx-auto px-4 py-3 flex items-center justify-between">
          <Link
            href="/"
            className="text-xl font-bold text-primary-600 dark:text-primary-400"
          >
            {dict.common.appName}
          </Link>
          <div className="flex items-center gap-3">
            <LocaleSwitcher currentLocale={locale} />
            <Link
              href="/login"
              className="text-sm font-medium text-primary-600 hover:text-primary-700 dark:text-primary-400"
            >
              {dict.nav.login}
            </Link>
          </div>
        </div>
      </header>

      {/* Page content */}
      <main className="flex-1">{children}</main>
    </div>
  );
}
