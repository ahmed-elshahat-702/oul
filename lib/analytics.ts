import "server-only";
import { db } from "@/prisma/db";
import { getRequestFingerprint } from "@/lib/fingerprint";

/** Records at most one anonymous, non-reversible profile visit per day. */
export async function recordProfileVisit(recipientId: string) {
  const fingerprint = await getRequestFingerprint();
  if (!fingerprint) return;
  const now = new Date();
  const visitedDay = now.toISOString().slice(0, 10);
  const existing = await db.orm.public.ProfileVisit.where({ recipientId, visitorFingerprint: fingerprint, visitedDay }).first();
  if (!existing) {
    await db.orm.public.ProfileVisit.create({ recipientId, visitorFingerprint: fingerprint, visitedDay, visitedHour: now.getUTCHours() });
  }
}
