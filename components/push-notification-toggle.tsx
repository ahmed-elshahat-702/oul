"use client";

import { useState, useEffect, useTransition } from "react";
import type { Dictionary } from "@/i18n/get-dictionary";
import {
  saveSubscription,
  removeSubscription,
  sendTestNotificationAction,
} from "@/actions/push-notifications";
import { toast } from "@/components/ui/toast";

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export default function PushNotificationToggle({ dict }: { dict: Dictionary }) {
  const [isSupported, setIsSupported] = useState(false);
  const [permission, setPermission] = useState<NotificationPermission | null>(null);
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSendingTest, startSendingTest] = useTransition();

  useEffect(() => {
    if (
      typeof window !== "undefined" &&
      "serviceWorker" in navigator &&
      "PushManager" in window
    ) {
      setIsSupported(true);
      setPermission(Notification.permission);

      navigator.serviceWorker
        .register("/sw.js")
        .then((reg) => reg.pushManager.getSubscription())
        .then((sub) => {
          setIsSubscribed(!!sub);
        })
        .catch((err) => {
          console.error("Service worker registration/check error:", err);
        })
        .finally(() => {
          setIsLoading(false);
        });
    } else {
      setIsSupported(false);
      setIsLoading(false);
    }
  }, []);

  async function handleToggle() {
    if (!isSupported) {
      toast.error(dict.settings.pushNotSupported || "المتصفح لا يدعم الإشعارات");
      return;
    }

    const vapidKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
    if (!vapidKey) {
      toast.error("VAPID public key is missing");
      return;
    }

    setIsLoading(true);

    try {
      const reg = await navigator.serviceWorker.ready;

      if (isSubscribed) {
        // Unsubscribe
        const currentSub = await reg.pushManager.getSubscription();
        if (currentSub) {
          await currentSub.unsubscribe();
          await removeSubscription(currentSub.endpoint);
        }
        setIsSubscribed(false);
        toast.success(
          dict.settings.pushDisabledSuccess || "تم إيقاف الإشعارات الفورية",
        );
      } else {
        // Request Permission
        const perm = await Notification.requestPermission();
        setPermission(perm);

        if (perm !== "granted") {
          toast.error(
            dict.settings.pushPermissionDenied ||
              "تم رفض إذن الإشعارات من إعدادات المتصفح",
          );
          setIsLoading(false);
          return;
        }

        // Subscribe to PushManager
        const applicationServerKey = urlBase64ToUint8Array(vapidKey);
        const newSub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: applicationServerKey as unknown as BufferSource,
        });

        const subJson = newSub.toJSON();
        if (!subJson.endpoint || !subJson.keys?.p256dh || !subJson.keys?.auth) {
          throw new Error("Invalid push subscription structure returned by browser");
        }

        const res = await saveSubscription(
          {
            endpoint: subJson.endpoint,
            keys: {
              p256dh: subJson.keys.p256dh,
              auth: subJson.keys.auth,
            },
          },
          navigator.userAgent,
        );

        if (res.success) {
          setIsSubscribed(true);
          toast.success(
            dict.settings.pushEnabledSuccess ||
              "تم تفعيل إشعارات المتصفح الفورية بنجاح",
          );
        } else {
          toast.error(res.error || dict.common.error);
        }
      }
    } catch (error) {
      console.error("Push subscription toggle error:", error);
      toast.error(dict.common.error);
    } finally {
      setIsLoading(false);
    }
  }

  function handleSendTest() {
    startSendingTest(async () => {
      const res = await sendTestNotificationAction();
      if (res.success && res.sentCount > 0) {
        toast.success(
          dict.settings.testPushSent || "تم إرسال إشعار تجريبي بنجاح!",
        );
      } else if (res.success && res.sentCount === 0) {
        toast.error("لا توجد أجهزة مسجلة نشطة لاستلام الإشعار.");
      } else {
        toast.error(dict.settings.testPushError || dict.common.error);
      }
    });
  }

  if (!isSupported) {
    return (
      <div className="rounded-xl bg-muted/60 p-4 border border-border text-sm text-muted-foreground flex items-center gap-3">
        <span className="text-xl">⚠️</span>
        <p>{dict.settings.pushNotSupported || "المتصفح لا يدعم الإشعارات الفورية."}</p>
      </div>
    );
  }

  return (
    <div className="space-y-4 rounded-xl bg-card border border-border p-4">
      <div className="flex items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="text-base">🔔</span>
            <span className="font-semibold text-foreground text-sm">
              {dict.settings.pushNotifications || "إشعارات المتصفح الفورية"}
            </span>
          </div>
          <p className="text-xs text-muted-foreground">
            {dict.settings.pushNotificationsDesc ||
              "استلام تنبيه فوري على جهازك فور وصول رسالة جديدة إلى صراحتك"}
          </p>
        </div>

        <button
          type="button"
          onClick={handleToggle}
          disabled={isLoading}
          className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 disabled:opacity-50 ${
            isSubscribed ? "bg-primary-600" : "bg-neutral-300 dark:bg-neutral-700"
          }`}
          role="switch"
          aria-checked={isSubscribed}
          aria-label={dict.settings.pushNotifications || "Push notifications toggle"}
        >
          <span
            className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
              isSubscribed ? "ltr:translate-x-5 rtl:-translate-x-5" : "translate-x-0"
            }`}
          />
        </button>
      </div>

      {/* When subscribed, provide a test notification trigger */}
      {isSubscribed && (
        <div className="pt-2 flex items-center justify-between border-t border-border text-xs">
          <span className="text-emerald-600 dark:text-emerald-400 flex items-center gap-1 font-medium">
            <span className="inline-block w-2 h-2 rounded-full bg-emerald-500" />
            {dict.settings.pushEnabledSuccess || "مفعّلة على هذا الجهاز"}
          </span>

          <button
            type="button"
            onClick={handleSendTest}
            disabled={isSendingTest}
            className="px-3 py-1.5 rounded-lg border border-border bg-background hover:bg-muted font-medium transition-colors text-xs text-foreground disabled:opacity-50"
          >
            {isSendingTest
              ? dict.common.loading
              : dict.settings.sendTestPush || "إرسال إشعار تجريبي"}
          </button>
        </div>
      )}

      {permission === "denied" && (
        <p className="text-xs text-red-500 pt-1">
          {dict.settings.pushPermissionDenied ||
            "تم حظر الإشعارات لهذا الموقع. يرجى تفعيلها من إعدادات المتصفح."}
        </p>
      )}
    </div>
  );
}
