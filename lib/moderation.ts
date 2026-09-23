import "server-only";
import { db } from "@/prisma/db";
// import { sendNewMessageNotificationEmail } from "@/lib/email";
import { sendPushToUser } from "@/lib/web-push";

/**
 * Moderation job processing function.
 * Called by the background worker or directly as a fallback.
 * (Toxicity classification hook left open for future external API integration).
 */
export async function processModerationJob(
  messageId: string,
  recipientId: string,
): Promise<boolean> {
  try {
    const message = await db.orm.public.Message.where({
      id: messageId,
    }).first();
    if (!message) return false;

    // Currently sets status to approved (toxicity classifier can be plugged in here)
    await db.orm.public.Message.where({ id: messageId }).update({
      status: "approved",
    });

    /* [Email notifications paused temporarily - re-enable when ready]
    // Send email notification if recipient has enabled it
    const recipient = await db.orm.public.User.where({
      id: recipientId,
    }).first();
    if (recipient?.email) {
      const privacy =
        (recipient.privacySettings as Record<string, unknown>) || {};
      if (privacy.emailNotifications === true) {
        const appUrl = process.env.AUTH_URL || "http://localhost:3000";
        await sendNewMessageNotificationEmail({
          recipientEmail: recipient.email,
          recipientUsername: recipient.username,
          appUrl,
        });
      }
    }
    */

    // Send push notification if recipient has active push subscriptions
    await sendPushToUser(recipientId, {
      title: "وصلتك رسالة جديدة! 💬",
      body: "شخص ما أرسل لك رسالة جديدة في صراحتك",
      url: "/inbox",
    });

    return true;
  } catch (error) {
    console.error(
      "Error processing moderation job for message",
      messageId,
      error,
    );
    return false;
  }
}
