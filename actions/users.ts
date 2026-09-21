"use server";

import { db } from "@/prisma/db";
import bcrypt from "bcryptjs";
import { signIn, signOut, auth, unstable_update } from "@/auth";
import { AuthError } from "next-auth";
import { redirect } from "next/navigation";

// Usernames that conflict with app routes
const RESERVED_USERNAMES = [
  "login",
  "register",
  "inbox",
  "settings",
  "complete-profile",
  "admin",
  "api",
  "about",
  "help",
  "privacy",
  "terms",
];

const USERNAME_REGEX = /^[a-zA-Z0-9_]{3,20}$/;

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

  // Check email uniqueness
  const existingEmail = await db.orm.public.User.where({ email }).first();
  if (existingEmail) {
    return { error: "emailExists" };
  }

  // Check username uniqueness
  const existingUsername = await db.orm.public.User.where({ username }).first();
  if (existingUsername) {
    return { error: "usernameTaken" };
  }

  // Create user — password hashed with bcrypt (cost factor 10)
  const passwordHash = await bcrypt.hash(password, 10);
  await db.orm.public.User.create({
    email,
    username,
    passwordHash,
  });

  // Auto sign-in after registration
  try {
    await signIn("credentials", {
      email,
      password,
      redirectTo: "/inbox",
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return { error: "loginError" };
    }
    // Re-throw non-auth errors (including NEXT_REDIRECT from successful sign-in)
    throw error;
  }

  return null;
}

// ── Sign in with credentials ──────────────────────────────────────────

export async function signInWithCredentials(
  _prevState: AuthState,
  formData: FormData,
): Promise<AuthState> {
  try {
    await signIn("credentials", {
      email: (formData.get("email") as string)?.trim().toLowerCase(),
      password: formData.get("password") as string,
      redirectTo: "/inbox",
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return { error: "loginError" };
    }
    throw error;
  }

  return null;
}

// ── Sign in with Google ───────────────────────────────────────────────

export async function signInWithGoogle() {
  await signIn("google", { redirectTo: "/inbox" });
}

// ── Sign out ──────────────────────────────────────────────────────────

export async function signOutAction() {
  await signOut({ redirectTo: "/" });
}

// ── Complete username (for Google users) ──────────────────────────────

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
  if (existing) {
    return { error: "usernameTaken" };
  }

  await db.orm.public.User.where({ id: session.user.id }).update({ username });

  try {
    await unstable_update({
      user: {
        username,
      },
    });
  } catch {
    // Non-fatal if session cookie update doesn't succeed synchronously
  }

  // Redirect to inbox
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
