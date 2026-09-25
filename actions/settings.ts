"use server";

import { db } from "@/prisma/db";
import { auth } from "@/auth";
import { revalidatePath } from "next/cache";
import { uploadPublicAsset } from "@/lib/s3-client";

export type SettingsState = {
  success?: boolean;
  error?: string;
  message?: string;
  data?: Record<string, unknown>;
} | null;

import { RESERVED_USERNAMES, USERNAME_REGEX } from "@/lib/constants";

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
  if (!googleAvatarUrl) {
    if (
      session.user?.image &&
      (session.user.image.includes("googleusercontent.com") ||
        session.user.image.includes("google.com"))
    ) {
      googleAvatarUrl = session.user.image;
    } else if (
      user.avatarUrl &&
      (user.avatarUrl.includes("googleusercontent.com") ||
        user.avatarUrl.includes("google.com"))
    ) {
      googleAvatarUrl = user.avatarUrl;
    }
  }

  const extension = file.type === "image/jpeg" ? "jpg" : file.type.split("/")[1];
  const key = `avatars/${user.id}/${crypto.randomUUID()}.${extension}`;
  let publicUrl: string;
  try {
    publicUrl = await uploadPublicAsset({
      key,
      body: new Uint8Array(await file.arrayBuffer()),
      contentType: file.type,
    });
  } catch {
    return { error: "storageUnavailable" };
  }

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

  // If not yet in privacySettings, check session image or existing URL
  if (!googleAvatarUrl) {
    if (
      session.user?.image &&
      (session.user.image.includes("googleusercontent.com") ||
        session.user.image.includes("google.com"))
    ) {
      googleAvatarUrl = session.user.image;
    } else if (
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

  return { success: true, message: "googleAvatarRestored", data: { avatarUrl: googleAvatarUrl } };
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
  if (!googleAvatarUrl) {
    if (
      session.user?.image &&
      (session.user.image.includes("googleusercontent.com") ||
        session.user.image.includes("google.com"))
    ) {
      googleAvatarUrl = session.user.image;
    } else if (
      user.avatarUrl &&
      (user.avatarUrl.includes("googleusercontent.com") ||
        user.avatarUrl.includes("google.com"))
    ) {
      googleAvatarUrl = user.avatarUrl;
    }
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

// ── 10. Update Profile Theme ────────────────────────────────────────

export async function updateProfileTheme(theme: string): Promise<SettingsState> {
  const session = await auth();
  if (!session?.user?.id) return { error: "unauthorized" };

  const validThemes = ["default", "midnight", "sunset", "cyberpunk", "minimal"];
  if (!validThemes.includes(theme)) return { error: "invalidTheme" };

  const user = await db.orm.public.User.where({ id: session.user.id }).first();
  const privacy = (user?.privacySettings as Record<string, unknown>) || {};

  await db.orm.public.User.where({ id: session.user.id }).update({
    privacySettings: {
      ...privacy,
      theme,
    } as unknown as Parameters<typeof db.orm.public.User.update>[0]["privacySettings"],
  });

  if (user?.username) {
    revalidatePath(`/${user.username}`);
  }
  revalidatePath("/settings");
  return { success: true, message: "themeUpdated" };
}

// ── 11. Update Active Custom Prompt ─────────────────────────────────

export async function updateActivePrompt(prompt: string | null): Promise<SettingsState> {
  const session = await auth();
  if (!session?.user?.id) return { error: "unauthorized" };

  const user = await db.orm.public.User.where({ id: session.user.id }).first();
  const privacy = (user?.privacySettings as Record<string, unknown>) || {};

  await db.orm.public.User.where({ id: session.user.id }).update({
    privacySettings: {
      ...privacy,
      activePrompt: prompt ? prompt.trim().slice(0, 150) : null,
    } as unknown as Parameters<typeof db.orm.public.User.update>[0]["privacySettings"],
  });

  if (user?.username) {
    revalidatePath(`/${user.username}`);
  }
  revalidatePath("/settings");
  return { success: true, message: "promptUpdated" };
}

// ── 12. Toggle Pin Message on Profile ────────────────────────────────

export async function togglePinMessage(messageId: string): Promise<SettingsState> {
  const session = await auth();
  if (!session?.user?.id) return { error: "unauthorized" };

  const user = await db.orm.public.User.where({ id: session.user.id }).first();
  const privacy = (user?.privacySettings as Record<string, unknown>) || {};

  const currentPinned = privacy.pinnedMessageId as string | undefined;
  const newPinned = currentPinned === messageId ? null : messageId;

  await db.orm.public.User.where({ id: session.user.id }).update({
    privacySettings: {
      ...privacy,
      pinnedMessageId: newPinned,
    } as unknown as Parameters<typeof db.orm.public.User.update>[0]["privacySettings"],
  });

  if (user?.username) {
    revalidatePath(`/${user.username}`);
  }
  revalidatePath("/inbox");
  return { success: true, data: { pinnedMessageId: newPinned } };
}
