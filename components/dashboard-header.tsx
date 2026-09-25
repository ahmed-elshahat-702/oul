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
      <header className="border-b border-border/80 bg-card/85 backdrop-blur-xl sticky top-0 z-30 shadow-2xs transition-all">
        <div className="max-w-4xl mx-auto px-4 py-2.5 md:py-3 flex items-center justify-between">
          {/* left nav */}
          <div className="flex items-center gap-4 md:gap-6">
            <Link
              href="/inbox"
              className="flex items-center gap-2.5 group select-none"
              title={dict.common.appName}
            >
              <div className="relative w-8 h-8 md:w-9 md:h-9 shrink-0 transition-transform duration-200 group-hover:scale-105 active:scale-95">
                <Image
                  src="/logo-light.png"
                  alt="Logo"
                  width={36}
                  height={36}
                  className="w-full h-full object-contain dark:hidden"
                  priority
                />
                <Image
                  src="/logo-dark.svg"
                  alt="Logo"
                  width={36}
                  height={36}
                  className="w-full h-full object-contain hidden dark:block"
                  priority
                />
              </div>
              <span className="text-xl font-bold bg-linear-to-r from-primary-600 to-purple-600 dark:from-primary-400 dark:to-purple-400 bg-clip-text text-transparent hidden md:block tracking-tight">
                {dict.common.appName}
              </span>
            </Link>

            {/* Desktop Navigation */}
            <nav className="hidden md:flex items-center gap-1">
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
                    className={`group inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-sm font-medium transition-all duration-200 active:scale-95 ${
                      isActive
                        ? "bg-primary-500/10 text-primary-600 dark:text-primary-400 font-semibold shadow-2xs border border-primary-500/20"
                        : "text-muted-foreground hover:text-foreground hover:bg-muted/60 border border-transparent"
                    }`}
                  >
                    <span className="shrink-0 transition-transform duration-200 group-hover:scale-105 [&>svg]:w-4 [&>svg]:h-4">
                      {item.icon(isActive)}
                    </span>
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-2 md:gap-3">
            <LocaleSwitcher currentLocale={locale} />

            {/* User profile button / avatar link */}
            <div className="flex items-center">
              {username ? (
                <Link
                  href="/settings"
                  title={username ? `@${username}` : dict.nav.settings}
                  className="flex items-center gap-1.5 p-1 md:pe-2.5 rounded-full hover:bg-muted/70 transition-all border border-transparent hover:border-border/70 group active:scale-95"
                >
                  {session.user.avatarUrl ? (
                    <Image
                      src={session.user.avatarUrl}
                      alt={username || ""}
                      width={28}
                      height={28}
                      className="w-7 h-7 rounded-full object-cover border border-border shrink-0 ring-2 ring-primary-500/20 group-hover:ring-primary-500/40 transition-all"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <div className="w-7 h-7 rounded-full bg-primary-500/15 text-primary-600 dark:text-primary-400 font-bold text-xs flex items-center justify-center border border-primary-500/30 shrink-0">
                      {username ? username.charAt(0).toUpperCase() : "U"}
                    </div>
                  )}
                  <span className="text-xs font-semibold text-muted-foreground group-hover:text-foreground hidden md:inline font-mono">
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
            <form action={signOutAction} className="flex items-center">
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 text-xs md:text-sm font-medium text-muted-foreground hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-500/10 px-2.5 py-1.5 rounded-xl transition-all active:scale-95 cursor-pointer"
                title={dict.nav.logout}
                aria-label={dict.nav.logout}
              >
                <svg
                  className="w-4 h-4 rtl:rotate-180 transition-transform"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                  <polyline points="16 17 21 12 16 7" />
                  <line x1="21" y1="12" x2="9" y2="12" />
                </svg>
                <span className="hidden md:inline">{dict.nav.logout}</span>
              </button>
            </form>
          </div>
        </div>
      </header>

      {/* Mobile Fixed Bottom Navigation Bar (Button Tabs) */}
      <nav
        aria-label="Mobile Bottom Navigation"
        className="md:hidden fixed bottom-4 left-1/2 -translate-x-1/2 z-40 w-[90%] rounded-full bg-card backdrop-blur-2xl border border-border shadow-2xl"
      >
        <div className="max-w-md mx-auto px-2 py-1.5">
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
