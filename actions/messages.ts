"use server";

import { db } from "@/prisma/db";
import { auth } from "@/auth";
import { revalidatePath } from "next/cache";

const MAX_MESSAGE_LENGTH = 1000;

// ── Types for useActionState ──────────────────────────────────────────

export type MessageState = { error?: string; success?: boolean } | null;

// ── Send message (anonymous, no auth required) ────────────────────────

export async function sendMessage(
  _prevState: MessageState,
  formData: FormData,
): Promise<MessageState> {
  const recipientUsername = formData.get("recipientUsername") as string;
  const content = formData.get("content") as string;

  if (!recipientUsername || !content) {
    return { error: "messageEmpty" };
  }

  if (content.trim().length === 0) {
    return { error: "messageEmpty" };
  }

  if (content.length > MAX_MESSAGE_LENGTH) {
    return { error: "messageTooLong" };
  }

  // Look up recipient by username — never trust client IDs
  const recipient = await db.orm.public.User.where({
    username: recipientUsername,
  }).first();

  if (!recipient) {
    return { error: "userNotFound" };
  }

  // Check privacy settings: does recipient accept messages?
  const privacy = recipient.privacySettings as { acceptMessages?: boolean } | null;
  if (privacy && privacy.acceptMessages === false) {
    return { error: "notAcceptingMessages" };
  }

  // Check recipient's word filters
  const wordFilters = await db.orm.public.WordFilter.where({
    userId: recipient.id,
  }).all();

  const lowerContent = content.toLowerCase();
  for (const filter of wordFilters) {
    if (lowerContent.includes(filter.word.toLowerCase())) {
      return { error: "messageFiltered" };
    }
  }

  // Create message with status = approved (Phase 1, no moderation queue yet)
  // Placeholder fingerprint until Phase 2
  await db.orm.public.Message.create({
    recipientId: recipient.id,
    content: content.trim(),
    senderFingerprint: "placeholder-no-fingerprint-yet",
    status: "approved",
  });

  return { success: true };
}

// ── Delete message (auth required, ownership verified) ────────────────

export async function deleteMessage(messageId: string): Promise<MessageState> {
  const session = await auth();
  if (!session?.user?.id) {
    return { error: "unauthorized" };
  }

  // Ownership check: verify message belongs to current user
  const message = await db.orm.public.Message.where({ id: messageId }).first();
  if (!message) {
    return { error: "notFound" };
  }

  // Security invariant: recipientId === session.user.id
  if (message.recipientId !== session.user.id) {
    return { error: "unauthorized" };
  }

  await db.orm.public.Message.where({ id: messageId }).delete();

  revalidatePath("/inbox");
  return { success: true };
}
