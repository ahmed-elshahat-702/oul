"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import LocaleSwitcher from "./ui/locale-switcher";
import { signOutAction } from "@/actions/users";
import { Dictionary } from "@/i18n/get-dictionary";
import { AppSession } from "@/auth";

const DashboardHeader = ({
  dict,
  locale,
  username,
  session,
}: {
  dict: Dictionary;
  locale: "ar" | "en";
  username: string | null;
  session: AppSession;
}) => {
  const pathname = usePathname();

  const links = [
    { href: "/inbox", label: dict.nav.inbox },
    { href: "/analytics", label: dict.nav.analytics },
    { href: "/settings", label: dict.nav.settings },
  ];

  return (
    <header className="border-b border-border bg-card sticky top-0 z-10">
      <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-6">
          <Link href="/" className="flex items-center gap-1.5">
            <Image
              src="/logo-light.png"
              alt="Logo"
              width={40}
              height={40}
              className="dark:hidden"
              priority
            />
            <Image
              src="/logo-dark.svg"
              alt="Logo"
              width={40}
              height={40}
              className="hidden dark:block"
              priority
            />
            <span className="text-xl font-bold text-primary-600 dark:text-primary-400 hidden sm:block">
              {dict.common.appName}
            </span>
          </Link>
          <nav className="hidden sm:flex items-center gap-4">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={`text-sm font-medium transition-colors ${pathname === link.href ? "text-foreground" : "text-muted-foreground hover:text-foreground"}`}
              >
                {link.label}
              </Link>
            ))}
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
  );
};

export default DashboardHeader;
