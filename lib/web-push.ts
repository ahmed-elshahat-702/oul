import "server-only";
import webpush from "web-push";

const vapidPublicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
const vapidPrivateKey = process.env.VAPID_PRIVATE_KEY;
const vapidSubject = process.env.VAPID_SUBJECT || "mailto:support@oul.app";

if (vapidPublicKey && vapidPrivateKey) {
  webpush.setVapidDetails(vapidSubject, vapidPublicKey, vapidPrivateKey);
} else {
  console.warn("[WebPush] VAPID keys are missing. Web push notifications disabled.");
}

export interface PushNotificationPayload {
  title: string;
  body: string;
  icon?: string;
  badge?: string;
  url?: string;
  dir?: "auto" | "rtl" | "ltr";
}

export interface StoredPushSubscription {
  endpoint: string;
  keys: {
    p256dh: string;
    auth: string;
  };
  createdAt?: string;
  userAgent?: string;
}

/**
 * Send a web push notification to a specific push subscription.
 * Returns { success: boolean, shouldRemove: boolean }
 * If the subscription returned 404 or 410 Gone, shouldRemove will be true.
 */
export async function sendWebPush(
  subscription: StoredPushSubscription,
  payload: PushNotificationPayload,
): Promise<{ success: boolean; shouldRemove: boolean; error?: unknown }> {
  if (!vapidPublicKey || !vapidPrivateKey) {
    return { success: false, shouldRemove: false, error: "VAPID keys not configured" };
  }

  try {
    const pushSubscription = {
      endpoint: subscription.endpoint,
      keys: {
        p256dh: subscription.keys.p256dh,
        auth: subscription.keys.auth,
      },
    };

    await webpush.sendNotification(
      pushSubscription,
      JSON.stringify({
        title: payload.title,
        body: payload.body,
        icon: payload.icon || "/web-app-manifest-192x192.png",
        badge: payload.badge || "/web-app-manifest-192x192.png",
        url: payload.url || "/inbox",
        dir: payload.dir || "auto",
      }),
    );

    return { success: true, shouldRemove: false };
  } catch (error: unknown) {
    const statusCode = (error as { statusCode?: number })?.statusCode;
    // 404 Not Found or 410 Gone indicates subscription has expired or unsubscribed
    if (statusCode === 404 || statusCode === 410) {
      return { success: false, shouldRemove: true, error };
    }
    console.error("[WebPush] Error sending push notification:", error);
    return { success: false, shouldRemove: false, error };
  }
}
