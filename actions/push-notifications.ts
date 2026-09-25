"use server";

import { db } from "@/prisma/db";
import { auth } from "@/auth";
import {
  sendPushToUser,
  StoredPushSubscription,
} from "@/lib/web-push";

export { sendPushToUser };

export type PushSubscriptionPayload = {
  endpoint: string;
  keys: {
    p256dh: string;
    auth: string;
  };
};

/**
 * Save or update a Web Push subscription for the authenticated user.
 */
export async function saveSubscription(
  sub: PushSubscriptionPayload,
  userAgent?: string,
): Promise<{ success: boolean; error?: string }> {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return { success: false, error: "unauthorized" };
    }

    if (!sub || !sub.endpoint || !sub.keys?.p256dh || !sub.keys?.auth) {
      return { success: false, error: "invalidSubscription" };
    }

    const user = await db.orm.public.User.where({ id: session.user.id }).first();
    if (!user) {
      return { success: false, error: "userNotFound" };
    }

    const privacy = (user.privacySettings as Record<string, unknown>) || {};
    const existingSubs = (privacy.pushSubscriptions as StoredPushSubscription[]) || [];

    // Filter out existing endpoint to prevent duplicates
    const filteredSubs = existingSubs.filter((s) => s.endpoint !== sub.endpoint);

    const newSub: StoredPushSubscription = {
      endpoint: sub.endpoint,
      keys: {
        p256dh: sub.keys.p256dh,
        auth: sub.keys.auth,
      },
      createdAt: new Date().toISOString(),
      userAgent: userAgent || "unknown",
    };

    const updatedSubs = [...filteredSubs, newSub];

    await db.orm.public.User.where({ id: session.user.id }).update({
      privacySettings: {
        ...privacy,
        pushSubscriptions: updatedSubs,
        pushNotifications: true,
      } as unknown as Parameters<typeof db.orm.public.User.update>[0]["privacySettings"],
    });

    return { success: true };
  } catch (error) {
    console.error("[Push Notifications] Error saving subscription:", error);
    return { success: false, error: "serverError" };
  }
}

/**
 * Remove a Web Push subscription for the authenticated user.
 */
export async function removeSubscription(
  endpoint: string,
): Promise<{ success: boolean; error?: string }> {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return { success: false, error: "unauthorized" };
    }

    if (!endpoint) {
      return { success: false, error: "invalidEndpoint" };
    }

    const user = await db.orm.public.User.where({ id: session.user.id }).first();
    if (!user) {
      return { success: false, error: "userNotFound" };
    }

    const privacy = (user.privacySettings as Record<string, unknown>) || {};
    const existingSubs = (privacy.pushSubscriptions as StoredPushSubscription[]) || [];

    const updatedSubs = existingSubs.filter((s) => s.endpoint !== endpoint);

    await db.orm.public.User.where({ id: session.user.id }).update({
      privacySettings: {
        ...privacy,
        pushSubscriptions: updatedSubs,
        // If no more subscriptions remain, keep flag or set false
        ...(updatedSubs.length === 0 ? { pushNotifications: false } : {}),
      } as unknown as Parameters<typeof db.orm.public.User.update>[0]["privacySettings"],
    });

    return { success: true };
  } catch (error) {
    console.error("[Push Notifications] Error removing subscription:", error);
    return { success: false, error: "serverError" };
  }
}

/**
 * Toggle push notifications on or off in privacySettings.
 */
export async function togglePushNotifications(
  enabled: boolean,
): Promise<{ success: boolean; error?: string }> {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return { success: false, error: "unauthorized" };
    }

    const user = await db.orm.public.User.where({ id: session.user.id }).first();
    if (!user) {
      return { success: false, error: "userNotFound" };
    }

    const privacy = (user.privacySettings as Record<string, unknown>) || {};

    await db.orm.public.User.where({ id: session.user.id }).update({
      privacySettings: {
        ...privacy,
        pushNotifications: enabled,
      },
    });

    return { success: true };
  } catch (error) {
    console.error("[Push Notifications] Error toggling push notifications:", error);
    return { success: false, error: "serverError" };
  }
}

/**
 * Send a test push notification to all devices registered to the authenticated user.
 */
export async function sendTestNotificationAction(): Promise<{
  success: boolean;
  sentCount: number;
  error?: string;
}> {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return { success: false, sentCount: 0, error: "unauthorized" };
    }

    const result = await sendPushToUser(session.user.id, {
      title: "إشعار تجريبي من قول 🔔",
      body: "تهانينا! الإشعارات الفورية تعمل بنجاح على جهازك.",
      url: "/settings",
    });

    return { success: true, sentCount: result.sent };
  } catch (error) {
    console.error("[Push Notifications] Error sending test notification:", error);
    return { success: false, sentCount: 0, error: "serverError" };
  }
}
