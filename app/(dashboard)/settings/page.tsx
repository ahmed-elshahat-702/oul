import { db } from "@/prisma/db";
import { requireCompleteProfile } from "@/lib/auth-helpers";
import { getLocale } from "@/lib/get-locale";
import { getDictionary } from "@/i18n/get-dictionary";
import SettingsClient from "@/components/settings-client";
import type { Metadata } from "next";

export async function generateMetadata(): Promise<Metadata> {
  const dict = await getDictionary(await getLocale());
  return { title: `${dict.settings.title} - ${dict.common.appName}` };
}

function calculateUsernameCooldown(lastUsernameChange?: string) {
  if (!lastUsernameChange) return { canChangeUsername: true, daysUntilUsernameChange: 0 };
  const diffMs = Date.now() - new Date(lastUsernameChange).getTime();
  const thirtyDaysMs = 30 * 24 * 60 * 60 * 1000;
  if (diffMs < thirtyDaysMs) {
    return {
      canChangeUsername: false,
      daysUntilUsernameChange: Math.ceil(
        (thirtyDaysMs - diffMs) / (24 * 60 * 60 * 1000),
      ),
    };
  }
  return { canChangeUsername: true, daysUntilUsernameChange: 0 };
}

export default async function SettingsPage() {
  const session = await requireCompleteProfile();
  const locale = await getLocale();
  const dict = await getDictionary(locale);

  // Fetch full user record from database
  const user = await db.orm.public.User.where({
    id: session.user.id,
  }).first();

  if (!user) {
    throw new Error("User not found");
  }

  // Check if user has a Google OAuth account linked
  const googleAccount = await db.orm.public.Account.where({
    userId: session.user.id,
    provider: "google",
  }).first();

  // Fetch user word filters
  const rawWordFilters = await db.orm.public.WordFilter.where({
    userId: session.user.id,
  })
    .orderBy((f) => f.createdAt.desc())
    .all();

  // Fetch blocked fingerprints
  const rawBlocked = await db.orm.public.BlockedFingerprint.where({
    userId: session.user.id,
  })
    .orderBy((b) => b.createdAt.desc())
    .all();

  const wordFilters = rawWordFilters.map((f) => ({
    id: f.id,
    word: f.word,
    createdAt: f.createdAt ? f.createdAt.toString() : new Date().toISOString(),
  }));

  const blockedSenders = rawBlocked.map((b) => ({
    id: b.id,
    fingerprint: b.fingerprint,
    createdAt: b.createdAt ? b.createdAt.toString() : new Date().toISOString(),
  }));

  // Calculate 30-day username cooldown
  const privacy = (user.privacySettings as Record<string, unknown>) || {};
  const lastUsernameChange = privacy.lastUsernameChange as string | undefined;
  const { canChangeUsername, daysUntilUsernameChange } =
    calculateUsernameCooldown(lastUsernameChange);

  // Detect Google avatar availability
  const googleAvatarUrl =
    (privacy.googleAvatarUrl as string | undefined) ||
    (session.user?.image &&
    (session.user.image.includes("googleusercontent.com") ||
      session.user.image.includes("google.com"))
      ? session.user.image
      : null) ||
    (user.avatarUrl?.includes("googleusercontent.com") ||
    user.avatarUrl?.includes("google.com")
      ? user.avatarUrl
      : null);
  const hasGoogleAvatar = Boolean(googleAvatarUrl || googleAccount);

  const userData = {
    id: user.id,
    username: user.username,
    email: user.email,
    avatarUrl: user.avatarUrl,
    bio: user.bio,
    privacySettings: user.privacySettings as {
      acceptMessages?: boolean;
      emailNotifications?: boolean;
      pushNotifications?: boolean;
      lastUsernameChange?: string;
      googleAvatarUrl?: string;
      theme?: string;
      activePrompt?: string;
      pinnedMessageId?: string;
    } | null,
    createdAt: user.createdAt
      ? user.createdAt.toString()
      : new Date().toISOString(),
    canChangeUsername,
    daysUntilUsernameChange,
    hasGoogleAvatar,
    googleAvatarUrl,
  };

  return (
    <SettingsClient
      dict={dict}
      user={userData}
      wordFilters={wordFilters}
      blockedSenders={blockedSenders}
      locale={locale}
    />
  );
}
