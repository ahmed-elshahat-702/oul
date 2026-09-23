import { getLocale } from "@/lib/get-locale";
import { getDictionary } from "@/i18n/get-dictionary";
import { requireCompleteProfile } from "@/lib/auth-helpers";
import { signOutAction } from "@/actions/users";
import LocaleSwitcher from "@/components/ui/locale-switcher";
import Link from "next/link";
import Image from "next/image";
import AutoPushPrompt from "@/components/auto-push-prompt";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await requireCompleteProfile();
  const locale = await getLocale();
  const dict = await getDictionary(locale);

  const username = (session.user as { username?: string | null }).username;

  return (
    <div className="flex flex-1 flex-col min-h-full">
      {/* Top nav */}
      <header className="border-b border-border bg-card sticky top-0 z-10">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-6">
            <Link
              href="/"
              className="text-xl font-bold text-primary-600 dark:text-primary-400"
            >
              {dict.common.appName}
            </Link>
            <nav className="hidden sm:flex items-center gap-4">
              <Link
                href="/inbox"
                className="text-sm font-medium text-foreground hover:text-primary-600 transition-colors"
              >
                {dict.nav.inbox}
              </Link>
              <Link
                href="/analytics"
                className="text-sm font-medium text-muted-foreground hover:text-primary-600 transition-colors"
              >
                {dict.nav.analytics}
              </Link>
              <Link
                href="/settings"
                className="text-sm font-medium text-muted-foreground hover:text-primary-600 transition-colors"
              >
                {dict.nav.settings}
              </Link>
            </nav>
          </div>

          <div className="flex items-center gap-3">
            <LocaleSwitcher currentLocale={locale} />

            {/* User info */}
            <div className="flex items-center gap-2">
              {session.user.avatarUrl ? (
                <Image
                  src={session.user.avatarUrl}
                  alt={username || ""}
                  width={28}
                  height={28}
                  className="w-7 h-7 rounded-full object-cover border border-border shrink-0"
                  referrerPolicy="no-referrer"
                />
              ) : null}
              <span className="text-sm text-muted-foreground hidden sm:inline">
                @{username}
              </span>
            </div>

            {/* Sign out */}
            <form action={signOutAction}>
              <button
                type="submit"
                className="text-sm text-muted-foreground hover:text-red-500 transition-colors"
              >
                {dict.nav.logout}
              </button>
            </form>
          </div>
        </div>

        {/* Mobile nav */}
        <div className="sm:hidden border-t border-border">
          <div className="flex items-center justify-around py-2">
            <Link
              href="/inbox"
              className="text-sm font-medium text-foreground hover:text-primary-600 px-3 py-1"
            >
              {dict.nav.inbox}
            </Link>
            <Link
              href="/analytics"
              className="text-sm font-medium text-muted-foreground hover:text-primary-600 px-3 py-1"
            >
              {dict.nav.analytics}
            </Link>
            <Link
              href="/settings"
              className="text-sm font-medium text-muted-foreground hover:text-primary-600 px-3 py-1"
            >
              {dict.nav.settings}
            </Link>
          </div>
        </div>
      </header>

      {/* Page content */}
      <main className="flex-1 max-w-4xl mx-auto w-full px-4 py-6">
        <AutoPushPrompt dict={dict} />
        {children}
      </main>
    </div>
  );
}
