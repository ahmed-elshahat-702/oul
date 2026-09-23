import { auth } from "@/lib/auth/server";

/**
 * Next.js 16 proxy (replaces middleware.ts) using Neon Auth middleware.
 * Protects private dashboard routes and redirects unauthenticated visitors to /login.
 */
const authMiddleware = auth.middleware({
  loginUrl: "/login",
});

export const proxy = authMiddleware;
export default proxy;

export const config = {
  matcher: [
    "/inbox/:path*",
    "/settings/:path*",
    "/analytics/:path*",
    "/complete-profile/:path*",
  ],
};
