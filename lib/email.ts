import "server-only";
import { Resend } from "resend";

export async function sendNewMessageNotificationEmail({
  recipientEmail,
  recipientUsername,
  appUrl,
}: {
  recipientEmail: string;
  recipientUsername?: string | null;
  appUrl: string;
}) {
  const apiKey = process.env["RESEND_API_KEY"];
  if (!apiKey) {
    // Graceful no-op when RESEND_API_KEY is not configured
    return { success: false, reason: "no_api_key" };
  }

  try {
    const resend = new Resend(apiKey);
    const inboxUrl = `${appUrl.replace(/\/$/, "")}/inbox`;

    const { error } = await resend.emails.send({
      from: process.env["EMAIL_FROM"] || "قول <notifications@resend.dev>",
      to: [recipientEmail],
      subject: "وصلتك رسالة مجهولة جديدة على قول! ✉️",
      html: `
        <div dir="rtl" style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; background-color: #f9fafb; border-radius: 16px;">
          <div style="background-color: #ffffff; padding: 32px; border-radius: 12px; border: 1px solid #e5e7eb; text-align: center;">
            <h1 style="color: #4f46e5; margin-bottom: 16px; font-size: 26px;">قول ✉️</h1>
            <h2 style="color: #111827; font-size: 20px; font-weight: 600; margin-bottom: 12px;">
              مرحباً ${recipientUsername ? `@${recipientUsername}` : ""} 👋
            </h2>
            <p style="color: #4b5563; font-size: 16px; line-height: 1.6; margin-bottom: 24px;">
              وصلتك رسالة مجهولة جديدة وصريحة في صندوق رسائلك الخاص على منصة <strong>قول</strong>.
            </p>
            <a href="${inboxUrl}" style="display: inline-block; background-color: #4f46e5; color: #ffffff; text-decoration: none; padding: 12px 28px; border-radius: 10px; font-size: 16px; font-weight: 600;">
              قراءة الرسالة في الصندوق
            </a>
            <hr style="border: none; border-top: 1px solid #f3f4f6; margin: 32px 0 20px;" />
            <p style="color: #9ca3af; font-size: 12px; margin: 0;">
              تلقيت هذا البريد لأنك فعّلت إشعارات البريد في إعدادات حسابك على قول.
            </p>
          </div>
        </div>
      `,
    });

    if (error) {
      console.warn("Failed to send notification email via Resend:", error);
      return { success: false, error };
    }

    return { success: true };
  } catch (err) {
    console.warn("Error invoking Resend notification:", err);
    return { success: false, error: err };
  }
}
