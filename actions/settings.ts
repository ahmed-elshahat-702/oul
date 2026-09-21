"use server";

import { db } from "@/prisma/db";
import { auth, unstable_update } from "@/auth";
import { revalidatePath } from "next/cache";
import { writeFile, mkdir } from "node:fs/promises";
import path from "node:path";

export type SettingsState = {
  success?: boolean;
  error?: string;
  message?: string;
  data?: Record<string, unknown>;
} | null;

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

// ── 1. Update Bio ───────────────────────────────────────────────────

export async function updateProfile(
  _prevState: SettingsState,
  formData: FormData,
): Promise<SettingsState> {
  const session = await auth();
  if (!session?.user?.id) {
    return { error: "unauthorized" };
  }

  const bio = (formData.get("bio") as string)?.trim() ?? "";

  if (bio.length > 300) {
    return { error: "bioTooLong" };
  }

  await db.orm.public.User.where({ id: session.user.id }).update({
    bio: bio || null,
  });

  const username = (session.user as { username?: string | null }).username;
  if (username) {
    revalidatePath(`/${username}`);
  }
  revalidatePath("/settings");

  return { success: true, message: "profileUpdated" };
}

// ── 2. Update Username (Once per 30 days) ───────────────────────────

export async function updateUsername(
  _prevState: SettingsState,
  formData: FormData,
): Promise<SettingsState> {
  const session = await auth();
  if (!session?.user?.id) {
    return { error: "unauthorized" };
  }

  const newUsername = (formData.get("username") as string)?.trim();
  if (!newUsername) {
    return { error: "usernameRequired" };
  }

  if (!USERNAME_REGEX.test(newUsername)) {
    return { error: "usernameInvalid" };
  }

  if (RESERVED_USERNAMES.includes(newUsername.toLowerCase())) {
    return { error: "usernameInvalid" };
  }

  const user = await db.orm.public.User.where({ id: session.user.id }).first();
  if (!user) {
    return { error: "unauthorized" };
  }

  if (user.username?.toLowerCase() === newUsername.toLowerCase()) {
    return { error: "sameUsername" };
  }

  // 30-day throttle check
  const privacy = (user.privacySettings as Record<string, unknown>) || {};
  const lastChange = privacy.lastUsernameChange as string | undefined;

  if (lastChange) {
    const diffMs = Date.now() - new Date(lastChange).getTime();
    const thirtyDaysMs = 30 * 24 * 60 * 60 * 1000;
    if (diffMs < thirtyDaysMs) {
      const daysRemaining = Math.ceil((thirtyDaysMs - diffMs) / (24 * 60 * 60 * 1000));
      return {
        error: "usernameCooldownActive",
        message: String(daysRemaining),
      };
    }
  }

  // Uniqueness check
  const existing = await db.orm.public.User.where({ username: newUsername }).first();
  if (existing) {
    return { error: "usernameTaken" };
  }

  const oldUsername = user.username;

  // Persist new username and timestamp in DB
  await db.orm.public.User.where({ id: user.id }).update({
    username: newUsername,
    privacySettings: {
      ...privacy,
      lastUsernameChange: new Date().toISOString(),
    },
  });

  // Update session JWT
  try {
    await unstable_update({
      user: {
        username: newUsername,
      },
    });
  } catch (e) {
    console.error("Session update error:", e);
  }

  if (oldUsername) {
    revalidatePath(`/${oldUsername}`);
  }
  revalidatePath(`/${newUsername}`);
  revalidatePath("/settings");
  revalidatePath("/inbox");

  return { success: true, message: "usernameUpdated", data: { newUsername } };
}

// ── 3. Upload Device Avatar ──────────────────────────────────────────

export async function uploadAvatar(
  _prevState: SettingsState,
  formData: FormData,
): Promise<SettingsState> {
  const session = await auth();
  if (!session?.user?.id) {
    return { error: "unauthorized" };
  }

  const file = formData.get("avatar") as File | null;
  if (!file || file.size === 0) {
    return { error: "noFileUploaded" };
  }

  // Max 5MB
  if (file.size > 5 * 1024 * 1024) {
    return { error: "fileTooLarge" };
  }

  const allowedTypes = ["image/jpeg", "image/png", "image/webp", "image/gif"];
  if (!allowedTypes.includes(file.type)) {
    return { error: "invalidFileType" };
  }

  const user = await db.orm.public.User.where({ id: session.user.id }).first();
  if (!user) {
    return { error: "unauthorized" };
  }

  // Preserve Google avatar if current avatar is Google and not saved yet
  const privacy = (user.privacySettings as Record<string, unknown>) || {};
  let googleAvatarUrl = privacy.googleAvatarUrl as string | undefined;
  if (
    !googleAvatarUrl &&
    user.avatarUrl &&
    (user.avatarUrl.includes("googleusercontent.com") ||
      user.avatarUrl.includes("google.com"))
  ) {
    googleAvatarUrl = user.avatarUrl;
  }

  // Determine file extension
  const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
  const filename = `avatar-${user.id}-${Date.now()}.${ext}`;

  // Ensure public/uploads/avatars directory exists
  const uploadDir = path.join(process.cwd(), "public", "uploads", "avatars");
  await mkdir(uploadDir, { recursive: true });

  const filePath = path.join(uploadDir, filename);
  const bytes = await file.arrayBuffer();
  const buffer = Buffer.from(bytes);
  await writeFile(filePath, buffer);

  const publicUrl = `/uploads/avatars/${filename}`;

  // Update user in DB
  await db.orm.public.User.where({ id: user.id }).update({
    avatarUrl: publicUrl,
    privacySettings: {
      ...privacy,
      ...(googleAvatarUrl ? { googleAvatarUrl } : {}),
    },
  });

  if (user.username) {
    revalidatePath(`/${user.username}`);
  }
  revalidatePath("/settings");

  return { success: true, message: "avatarUploaded", data: { avatarUrl: publicUrl } };
}

// ── 4. Restore Google Avatar ─────────────────────────────────────────

export async function restoreGoogleAvatar(): Promise<SettingsState> {
  const session = await auth();
  if (!session?.user?.id) {
    return { error: "unauthorized" };
  }

  const user = await db.orm.public.User.where({ id: session.user.id }).first();
  if (!user) {
    return { error: "unauthorized" };
  }

  const privacy = (user.privacySettings as Record<string, unknown>) || {};
  let googleAvatarUrl = privacy.googleAvatarUrl as string | undefined;

  // If not yet in privacySettings, check accounts table or previous URL
  if (!googleAvatarUrl) {
    if (
      user.avatarUrl &&
      (user.avatarUrl.includes("googleusercontent.com") ||
        user.avatarUrl.includes("google.com"))
    ) {
      googleAvatarUrl = user.avatarUrl;
    }
  }

  if (!googleAvatarUrl) {
    return { error: "noGoogleAvatarFound" };
  }

  await db.orm.public.User.where({ id: user.id }).update({
    avatarUrl: googleAvatarUrl,
    privacySettings: {
      ...privacy,
      googleAvatarUrl,
    },
  });

  if (user.username) {
    revalidatePath(`/${user.username}`);
  }
  revalidatePath("/settings");

  return { success: true, message: "googleAvatarRestored" };
}

// ── 5. Remove Avatar ─────────────────────────────────────────────────

export async function removeAvatar(): Promise<SettingsState> {
  const session = await auth();
  if (!session?.user?.id) {
    return { error: "unauthorized" };
  }

  const user = await db.orm.public.User.where({ id: session.user.id }).first();
  if (!user) return { error: "unauthorized" };

  const privacy = (user.privacySettings as Record<string, unknown>) || {};
  let googleAvatarUrl = privacy.googleAvatarUrl as string | undefined;
  if (
    !googleAvatarUrl &&
    user.avatarUrl &&
    (user.avatarUrl.includes("googleusercontent.com") ||
      user.avatarUrl.includes("google.com"))
  ) {
    googleAvatarUrl = user.avatarUrl;
  }

  await db.orm.public.User.where({ id: user.id }).update({
    avatarUrl: null,
    privacySettings: {
      ...privacy,
      ...(googleAvatarUrl ? { googleAvatarUrl } : {}),
    },
  });

  if (user.username) {
    revalidatePath(`/${user.username}`);
  }
  revalidatePath("/settings");

  return { success: true, message: "avatarRemoved" };
}

// ── 6. Update Privacy Settings ───────────────────────────────────────

export async function updatePrivacySettings(
  _prevState: SettingsState,
  formData: FormData,
): Promise<SettingsState> {
  const session = await auth();
  if (!session?.user?.id) {
    return { error: "unauthorized" };
  }

  const user = await db.orm.public.User.where({ id: session.user.id }).first();
  const currentPrivacy = (user?.privacySettings as Record<string, unknown>) || {};

  const acceptMessages = formData.get("acceptMessages") === "on";
  const emailNotifications = formData.get("emailNotifications") === "on";

  await db.orm.public.User.where({ id: session.user.id }).update({
    privacySettings: {
      ...currentPrivacy,
      acceptMessages,
      emailNotifications,
    },
  });

  revalidatePath("/settings");
  return { success: true, message: "privacyUpdated" };
}

// ── 7. Add Word Filter ───────────────────────────────────────────────

export async function addWordFilter(
  _prevState: SettingsState,
  formData: FormData,
): Promise<SettingsState> {
  const session = await auth();
  if (!session?.user?.id) {
    return { error: "unauthorized" };
  }

  const word = (formData.get("word") as string)?.trim().toLowerCase();
  if (!word || word.length < 2) {
    return { error: "wordTooShort" };
  }

  if (word.length > 50) {
    return { error: "wordTooLong" };
  }

  const existing = await db.orm.public.WordFilter.where({
    userId: session.user.id,
    word,
  }).first();

  if (existing) {
    return { error: "wordAlreadyExists" };
  }

  await db.orm.public.WordFilter.create({
    userId: session.user.id,
    word,
  });

  revalidatePath("/settings");
  return { success: true, message: "wordAdded" };
}

// ── 8. Delete Word Filter ────────────────────────────────────────────

export async function deleteWordFilter(id: string): Promise<SettingsState> {
  const session = await auth();
  if (!session?.user?.id) {
    return { error: "unauthorized" };
  }

  const filter = await db.orm.public.WordFilter.where({ id }).first();
  if (!filter || filter.userId !== session.user.id) {
    return { error: "unauthorized" };
  }

  await db.orm.public.WordFilter.where({ id }).delete();

  revalidatePath("/settings");
  return { success: true, message: "wordDeleted" };
}

// ── 9. Unblock Sender Fingerprint ────────────────────────────────────

export async function unblockSender(id: string): Promise<SettingsState> {
  const session = await auth();
  if (!session?.user?.id) {
    return { error: "unauthorized" };
  }

  const blocked = await db.orm.public.BlockedFingerprint.where({ id }).first();
  if (!blocked || blocked.userId !== session.user.id) {
    return { error: "unauthorized" };
  }

  await db.orm.public.BlockedFingerprint.where({ id }).delete();

  revalidatePath("/settings");
  return { success: true, message: "senderUnblocked" };
}
