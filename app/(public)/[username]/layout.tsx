import { getLocale } from "@/lib/get-locale";
import LocaleSwitcher from "@/components/ui/locale-switcher";
import { getDictionary } from "@/i18n/get-dictionary";
import Link from "next/link";
import Image from "next/image";
import { getOptionalSession } from "@/lib/auth-helpers";
import { getUserByUsername } from "@/lib/get-user";
import { notFound } from "next/navigation";

export default async function UsernameLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;
  const user = await getUserByUsername(username);

  if (!user) {
    notFound();
  }

  const locale = await getLocale();
  const dict = await getDictionary(locale);
  const session = await getOptionalSession();

  const userSettings =
    (user.privacySettings as Record<string, unknown> | null) || {};
  const userTheme = (userSettings.theme as string) || "default";

  return (
    <div
      data-theme={userTheme !== "default" ? userTheme : undefined}
      className="relative flex flex-1 flex-col min-h-screen overflow-hidden bg-background text-foreground transition-colors"
    >
      {/* Top Navbar */}
      <header className="border-b border-border bg-background sticky top-0 z-40 transition-colors">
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
                className="theme-logo-light w-full h-full object-contain dark:hidden"
                priority
              />
              <Image
                src="/logo-dark.svg"
                alt={dict.common.appName}
                width={32}
                height={32}
                className="theme-logo-dark w-full h-full object-contain hidden dark:block"
                priority
              />
            </div>
            <span className="text-xl font-black text-primary-600 dark:text-primary-400 tracking-tight transition-colors">
              {dict.common.appName}
            </span>
          </Link>

          {/* Quick Nav Links & Actions */}
          <div className="flex items-center gap-2 sm:gap-3">
            <LocaleSwitcher currentLocale={locale} />

            {session?.user ? (
              <Link
                href="/inbox"
                className="inline-flex items-center justify-center text-xs sm:text-sm font-bold bg-primary-600 hover:bg-primary-700 text-white px-3.5 sm:px-4 py-1.5 rounded-md transition-colors"
              >
                <span>{dict.nav.inbox}</span>
              </Link>
            ) : (
              <Link
                href="/register"
                className="inline-flex items-center justify-center text-xs sm:text-sm font-bold bg-primary-600 hover:bg-primary-700 text-white px-3.5 sm:px-4 py-1.5 rounded-md transition-colors"
              >
                <span>{dict.nav.register}</span>
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Page content */}
      <main className="flex-1 flex flex-col">{children}</main>

      {/* Minimal Footer */}
      <footer className="border-t border-border bg-background py-6 mt-12 transition-colors">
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
            <Link href="/" className="hover:text-foreground transition-colors">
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
              className="font-semibold text-primary-600 dark:text-primary-400 hover:underline transition-colors"
            >
              {dict.landing.getStarted}
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
