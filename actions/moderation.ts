"use server";

import { db } from "@/prisma/db";
import { auth } from "@/auth";
import { revalidatePath } from "next/cache";
import { sendNewMessageNotificationEmail } from "@/lib/email";

export type ModerationState = {
  success?: boolean;
  error?: string;
  message?: string;
} | null;

/**
 * Moderation job processing function.
 * Called by the background worker or directly as a fallback.
 * (Toxicity classification hook left open for future integration as requested).
 */
export async function processModerationJob(messageId: string, recipientId: string) {
  try {
    const message = await db.orm.public.Message.where({ id: messageId }).first();
    if (!message) return false;

    // Currently sets status to approved (toxicity classifier will be plugged in here later)
    await db.orm.public.Message.where({ id: messageId }).update({
      status: "approved",
    });

    // Send email notification if recipient has enabled it
    const recipient = await db.orm.public.User.where({ id: recipientId }).first();
    if (recipient?.email) {
      const privacy = (recipient.privacySettings as Record<string, unknown>) || {};
      if (privacy.emailNotifications === true) {
        const appUrl = process.env["AUTH_URL"] || "http://localhost:3000";
        await sendNewMessageNotificationEmail({
          recipientEmail: recipient.email,
          recipientUsername: recipient.username,
          appUrl,
        });
      }
    }

    return true;
  } catch (error) {
    console.error("Error processing moderation job for message", messageId, error);
    return false;
  }
}

/**
 * Dismiss a report and restore the message to approved.
 * Security invariant: only the recipient who owns the reported message can perform this.
 */
export async function dismissReportAction(reportId: string): Promise<ModerationState> {
  const session = await auth();
  if (!session?.user?.id) {
    return { error: "unauthorized" };
  }

  const report = await db.orm.public.Report.where({ id: reportId }).first();
  if (!report) {
    return { error: "notFound" };
  }

  const message = await db.orm.public.Message.where({ id: report.messageId }).first();
  if (!message || message.recipientId !== session.user.id) {
    return { error: "unauthorized" };
  }

  // Update report to reviewed
  await db.orm.public.Report.where({ id: reportId }).update({
    status: "reviewed",
    reviewedAt: new Date(),
  });

  // Restore message status to approved
  await db.orm.public.Message.where({ id: message.id }).update({
    status: "approved",
  });

  revalidatePath("/inbox");
  return { success: true, message: "reportDismissed" };
}

/**
 * Approve a flagged message directly from the inbox.
 */
export async function approveFlaggedMessageAction(messageId: string): Promise<ModerationState> {
  const session = await auth();
  if (!session?.user?.id) {
    return { error: "unauthorized" };
  }

  const message = await db.orm.public.Message.where({ id: messageId }).first();
  if (!message || message.recipientId !== session.user.id) {
    return { error: "unauthorized" };
  }

  await db.orm.public.Message.where({ id: messageId }).update({
    status: "approved",
  });

  revalidatePath("/inbox");
  return { success: true };
}
