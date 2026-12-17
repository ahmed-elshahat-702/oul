"use server";

import { db } from "@/prisma/db";
import { auth } from "@/auth";
import { revalidatePath } from "next/cache";
import { getRequestFingerprint } from "@/lib/fingerprint";
import { checkMessageRateLimit } from "@/lib/rate-limit";
import { containsBlockedKeyword } from "@/lib/keyword-filter";
import { uploadPublicAsset, deletePublicAsset } from "@/lib/s3-client";
import { enqueueModerationJob } from "@/lib/queue";
import { processModerationJob } from "@/lib/moderation";
import { validateUploadFile } from "@/lib/upload-validation";
import {
  captureAndSaveClues,
  getMessageClues,
  type SenderClues,
} from "@/lib/clues";

const MAX_MESSAGE_LENGTH = 1000;

// ── Types for useActionState ──────────────────────────────────────────

export type MessageState = {
  error?: string;
  success?: boolean;
  data?: { mediaUrl?: string; mediaType?: string };
} | null;

// ── Send message (anonymous, no auth required) ────────────────────────

export async function sendMessage(
  _prevState: MessageState,
  formData: FormData,
): Promise<MessageState> {
  const recipientUsername = formData.get("recipientUsername") as string;
  const content = formData.get("content") as string;

  // First protection on anonymous writes; raw request data is never persisted.
  const fingerprint = await getRequestFingerprint();
  if (!fingerprint || !recipientUsername) {
    console.warn("[sendMessage] Aborted: protection unavailable:", {
      hasFingerprint: Boolean(fingerprint),
      hasRecipient: Boolean(recipientUsername),
    });
    return { error: "protectionUnavailable" };
  }
  const rateLimit = await checkMessageRateLimit(fingerprint, recipientUsername);
  if (!rateLimit.allowed) {
    return {
      error:
        rateLimit.reason === "limited"
          ? "rateLimited"
          : "protectionUnavailable",
    };
  }
  if (!content) return { error: "messageEmpty" };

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

  // Capture senderId if the sender is authenticated (used only for their own outbox — never shown to recipient)
  const senderSession = await auth().catch(() => null);
  const authenticatedSenderId = senderSession?.user?.id ?? null;

  // Prevent authenticated user from messaging themselves
  if (
    authenticatedSenderId &&
    (authenticatedSenderId === recipient.id ||
      (recipient.username &&
        senderSession?.user?.username?.toLowerCase() ===
          recipient.username.toLowerCase()))
  ) {
    return { error: "cannotMessageSelf" };
  }

  const isBlocked = await db.orm.public.BlockedFingerprint.where({
    userId: recipient.id,
    fingerprint,
  }).first();
  if (isBlocked) return { error: "senderBlocked" };

  // Check privacy settings: does recipient accept messages?
  const privacy = recipient.privacySettings as {
    acceptMessages?: boolean;
    messagePrivacy?: "anyone" | "followers";
  } | null;
  if (
    privacy &&
    (privacy.acceptMessages === false || privacy.messagePrivacy === "followers")
  ) {
    return { error: "notAcceptingMessages" };
  }

  // Check recipient's word filters
  const wordFilters = await db.orm.public.WordFilter.where({
    userId: recipient.id,
  }).all();

  if (
    containsBlockedKeyword(
      content,
      wordFilters.map((filter) => filter.word),
    )
  )
    return { error: "messageFiltered" };

  // Check for custom prompt response
  const customPrompt = (formData.get("customPrompt") as string)?.trim();
  const finalContent = customPrompt
    ? `[سؤال: ${customPrompt}]\n\n${content.trim()}`
    : content.trim();

  // Create pending message record
  const created = await db.orm.public.Message.create({
    recipientId: recipient.id,
    content: finalContent,
    senderFingerprint: fingerprint,
    status: "pending",
    senderId: authenticatedSenderId,
  });

  // Capture safe sender clues in background
  captureAndSaveClues(created.id, recipient.id, fingerprint).catch(() => {});

  // Process moderation and dispatch push/email notifications immediately
  await processModerationJob(created.id, recipient.id);
  // Also enqueue for async queue processing if worker is configured
  await enqueueModerationJob(created.id, recipient.id);

  return { success: true };
}

// ── Reply to message (auth required, ownership verified) ───────────────

export async function replyToMessage(
  messageId: string,
  replyContent: string,
  isReplyPublic: boolean,
): Promise<MessageState> {
  const session = await auth();
  if (!session?.user?.id) return { error: "unauthorized" };

  const message = await db.orm.public.Message.where({ id: messageId }).first();
  if (!message || message.recipientId !== session.user.id)
    return { error: "unauthorized" };

  const trimmed = replyContent.trim();
  if (trimmed.length > MAX_MESSAGE_LENGTH) return { error: "messageTooLong" };

  await db.orm.public.Message.where({ id: messageId }).update({
    replyContent: trimmed || null,
    isReplyPublic: Boolean(isReplyPublic),
  });

  const user = await db.orm.public.User.where({ id: session.user.id }).first();
  if (user?.username) {
    revalidatePath(`/${user.username}`);
  }
  revalidatePath("/inbox");
  return { success: true };
}

// ── Delete reply (auth required, ownership verified) ───────────────────

export async function deleteReply(messageId: string): Promise<MessageState> {
  const session = await auth();
  if (!session?.user?.id) return { error: "unauthorized" };

  const message = await db.orm.public.Message.where({ id: messageId }).first();
  if (!message || message.recipientId !== session.user.id)
    return { error: "unauthorized" };

  // Best-effort cleanup of any media file stored
  if (message.replyMediaUrl) {
    try {
      await deletePublicAsset(message.replyMediaUrl);
    } catch {
      // Storage cleanup failure shouldn't block reply deletion
    }
  }

  await db.orm.public.Message.where({ id: messageId }).update({
    replyContent: null,
    isReplyPublic: false,
    replyMediaUrl: null,
    replyMediaType: null,
  });

  // If this message was pinned, clear pin
  const user = await db.orm.public.User.where({ id: session.user.id }).first();
  const privacy = (user?.privacySettings as Record<string, unknown>) || {};
  if (privacy.pinnedMessageId === messageId) {
    await db.orm.public.User.where({ id: session.user.id }).update({
      privacySettings: {
        ...privacy,
        pinnedMessageId: null,
      } as unknown as Parameters<
        typeof db.orm.public.User.update
      >[0]["privacySettings"],
    });
  }

  if (user?.username) {
    revalidatePath(`/${user.username}`);
  }
  revalidatePath("/inbox");
  return { success: true };
}

// ── Toggle public visibility on profile (with or without reply) ───────────

export async function toggleMessagePublic(
  messageId: string,
): Promise<MessageState & { isPublic?: boolean }> {
  const session = await auth();
  if (!session?.user?.id) return { error: "unauthorized" };

  const message = await db.orm.public.Message.where({ id: messageId }).first();
  if (!message || message.recipientId !== session.user.id)
    return { error: "unauthorized" };

  const nextPublic = !message.isReplyPublic;
  await db.orm.public.Message.where({ id: messageId }).update({
    isReplyPublic: nextPublic,
  });

  const user = await db.orm.public.User.where({ id: session.user.id }).first();
  if (user?.username) {
    revalidatePath(`/${user.username}`);
  }
  revalidatePath("/inbox");
  return { success: true, isPublic: nextPublic };
}

// ── Star / Favorite message (auth required, ownership verified) ─────────

export async function toggleStarMessage(
  messageId: string,
): Promise<MessageState> {
  const session = await auth();
  if (!session?.user?.id) return { error: "unauthorized" };

  const message = await db.orm.public.Message.where({ id: messageId }).first();
  if (!message || message.recipientId !== session.user.id)
    return { error: "unauthorized" };

  const newStatus = message.status === "starred" ? "approved" : "starred";
  await db.orm.public.Message.where({ id: messageId }).update({
    status: newStatus,
  });

  revalidatePath("/inbox");
  return { success: true };
}

// ── Report message (auth required, ownership verified) ─────────────────

export async function reportMessage(
  messageId: string,
  reason: string,
): Promise<MessageState> {
  const session = await auth();
  if (!session?.user?.id) return { error: "unauthorized" };

  const message = await db.orm.public.Message.where({ id: messageId }).first();
  if (!message || message.recipientId !== session.user.id)
    return { error: "unauthorized" };

  await db.orm.public.Report.create({
    messageId,
    reason: reason?.trim() || "inappropriate",
    status: "pending",
  });

  // Move message status to flagged so it's separated from the main inbox
  await db.orm.public.Message.where({ id: messageId }).update({
    status: "flagged",
  });

  revalidatePath("/inbox");
  return { success: true };
}

export async function uploadReplyMedia(
  messageId: string,
  formData: FormData,
): Promise<MessageState> {
  const session = await auth();
  if (!session?.user?.id) return { error: "unauthorized" };
  const message = await db.orm.public.Message.where({ id: messageId }).first();
  if (!message || message.recipientId !== session.user.id)
    return { error: "unauthorized" };
  const validation = await validateUploadFile(
    formData.get("media"),
    [
      "audio/mpeg",
      "audio/mp4",
      "audio/webm",
      "video/mp4",
      "video/webm",
      "image/jpeg",
      "image/png",
      "image/webp",
      "image/gif",
    ],
    15 * 1024 * 1024,
  );
  if (validation.error) {
    return {
      error:
        validation.error === "invalidFileType"
          ? "invalidMedia"
          : validation.error,
    };
  }

  const previousMediaUrl = message.replyMediaUrl;
  let url: string;
  try {
    url = await uploadPublicAsset({
      key: `replies/${session.user.id}/${message.id}/${crypto.randomUUID()}.${validation.file.extension}`,
      body: validation.file.body,
      contentType: validation.file.contentType,
    });
  } catch {
    return { error: "storageUnavailable" };
  }

  try {
    await db.orm.public.Message.where({ id: message.id }).update({
      replyMediaUrl: url,
      replyMediaType: validation.file.contentType,
    });
  } catch (error) {
    await deletePublicAsset(url);
    throw error;
  }

  if (previousMediaUrl && previousMediaUrl !== url) {
    await deletePublicAsset(previousMediaUrl);
  }

  revalidatePath("/inbox");
  return {
    success: true,
    data: { mediaUrl: url, mediaType: validation.file.contentType },
  };
}

export async function blockSender(messageId: string): Promise<MessageState> {
  const session = await auth();
  if (!session?.user?.id) return { error: "unauthorized" };
  const message = await db.orm.public.Message.where({ id: messageId }).first();
  if (!message || message.recipientId !== session.user.id)
    return { error: "unauthorized" };

  const existing = await db.orm.public.BlockedFingerprint.where({
    userId: session.user.id,
    fingerprint: message.senderFingerprint,
  }).first();
  if (!existing) {
    await db.orm.public.BlockedFingerprint.create({
      userId: session.user.id,
      fingerprint: message.senderFingerprint,
    });
  }
  revalidatePath("/inbox");
  revalidatePath("/settings");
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

  // Soft-delete for recipient: preserves the row so sender's outbox is unaffected
  await db.orm.public.Message.where({ id: messageId }).update({
    recipientDeleted: true,
  });

  // If deleted message was pinned, clear pinnedMessageId from user settings
  const user = await db.orm.public.User.where({ id: session.user.id }).first();
  const privacy = (user?.privacySettings as Record<string, unknown>) || {};
  if (privacy.pinnedMessageId === messageId) {
    await db.orm.public.User.where({ id: session.user.id }).update({
      privacySettings: {
        ...privacy,
        pinnedMessageId: null,
      } as unknown as Parameters<
        typeof db.orm.public.User.update
      >[0]["privacySettings"],
    });
  }

  if (user?.username) {
    revalidatePath(`/${user.username}`);
  }
  revalidatePath("/inbox");
  return { success: true };
}

// ── Fetch Safe Sender Clues (auth required, ownership verified) ─────────

export async function fetchMessageCluesAction(
  messageId: string,
): Promise<{ success: boolean; clues?: SenderClues | null }> {
  const session = await auth();
  if (!session?.user?.id) return { success: false };

  const message = await db.orm.public.Message.where({ id: messageId }).first();
  if (!message || message.recipientId !== session.user.id) {
    return { success: false };
  }

  const clues = await getMessageClues(
    message.id,
    message.recipientId,
    message.senderFingerprint,
  );
  return { success: true, clues };
}

// ── Fetch Sent Messages (auth required) ────────────────────────────────

export type SentMessageData = {
  id: string;
  content: string;
  createdAt: Date;
  status: string;
  recipientUsername: string;
  replyContent?: string | null;
  isReplyPublic?: boolean;
};

export async function fetchSentMessagesAction(): Promise<SentMessageData[]> {
  const session = await auth();
  if (!session?.user?.id) return [];

  const sent = await db.orm.public.Message.where({
    senderId: session.user.id,
    senderDeleted: false,
  })
    .orderBy((m) => m.createdAt.desc())
    .all();

  // Batch-resolve recipient usernames
  const recipientIds = [...new Set(sent.map((m) => m.recipientId))];
  const recipients =
    recipientIds.length > 0
      ? await db.orm.public.User.where((u) => u.id.in(recipientIds)).all()
      : [];

  const recipientMap = new Map(recipients.map((u) => [u.id, u.username ?? ""]));

  return sent.map((m) => ({
    id: m.id,
    content: m.content,
    createdAt: m.createdAt ? new Date(m.createdAt.toString()) : new Date(),
    status: m.status,
    recipientUsername: recipientMap.get(m.recipientId) ?? "",
    replyContent: m.replyContent,
    isReplyPublic: m.isReplyPublic,
  }));
}

// ── Delete sent message for sender only (recipient keeps it) ────────────

export async function deleteSentForMe(
  messageId: string,
): Promise<MessageState> {
  const session = await auth();
  if (!session?.user?.id) return { error: "unauthorized" };

  const message = await db.orm.public.Message.where({ id: messageId }).first();
  if (!message) return { error: "notFound" };

  // Ownership: sender must be the current user
  if (message.senderId !== session.user.id) return { error: "unauthorized" };

  await db.orm.public.Message.where({ id: messageId }).update({
    senderDeleted: true,
  });

  revalidatePath("/inbox");
  return { success: true };
}

// ── Delete sent message for everyone (hard delete, recipient loses it too) ──

export async function deleteSentForEveryone(
  messageId: string,
): Promise<MessageState> {
  const session = await auth();
  if (!session?.user?.id) return { error: "unauthorized" };

  const message = await db.orm.public.Message.where({ id: messageId }).first();
  if (!message) return { error: "notFound" };

  // Ownership: sender must be the current user
  if (message.senderId !== session.user.id) return { error: "unauthorized" };

  // Hard delete — cascades to reports table, removes from recipient's inbox too
  await db.orm.public.Message.where({ id: messageId }).delete();

  revalidatePath("/inbox");
  return { success: true };
}
