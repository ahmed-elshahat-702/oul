import { auth } from "@/auth";
import { NextResponse } from "next/server";

/**
 * Next.js 16 proxy (replaces middleware.ts).
 * Uses Auth.js to read the session from the JWT cookie and applies route guards.
 */
export const proxy = auth((req) => {
  const { nextUrl } = req;
  const isLoggedIn = !!req.auth;
  const username = (
    req.auth?.user as { username?: string | null } | undefined
  )?.username;

  const pathname = nextUrl.pathname;

  const isAuthPage =
    pathname.startsWith("/login") || pathname.startsWith("/register");
  const isDashboard =
    pathname.startsWith("/inbox") ||
    pathname.startsWith("/settings") ||
    pathname.startsWith("/analytics");
  const isCompleteProfile = pathname === "/complete-profile";

  // Redirect logged-in users away from auth pages
  if (isLoggedIn && isAuthPage) {
    return NextResponse.redirect(new URL("/inbox", nextUrl));
  }

  // Protect dashboard routes — require authentication
  if (isDashboard && !isLoggedIn) {
    return NextResponse.redirect(new URL("/login", nextUrl));
  }

  // If authenticated user has no username, require completing profile first
  if (isDashboard && isLoggedIn && !username) {
    return NextResponse.redirect(new URL("/complete-profile", nextUrl));
  }

  // If on complete-profile but not logged in, redirect to login
  if (isCompleteProfile && !isLoggedIn) {
    return NextResponse.redirect(new URL("/login", nextUrl));
  }

  // If already completed profile, redirect away from complete-profile
  if (isCompleteProfile && isLoggedIn && username) {
    return NextResponse.redirect(new URL("/inbox", nextUrl));
  }

  return NextResponse.next();
});

export const config = {
  matcher: [
    /*
     * Match all routes except:
     * - api routes (handled by route handlers)
     * - static files and Next.js internals
     */
    "/((?!api|_next/static|_next/image|favicon\\.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
