import { getLocale } from "@/lib/get-locale";
import LocaleSwitcher from "@/components/ui/locale-switcher";
import { getDictionary } from "@/i18n/get-dictionary";
import Link from "next/link";
import Image from "next/image";

export default async function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const locale = await getLocale();
  const dict = await getDictionary(locale);

  return (
    <div className="relative flex flex-1 flex-col min-h-full overflow-hidden bg-background text-foreground">
      {/* Ambient background glows */}
      <div
        className="pointer-events-none absolute -top-40 inset-s-1/2 -translate-x-1/2 w-160 h-100 bg-linear-to-b from-primary-500/15 via-purple-600/10 to-transparent rounded-full blur-3xl -z-10"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute top-1/3 -inset-e-20 w-96 h-96 bg-pink-500/10 dark:bg-pink-500/5 rounded-full blur-3xl -z-10"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute bottom-1/4 -inset-s-20 w-96 h-96 bg-indigo-500/10 dark:bg-indigo-500/5 rounded-full blur-3xl -z-10"
        aria-hidden="true"
      />

      {/* Top Navbar */}
      <header className="border-b border-border/60 bg-card/80 backdrop-blur-xl sticky top-0 z-40 shadow-2xs transition-all">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between">
          {/* Brand Logo */}
          <Link
            href="/"
            className="flex items-center gap-2.5 group select-none"
            title={dict.common.appName}
          >
            <div className="relative w-8 h-8 shrink-0 transition-transform duration-200 group-hover:scale-105 active:scale-95">
              <Image
                src="/logo-light.png"
                alt={dict.common.appName}
                width={32}
                height={32}
                className="w-full h-full object-contain dark:hidden"
                priority
              />
              <Image
                src="/logo-dark.svg"
                alt={dict.common.appName}
                width={32}
                height={32}
                className="w-full h-full object-contain hidden dark:block"
                priority
              />
            </div>
            <span className="text-xl font-black bg-linear-to-r from-primary-600 via-purple-600 to-pink-600 dark:from-primary-400 dark:via-purple-400 dark:to-pink-400 bg-clip-text text-transparent tracking-tight">
              {dict.common.appName}
            </span>
          </Link>

          {/* Quick Nav Links & Actions */}
          <div className="flex items-center gap-2 sm:gap-3">
            <LocaleSwitcher currentLocale={locale} />

            <Link
              href="/login"
              className="text-xs sm:text-sm font-semibold px-3 py-1.5 rounded-xl text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors"
            >
              {dict.nav.login}
            </Link>

            <Link
              href="/register"
              className="inline-flex items-center justify-center text-xs sm:text-sm font-bold bg-linear-to-r from-primary-600 via-purple-600 to-pink-600 hover:from-primary-700 hover:via-purple-700 hover:to-pink-700 text-white px-3.5 sm:px-4 py-1.5 rounded-xl shadow-xs hover:shadow-md hover:shadow-primary-600/25 active:scale-95 transition-all duration-200"
            >
              <span>{dict.nav.register}</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Page content */}
      <main className="flex-1 flex flex-col">{children}</main>

      {/* Minimal Footer */}
      <footer className="border-t border-border/60 bg-card/60 backdrop-blur-md py-6 mt-12">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-muted-foreground">
          <div className="flex items-center gap-2">
            <span className="font-bold text-foreground">
              {dict.common.appName}
            </span>
            <span>•</span>
            <span>
              © {new Date().getFullYear()} {dict.common.appName}
            </span>
          </div>

          <div className="flex items-center gap-4">
            <Link
              href="/"
              className="hover:text-foreground transition-colors"
            >
              {dict.nav.home}
            </Link>
            <span>•</span>
            <Link
              href="/login"
              className="hover:text-foreground transition-colors"
            >
              {dict.nav.login}
            </Link>
            <span>•</span>
            <Link
              href="/register"
              className="font-semibold text-primary-600 dark:text-primary-400 hover:underline"
            >
              {dict.landing.getStarted}
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
