import { cache } from "react";
import { db } from "@/prisma/db";

/**
 * Cached helper to fetch a user profile by username.
 * Deduplicates multiple fetches within the same request lifecycle (e.g. layout + page + metadata).
 */
export const getUserByUsername = cache(async (username: string) => {
  if (!username) return null;
  return await db.orm.public.User.where({ username }).first();
});
