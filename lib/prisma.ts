import type { Adapter, AdapterUser, AdapterAccount } from "next-auth/adapters";
import { db } from "@/prisma/db";

export { db };

/**
 * Auth.js adapter for Prisma 8 (@prisma/orm-postgres).
 * Handles account linking and user creation for OAuth (e.g. Google),
 * while working natively with the Prisma 8 data contract.
 */
export function Prisma8Adapter(): Adapter {
  return {
    async createUser(data: Omit<AdapterUser, "id">) {
      const user = await db.orm.public.User.create({
        email: data.email,
        avatarUrl: data.image ?? null,
        privacySettings: data.image ? { googleAvatarUrl: data.image } : null,
      });

      return {
        id: user.id,
        email: user.email,
        emailVerified: null,
        username: user.username,
        image: user.avatarUrl,
      } as AdapterUser;
    },

    async getUser(id: string) {
      const user = await db.orm.public.User.where({ id }).first();
      if (!user) return null;

      return {
        id: user.id,
        email: user.email,
        emailVerified: null,
        username: user.username,
        image: user.avatarUrl,
      } as AdapterUser;
    },

    async getUserByEmail(email: string) {
      const user = await db.orm.public.User.where({ email }).first();
      if (!user) return null;

      return {
        id: user.id,
        email: user.email,
        emailVerified: null,
        username: user.username,
        image: user.avatarUrl,
      } as AdapterUser;
    },

    async getUserByAccount({
      provider,
      providerAccountId,
    }: Pick<AdapterAccount, "provider" | "providerAccountId">) {
      const account = await db.orm.public.Account
        .where({ provider, providerAccountId })
        .first();
      if (!account) return null;

      const user = await db.orm.public.User.where({ id: account.userId }).first();
      if (!user) return null;

      return {
        id: user.id,
        email: user.email,
        emailVerified: null,
        username: user.username,
        image: user.avatarUrl,
      } as AdapterUser;
    },

    async linkAccount(account: AdapterAccount) {
      await db.orm.public.Account.create({
        userId: account.userId,
        type: account.type,
        provider: account.provider,
        providerAccountId: account.providerAccountId,
        refresh_token: account.refresh_token ?? null,
        access_token: account.access_token ?? null,
        expires_at: account.expires_at ?? null,
        token_type: account.token_type ?? null,
        scope: account.scope ?? null,
        id_token: account.id_token ?? null,
        session_state: account.session_state ? String(account.session_state) : null,
      });

      return account;
    },

    async unlinkAccount({
      provider,
      providerAccountId,
    }: Pick<AdapterAccount, "provider" | "providerAccountId">) {
      await db.orm.public.Account
        .where({ provider, providerAccountId })
        .delete();
    },

    async updateUser(data: Partial<AdapterUser> & Pick<AdapterUser, "id">) {
      const updates: Record<string, unknown> = {};
      if (data.email) updates.email = data.email;
      if (data.image !== undefined) updates.avatarUrl = data.image;
      if ((data as { username?: string }).username !== undefined) {
        updates.username = (data as { username?: string }).username;
      }

      if (Object.keys(updates).length > 0) {
        await db.orm.public.User.where({ id: data.id }).update(updates);
      }

      const user = await db.orm.public.User.where({ id: data.id }).first();
      if (!user) throw new Error("User not found");

      return {
        id: user.id,
        email: user.email,
        emailVerified: null,
        username: user.username,
        image: user.avatarUrl,
      } as AdapterUser;
    },
  };
}

// Fallback compatibility alias for any code expecting { prisma }
export const prisma = {
  user: {
    findUnique: async ({ where }: { where: { id?: string; email?: string } }) => {
      if (where.email) return db.orm.public.User.where({ email: where.email }).first();
      if (where.id) return db.orm.public.User.where({ id: where.id }).first();
      return null;
    },
  },
};
