"use server";

import { db } from "@/prisma/db";
import { auth, neonAuth } from "@/auth";
import { redirect } from "next/navigation";
import { RESERVED_USERNAMES, USERNAME_REGEX } from "@/lib/constants";

// ── Types for useActionState ──────────────────────────────────────────

export type AuthState = { error: string } | null;

// ── Register ──────────────────────────────────────────────────────────

export async function registerUser(
  _prevState: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const username = (formData.get("username") as string)?.trim();
  const email = (formData.get("email") as string)?.trim().toLowerCase();
  const password = formData.get("password") as string;

  // Validate all fields present
  if (!username || !email || !password) {
    return { error: "allFieldsRequired" };
  }

  // Validate username format
  if (!USERNAME_REGEX.test(username)) {
    return { error: "usernameInvalid" };
  }

  // Check reserved usernames
  if (RESERVED_USERNAMES.includes(username.toLowerCase())) {
    return { error: "usernameInvalid" };
  }

  // Validate password length
  if (password.length < 8) {
    return { error: "passwordTooShort" };
  }

  // Check username uniqueness in app DB
  const existingUsername = await db.orm.public.User.where({ username }).first();
  if (existingUsername) {
    return { error: "usernameTaken" };
  }

  // Check email uniqueness in app DB
  const existingEmail = await db.orm.public.User.where({ email }).first();
  if (existingEmail) {
    return { error: "emailExists" };
  }

  // Sign up using Neon Auth
  const { data, error } = await neonAuth.signUp.email({
    email,
    password,
    name: username,
  });

  if (error || !data?.user) {
    const errorMsg = error?.message?.toLowerCase() || "";
    if (errorMsg.includes("already") || errorMsg.includes("exist")) {
      return { error: "emailExists" };
    }
    return { error: error?.message || "registerError" };
  }

  // Create corresponding user profile in database
  await db.orm.public.User.create({
    id: data.user.id,
    email,
    username,
    avatarUrl: data.user.image ?? null,
  });

  redirect("/inbox");
}

// ── Sign in with email and password ───────────────────────────────────

export async function signInWithCredentials(
  _prevState: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const email = (formData.get("email") as string)?.trim().toLowerCase();
  const password = formData.get("password") as string;

  if (!email || !password) {
    return { error: "allFieldsRequired" };
  }

  const { data, error } = await neonAuth.signIn.email({
    email,
    password,
  });

  if (error || !data?.user) {
    return { error: "loginError" };
  }

  // Ensure DB user record exists
  const existingUser = await db.orm.public.User.where({
    id: data.user.id,
  }).first();
  if (!existingUser) {
    const byEmail = await db.orm.public.User.where({
      email: data.user.email,
    }).first();
    if (!byEmail) {
      await db.orm.public.User.create({
        id: data.user.id,
        email: data.user.email,
        username: null,
      });
    }
  }

  redirect("/inbox");
}

// ── Sign in with Google ───────────────────────────────────────────────

export async function signInWithGoogle() {
  const appUrl = process.env.AUTH_URL || "http://localhost:3000";
  const callbackURL = `${appUrl}/inbox`;

  try {
    const result = await neonAuth.signIn.social({
      provider: "google",
      callbackURL,
    });

    if (result.data?.url) {
      redirect(result.data.url);
    }
  } catch (err) {
    if ((err as { message?: string })?.message?.includes("NEXT_REDIRECT")) {
      throw err;
    }
    console.error("Google sign in initiation failed:", err);
    redirect("/login?error=oauth_failed");
  }
}

// ── Sign out ──────────────────────────────────────────────────────────

export async function signOutAction() {
  await neonAuth.signOut();
  redirect("/");
}

// ── Complete username (for new OAuth users) ───────────────────────────

export async function completeUsername(
  _prevState: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const session = await auth();
  if (!session?.user?.id) {
    return { error: "unauthorized" };
  }

  const username = (formData.get("username") as string)?.trim();

  if (!username || !USERNAME_REGEX.test(username)) {
    return { error: "usernameInvalid" };
  }

  if (RESERVED_USERNAMES.includes(username.toLowerCase())) {
    return { error: "usernameInvalid" };
  }

  const existing = await db.orm.public.User.where({ username }).first();
  if (existing && existing.id !== session.user.id) {
    return { error: "usernameTaken" };
  }

  await db.orm.public.User.where({ id: session.user.id }).update({ username });

  redirect("/inbox");
}

// ── Check username availability ───────────────────────────────────────

export async function checkUsernameAvailable(
  username: string,
): Promise<{ available: boolean }> {
  if (!username || !USERNAME_REGEX.test(username)) {
    return { available: false };
  }

  if (RESERVED_USERNAMES.includes(username.toLowerCase())) {
    return { available: false };
  }

  const existing = await db.orm.public.User.where({ username }).first();
  return { available: !existing };
}
