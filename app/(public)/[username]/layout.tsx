import { getLocale } from "@/lib/get-locale";
import LocaleSwitcher from "@/components/ui/locale-switcher";
import { BrandMark } from "@/components/ui";
import { getDictionary } from "@/i18n/get-dictionary";
import Link from "next/link";
import { getOptionalSession } from "@/lib/auth-helpers";
import { getUserByUsername } from "@/lib/get-user";

export default async function UsernameLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;
  const user = await getUserByUsername(username);

  const locale = await getLocale();
  const dict = await getDictionary(locale);
  const session = await getOptionalSession();

  const userSettings =
    (user?.privacySettings as Record<string, unknown> | null) || {};
  const userTheme = (userSettings.theme as string) || "default";

  return (
    <div
      data-theme={userTheme !== "default" ? userTheme : undefined}
      className="relative flex min-h-screen flex-1 flex-col overflow-x-clip bg-background text-foreground transition-colors"
    >
      {/* Sticky glass navbar */}
      <header className="sticky top-0 z-40 border-b border-border/50 bg-background/70 backdrop-blur-2xl transition-colors">
        <div className="oul-hairline absolute inset-x-0 top-0 h-px" aria-hidden="true" />
        <div className="relative mx-auto flex max-w-4xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          {/* Brand */}
          <Link
            href="/"
            className="group flex select-none items-center gap-2.5"
            title={dict.common.appName}
          >
            <span className="transition-transform duration-300 ease-apple group-hover:scale-105 group-active:scale-95">
              <BrandMark size="sm" label={dict.common.appName} />
            </span>
            <span className="text-lg font-bold tracking-tight text-foreground">
              {dict.common.appName}
            </span>
          </Link>

          {/* Actions */}
          <div className="flex items-center gap-2 sm:gap-3">
            <LocaleSwitcher currentLocale={locale} />

            {session?.user ? (
              <Link
                href="/inbox"
                className="inline-flex items-center justify-center rounded-xl bg-primary-600 px-4 py-2 text-xs font-semibold text-white transition-all duration-200 ease-apple hover:bg-primary-500 active:scale-[0.97] sm:text-[13px]"
              >
                <span>{dict.nav.inbox}</span>
              </Link>
            ) : (
              <Link
                href="/register"
                className="inline-flex items-center justify-center rounded-xl bg-primary-600 px-4 py-2 text-xs font-semibold text-white transition-all duration-200 ease-apple hover:bg-primary-500 active:scale-[0.97] sm:text-[13px]"
              >
                <span>{dict.nav.register}</span>
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Page content */}
      <main className="flex flex-1 flex-col">{children}</main>

      {/* Minimal Footer */}
      <footer className="relative mt-12 border-t border-border/60 bg-card/20 transition-colors">
        <div className="oul-hairline absolute inset-x-0 top-0 h-px" aria-hidden="true" />
        <div className="mx-auto flex max-w-4xl flex-col items-center justify-between gap-4 px-4 py-6 text-[11px] text-muted-foreground sm:flex-row sm:px-6">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-foreground">
              {dict.common.appName}
            </span>
            <span className="text-border-strong">•</span>
            <span>
              © {new Date().getFullYear()} {dict.common.appName}
            </span>
          </div>

          <div className="flex items-center gap-4">
            <Link
              href="/"
              className="transition-colors hover:text-foreground"
            >
              {dict.nav.home}
            </Link>
            <span className="text-border-strong">•</span>
            <Link
              href="/login"
              className="transition-colors hover:text-foreground"
            >
              {dict.nav.login}
            </Link>
            <span className="text-border-strong">•</span>
            <Link
              href="/register"
              className="font-semibold text-primary-300 transition-colors hover:text-primary-200"
            >
              {dict.landing.getStarted}
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
