import "server-only";
import { db } from "@/prisma/db";
import { sendNewMessageNotificationEmail } from "@/lib/email";
import { sendPushToUser } from "@/lib/web-push";

/**
 * Classify toxicity using Google Perspective API or Gemini API fallback.
 */
export async function classifyMessageToxicity(
  text: string,
): Promise<{ isToxic: boolean; score: number }> {
  // 1. Google Perspective API
  const perspectiveKey = process.env.PERSPECTIVE_API_KEY;
  if (perspectiveKey) {
    try {
      const res = await fetch(
        `https://commentanalyzer.googleapis.com/v1alpha1/comments:analyze?key=${perspectiveKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            comment: { text },
            languages: ["ar", "en"],
            requestedAttributes: {
              TOXICITY: {},
              SEVERE_TOXICITY: {},
              THREAT: {},
              INSULT: {},
              PROFANITY: {},
            },
          }),
        },
      );
      if (res.ok) {
        const data = await res.json();
        const toxicity =
          data.attributeScores?.TOXICITY?.summaryScore?.value ?? 0;
        const severe =
          data.attributeScores?.SEVERE_TOXICITY?.summaryScore?.value ?? 0;
        const threat = data.attributeScores?.THREAT?.summaryScore?.value ?? 0;
        const maxScore = Math.max(toxicity, severe, threat);
        return { isToxic: maxScore >= 0.7, score: maxScore };
      }
    } catch (err) {
      console.warn("[Moderation] Perspective API request error:", err);
    }
  }

  // 2. Google Gemini API fallback
  const geminiKey = process.env.GEMINI_API_KEY;
  if (geminiKey) {
    try {
      const prompt = `You are a content safety classifier for an anonymous messaging platform. Analyze the following message in Arabic or English. If it contains severe toxicity, harassment, threats, or sexual abuse, flag it.
Respond with strictly valid JSON: {"isToxic": boolean, "score": number between 0.0 and 1.0}
Message: ${JSON.stringify(text)}`;

      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${geminiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: {
              responseMimeType: "application/json",
              temperature: 0.1,
            },
          }),
        },
      );
      console.log(res);
      if (res.ok) {
        const data = await res.json();
        const rawJson = data.candidates?.[0]?.content?.parts?.[0]?.text;
        if (rawJson) {
          const parsed = JSON.parse(rawJson);
          return {
            isToxic: Boolean(parsed.isToxic),
            score:
              typeof parsed.score === "number"
                ? parsed.score
                : parsed.isToxic
                  ? 0.8
                  : 0.1,
          };
        }
      }
    } catch (err) {
      console.warn("[Moderation] Gemini API request error:", err);
    }
  }

  // Fallback if no external AI API key is configured
  return { isToxic: false, score: 0 };
}

/**
 * Moderation job processing function.
 * Called by the background worker or directly by the send server action.
 * Idempotent: checks status so already-processed messages are not notified twice.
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

    // Idempotency: skip if already reviewed, approved or flagged
    if (message.status !== "pending") {
      return true;
    }

    // Run AI toxicity classification
    const { isToxic, score } = await classifyMessageToxicity(message.content);

    if (isToxic) {
      // Flag message without notifying recipient
      await db.orm.public.Message.where({ id: messageId }).update({
        status: "flagged",
        toxicityScore: score,
      });
      return true;
    }

    // Approve clean message
    await db.orm.public.Message.where({ id: messageId }).update({
      status: "approved",
      toxicityScore: score,
    });

    // Send push notification if recipient has active push subscriptions
    await sendPushToUser(recipientId, {
      title: "وصلتك رسالة جديدة! 💬",
      body: "شخص ما أرسل لك رسالة جديدة في صراحتك",
      url: "/inbox",
    });

    // Optional email notification if recipient enabled it and RESEND_API_KEY is configured
    if (process.env.RESEND_API_KEY) {
      try {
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
      } catch (err) {
        console.warn("[Moderation] Email notification error:", err);
      }
    }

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
