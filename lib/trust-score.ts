import "server-only";
import { db } from "@/prisma/db";

/** Returns a 0–100 abuse-resistance signal without exposing a fingerprint. */
export async function getSenderTrustScore(recipientId: string, fingerprint: string) {
  const history = await db.orm.public.Message.where({ recipientId, senderFingerprint: fingerprint }).all();
  if (history.length === 0) return 50;
  const flagged = history.filter((message) => message.status === "flagged").length;
  const approved = history.filter((message) => message.status === "approved" || message.status === "read" || message.status === "starred").length;
  return Math.max(0, Math.min(100, 50 + approved * 10 - flagged * 35));
}
