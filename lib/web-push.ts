import "server-only";
import webpush from "web-push";
import { db } from "@/prisma/db";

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

/**
 * Send push notifications to all valid subscriptions for a specific user ID.
 * Automatically cleans up any subscriptions that return 404 or 410 (expired/uninstalled).
 */
export async function sendPushToUser(
  userId: string,
  payload: PushNotificationPayload,
): Promise<{ sent: number; failed: number }> {
  try {
    const user = await db.orm.public.User.where({ id: userId }).first();
    if (!user) return { sent: 0, failed: 0 };

    const privacy = (user.privacySettings as Record<string, unknown>) || {};
    // If user explicitly disabled push notifications, do not send
    if (privacy.pushNotifications === false) {
      return { sent: 0, failed: 0 };
    }

    const subscriptions = (privacy.pushSubscriptions as StoredPushSubscription[]) || [];
    if (!subscriptions || subscriptions.length === 0) {
      return { sent: 0, failed: 0 };
    }

    let sent = 0;
    let failed = 0;
    const endpointsToRemove: string[] = [];

    await Promise.all(
      subscriptions.map(async (sub) => {
        const res = await sendWebPush(sub, payload);
        if (res.success) {
          sent++;
        } else {
          failed++;
          if (res.shouldRemove) {
            endpointsToRemove.push(sub.endpoint);
          }
        }
      }),
    );

    // Prune invalid / expired endpoints
    if (endpointsToRemove.length > 0) {
      const remainingSubs = subscriptions.filter(
        (s) => !endpointsToRemove.includes(s.endpoint),
      );
      await db.orm.public.User.where({ id: userId }).update({
        privacySettings: {
          ...privacy,
          pushSubscriptions: remainingSubs,
          ...(remainingSubs.length === 0 ? { pushNotifications: false } : {}),
        } as unknown as Parameters<typeof db.orm.public.User.update>[0]["privacySettings"],
      });
    }

    return { sent, failed };
  } catch (error) {
    console.error("[Push Notifications] Error in sendPushToUser:", error);
    return { sent: 0, failed: 0 };
  }
}
