import { auth } from "@/auth";
import { db } from "@/prisma/db";
import { redirect } from "next/navigation";

/**
 * Require an authenticated session. Redirects to /login if not authenticated.
 */
export async function requireAuth() {
  const session = await auth();
  if (!session?.user) {
    redirect("/login");
  }
  return session;
}

/**
 * Require an authenticated session with a completed profile (username set).
 * Checks the database as the source of truth to avoid stale JWT issues.
 * Redirects to /login if not authenticated, or /complete-profile if no username.
 */
export async function requireCompleteProfile() {
  const session = await requireAuth();
  let username = (session.user as { username?: string | null }).username;

  if (!username) {
    const dbUser = await db.orm.public.User.where({ id: session.user.id }).first();
    if (dbUser?.username) {
      username = dbUser.username;
      session.user.username = dbUser.username;
    }
  }

  if (!username) {
    redirect("/complete-profile");
  }

  return session;
}

/**
 * Get the session if it exists, or null. Does not redirect.
 */
export async function getOptionalSession() {
  return await auth();
}
