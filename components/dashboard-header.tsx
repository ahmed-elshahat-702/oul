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

  const navItems = [
    {
      href: "/inbox",
      label: dict.nav.inbox,
      icon: (isActive: boolean) => (
        <svg
          className="w-5 h-5 transition-transform duration-200"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={isActive ? "2.3" : "1.8"}
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <rect width="20" height="16" x="2" y="4" rx="2" />
          <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
        </svg>
      ),
    },
    {
      href: "/analytics",
      label: dict.nav.analytics,
      icon: (isActive: boolean) => (
        <svg
          className="w-5 h-5 transition-transform duration-200"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={isActive ? "2.3" : "1.8"}
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M3 3v18h18" />
          <path d="m19 9-5 5-4-4-3 3" />
        </svg>
      ),
    },
    {
      href: "/settings",
      label: dict.nav.settings,
      icon: (isActive: boolean) => (
        <svg
          className="w-5 h-5 transition-transform duration-200"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={isActive ? "2.3" : "1.8"}
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
        </svg>
      ),
    },
  ];

  return (
    <>
      {/* Top Navbar */}
      <header className="border-b border-border bg-card/85 backdrop-blur-md sticky top-0 z-30">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-6">
            <Link href="/" className="flex items-center gap-2 group">
              <Image
                src="/logo-light.png"
                alt="Logo"
                width={36}
                height={36}
                className="dark:hidden transition-transform duration-200 group-hover:scale-105"
                priority
              />
              <Image
                src="/logo-dark.svg"
                alt="Logo"
                width={36}
                height={36}
                className="hidden dark:block transition-transform duration-200 group-hover:scale-105"
                priority
              />
              <span className="text-xl font-bold bg-linear-to-r from-primary-600 to-purple-600 bg-clip-text text-transparent hidden sm:block">
                {dict.common.appName}
              </span>
            </Link>

            {/* Desktop Navigation */}
            <nav className="hidden sm:flex items-center gap-1.5">
              {navItems.map((item) => {
                const isActive =
                  item.href === "/"
                    ? pathname === "/"
                    : pathname === item.href ||
                      (item.href !== "/" &&
                        pathname.startsWith(`${item.href}/`));

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-sm font-medium transition-all duration-150 ${
                      isActive
                        ? "bg-primary-500/10 text-primary-600 dark:text-primary-400 font-semibold shadow-2xs"
                        : "text-muted-foreground hover:text-foreground hover:bg-muted/60"
                    }`}
                  >
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3">
            <LocaleSwitcher currentLocale={locale} />

            {/* User profile button / avatar */}
            <div className="flex items-center">
              {username ? (
                <Link
                  href={`/${username}`}
                  className="flex items-center gap-2 p-1 rounded-full sm:rounded-xl hover:bg-muted/70 transition-colors"
                  title={
                    dict.nav.profile ||
                    (locale === "ar" ? "ملفي الشخصي" : "Profile")
                  }
                >
                  {session.user.avatarUrl ? (
                    <Image
                      src={session.user.avatarUrl}
                      alt={username || ""}
                      width={28}
                      height={28}
                      className="w-7 h-7 rounded-full object-cover border border-border shrink-0 ring-2 ring-primary-500/20"
                      referrerPolicy="no-referrer"
                    />
                  ) : null}
                  <span className="text-xs font-semibold text-muted-foreground hover:text-foreground hidden sm:inline">
                    @{username}
                  </span>
                </Link>
              ) : session.user.avatarUrl ? (
                <Image
                  src={session.user.avatarUrl}
                  alt=""
                  width={28}
                  height={28}
                  className="w-7 h-7 rounded-full object-cover border border-border shrink-0"
                  referrerPolicy="no-referrer"
                />
              ) : null}
            </div>

            {/* Sign out */}
            <form action={signOutAction}>
              <button
                type="submit"
                className="text-xs sm:text-sm font-medium text-muted-foreground hover:text-red-500 hover:bg-red-500/10 px-2 sm:px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer"
                title={dict.nav.logout}
              >
                {dict.nav.logout}
              </button>
            </form>
          </div>
        </div>
      </header>

      {/* Mobile Fixed Bottom Navigation Bar (Button Tabs) */}
      <nav
        aria-label="Mobile Bottom Navigation"
        className="sm:hidden fixed bottom-0 inset-x-0 z-40 bg-card/90 dark:bg-card/85 backdrop-blur-xl border-t border-border/80 shadow-[0_-4px_24px_rgba(0,0,0,0.06)] dark:shadow-[0_-4px_24px_rgba(0,0,0,0.35)]"
      >
        <div className="max-w-md mx-auto px-2 pt-1.5 pb-[calc(0.5rem+env(safe-area-inset-bottom,0px))]">
          <div className="grid grid-flow-col auto-cols-fr items-center gap-1">
            {navItems.map((item) => {
              const isActive =
                item.href === "/"
                  ? pathname === "/"
                  : pathname === item.href ||
                    (item.href !== "/" && pathname.startsWith(`${item.href}/`));

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`group relative flex flex-col items-center justify-center py-1 px-1.5 rounded-2xl transition-all duration-200 active:scale-95 cursor-pointer ${
                    isActive
                      ? "text-primary-600 dark:text-primary-400 font-semibold"
                      : "text-muted-foreground hover:text-foreground hover:bg-muted/40"
                  }`}
                >
                  {/* Active Indicator Top Glow Line */}
                  {isActive && (
                    <span className="absolute -top-1.5 w-8 h-1 rounded-full bg-primary-600 dark:bg-primary-400 shadow-[0_1px_6px_rgba(var(--primary-rgb),0.5)]" />
                  )}

                  {/* Icon Container with Button Tab Highlight */}
                  <div
                    className={`p-1.5 rounded-xl transition-all duration-200 ${
                      isActive
                        ? "bg-primary-500/15 text-primary-600 dark:text-primary-400 scale-105"
                        : "group-hover:scale-105"
                    }`}
                  >
                    {item.icon(isActive)}
                  </div>

                  {/* Label */}
                  <span
                    className={`text-[11px] leading-tight mt-0.5 tracking-tight truncate max-w-full ${
                      isActive
                        ? "font-semibold text-primary-600 dark:text-primary-400"
                        : "font-medium text-muted-foreground group-hover:text-foreground"
                    }`}
                  >
                    {item.label}
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </nav>
    </>
  );
};

export default DashboardHeader;
