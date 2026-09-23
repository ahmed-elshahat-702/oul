import { auth as neonAuth } from "@/lib/auth/server";
import { db } from "@/prisma/db";

export type SessionUser = {
  id: string;
  email: string;
  username: string | null;
  name?: string | null;
  image?: string | null;
  avatarUrl?: string | null;
};

export type AppSession = {
  user: SessionUser;
  session: unknown;
};

/**
 * Retrieves the current session from Neon Auth, and synchronizes
 * or merges the application profile from the database (`users` table).
 * Also ensures Google OAuth avatars are properly captured and synced.
 */
export async function auth(): Promise<AppSession | null> {
  try {
    const { data } = await neonAuth.getSession();
    if (!data?.user) return null;

    const neonUser = data.user;

    // Look up application user in database
    let dbUser = await db.orm.public.User.where({ id: neonUser.id }).first();

    if (!dbUser && neonUser.email) {
      dbUser = await db.orm.public.User.where({ email: neonUser.email }).first();
    }

    // Sync Google / OAuth avatar if available from Neon Auth
    if (dbUser && neonUser.image) {
      const privacy = (dbUser.privacySettings as Record<string, unknown>) || {};
      const updates: Record<string, unknown> = {};

      // Ensure googleAvatarUrl is always preserved in privacySettings
      if (privacy.googleAvatarUrl !== neonUser.image) {
        updates.privacySettings = {
          ...privacy,
          googleAvatarUrl: neonUser.image,
        };
      }

      // If user has no custom avatar set, automatically use their Google avatar
      if (!dbUser.avatarUrl) {
        updates.avatarUrl = neonUser.image;
      }

      if (Object.keys(updates).length > 0) {
        await db.orm.public.User.where({ id: dbUser.id }).update(updates);
        dbUser = await db.orm.public.User.where({ id: dbUser.id }).first();
      }
    }

    // First-time user (e.g. from Google OAuth): initialize user record in database
    if (!dbUser && neonUser.email) {
      dbUser = await db.orm.public.User.create({
        id: neonUser.id,
        email: neonUser.email,
        avatarUrl: neonUser.image ?? null,
        privacySettings: neonUser.image ? { googleAvatarUrl: neonUser.image } : null,
      });
    }

    const effectiveAvatar = dbUser?.avatarUrl || neonUser.image || null;

    return {
      session: data.session,
      user: {
        id: dbUser?.id ?? neonUser.id,
        email: neonUser.email,
        name: neonUser.name ?? dbUser?.username ?? null,
        image: neonUser.image ?? effectiveAvatar,
        username: dbUser?.username ?? null,
        avatarUrl: effectiveAvatar,
      },
    };
  } catch (error) {
    console.error("Error retrieving Neon Auth session:", error);
    return null;
  }
}

export { neonAuth };
