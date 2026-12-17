"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import LocaleSwitcher from "./ui/locale-switcher";
import { BrandMark } from "@/components/ui";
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
  const isAr = locale === "ar";

  const navItems = [
    {
      href: "/inbox",
      label: dict.nav.inbox,
      icon: (isActive: boolean) => (
        <svg
          className="h-5 w-5 transition-transform duration-300 ease-apple"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={isActive ? "2.2" : "1.7"}
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <rect width="20" height="16" x="2" y="4" rx="2.5" />
          <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
        </svg>
      ),
    },
    {
      href: "/analytics",
      label: dict.nav.analytics,
      icon: (isActive: boolean) => (
        <svg
          className="h-5 w-5 transition-transform duration-300 ease-apple"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={isActive ? "2.2" : "1.7"}
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M3 3v18h18" />
          <path d="m7 15 4-5 4 3 5-7" />
        </svg>
      ),
    },
    {
      href: "/settings",
      label: dict.nav.settings,
      icon: (isActive: boolean) => (
        <svg
          className="h-5 w-5 transition-transform duration-300 ease-apple"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={isActive ? "2.2" : "1.7"}
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" />
          <circle cx="12" cy="12" r="3" />
        </svg>
      ),
    },
  ];

  const isItemActive = (href: string) =>
    href === "/"
      ? pathname === "/"
      : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <>
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 border-b border-border/50 bg-background/70 backdrop-blur-2xl">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-3 px-4 py-2.5 sm:px-6 md:py-3">
          {/* Brand */}
          <Link
            href="/inbox"
            className="group flex select-none items-center gap-2.5"
            title={dict.common.appName}
          >
            <span className="transition-transform duration-300 ease-apple group-hover:scale-105 group-active:scale-95">
              <BrandMark size="md" label={dict.common.appName} />
            </span>
            <span className="hidden text-lg font-bold tracking-tight text-foreground sm:block">
              {dict.common.appName}
            </span>
          </Link>

          {/* Desktop Navigation */}
          <nav
            className="hidden items-center gap-1 rounded-xl border border-border/50 bg-card/40 p-1 md:flex"
            aria-label={isAr ? "التنقل الرئيسي" : "Primary navigation"}
          >
            {navItems.map((item) => {
              const isActive = isItemActive(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={isActive ? "page" : undefined}
                  className={`group relative inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-[13px] transition-all duration-300 ease-apple ${
                    isActive
                      ? "bg-elevated font-semibold text-foreground shadow-oul-sm"
                      : "font-medium text-muted-foreground hover:bg-muted/50 hover:text-foreground"
                  }`}
                >
                  <span
                    className={`shrink-0 [&>svg]:h-4 [&>svg]:w-4 ${
                      isActive ? "text-primary-300" : ""
                    }`}
                  >
                    {item.icon(isActive)}
                  </span>
                  <span>{item.label}</span>
                  {isActive && (
                    <span
                      className="absolute inset-x-3 -bottom-1.25 h-0.5 rounded-full bg-linear-to-r from-primary-400 to-accent-300"
                      aria-hidden="true"
                    />
                  )}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <LocaleSwitcher currentLocale={locale} />

            {/* User profile */}
            <div className="flex items-center">
              {username ? (
                <Link
                  href="/settings"
                  title={username ? `@${username}` : dict.nav.settings}
                  className="group flex items-center gap-1.5 rounded-lg p-1 transition-all duration-200 ease-apple hover:bg-muted/60 active:scale-[0.97] md:pe-2"
                >
                  {session.user.avatarUrl ? (
                    <Image
                      src={session.user.avatarUrl}
                      alt={username || ""}
                      width={28}
                      height={28}
                      className="h-7 w-7 shrink-0 rounded-full border border-border object-cover"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-primary-500/25 bg-primary-500/12 text-[11px] font-semibold text-primary-300">
                      {username.charAt(0).toUpperCase()}
                    </span>
                  )}
                  <span className="hidden font-mono text-[11px] font-medium text-muted-foreground group-hover:text-foreground md:inline">
                    @{username}
                  </span>
                </Link>
              ) : session.user.avatarUrl ? (
                <Image
                  src={session.user.avatarUrl}
                  alt=""
                  width={28}
                  height={28}
                  className="h-7 w-7 rounded-full border border-border object-cover"
                  referrerPolicy="no-referrer"
                />
              ) : null}
            </div>

            {/* Sign out */}
            <form action={signOutAction} className="flex items-center">
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-lg px-2 py-2 text-[12px] font-medium text-muted-foreground transition-all duration-200 ease-apple hover:bg-destructive/10 hover:text-destructive active:scale-[0.97] cursor-pointer"
                title={dict.nav.logout}
                aria-label={dict.nav.logout}
              >
                <svg
                  className="h-4 w-4 rtl:rotate-180"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.9"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                  <polyline points="16 17 21 12 16 7" />
                  <line x1="21" y1="12" x2="9" y2="12" />
                </svg>
                <span className="hidden lg:inline">{dict.nav.logout}</span>
              </button>
            </form>
          </div>
        </div>
      </header>

      {/* Mobile bottom dock */}
      <nav
        aria-label={isAr ? "التنقل على الأجهزة المحمولة" : "Mobile navigation"}
        className="fixed inset-x-0 bottom-0 z-40 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:hidden"
      >
        <div className="mx-auto flex max-w-md items-stretch gap-1 rounded-2xl border border-border/60 bg-card/85 p-1.5 shadow-oul-lg backdrop-blur-2xl">
          {navItems.map((item) => {
            const isActive = isItemActive(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                className={`group relative flex flex-1 flex-col items-center justify-center gap-1 rounded-xl py-2 transition-all duration-300 ease-apple ${
                  isActive
                    ? "bg-primary-500/10 text-primary-300"
                    : "text-muted-foreground active:bg-muted/50"
                }`}
              >
                {isActive && (
                  <span
                    className="absolute inset-x-5 top-0 h-0.5 rounded-full bg-linear-to-r from-primary-400 to-accent-300"
                    aria-hidden="true"
                  />
                )}
                <span className="flex h-5 items-center justify-center">
                  {item.icon(isActive)}
                </span>
                <span
                  className={`text-[10px] leading-none ${
                    isActive ? "font-semibold" : "font-medium"
                  }`}
                >
                  {item.label}
                </span>
              </Link>
            );
          })}
        </div>
      </nav>

      {/* Screen-reader shortcut for mobile users */}
      <span className="sr-only">
        {isAr ? "التنقل الرئيسي" : "Primary navigation"}
      </span>
    </>
  );
};

export default DashboardHeader;
