"use client";

import { useState, useEffect, useTransition, useSyncExternalStore } from "react";
import type { Dictionary } from "@/i18n/get-dictionary";
import {
  saveSubscription,
  removeSubscription,
  sendTestNotificationAction,
} from "@/actions/push-notifications";
import { toast } from "@/components/ui/toast";
import { Badge, Button } from "@/components/ui";

const emptySubscribe = () => () => {};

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
  const isSupported = useSyncExternalStore(
    emptySubscribe,
    () => "serviceWorker" in navigator && "PushManager" in window,
    () => false,
  );
  const [permission, setPermission] = useState<NotificationPermission | null>(null);
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [isLoading, setIsLoading] = useState(isSupported);
  const [isSendingTest, startSendingTest] = useTransition();

  useEffect(() => {
    if (!isSupported) return;

    navigator.serviceWorker
      .register("/sw.js")
      .then((reg) => reg.pushManager.getSubscription())
      .then((sub) => {
        setPermission(Notification.permission);
        setIsSubscribed(!!sub);
      })
      .catch((err) => {
        console.error("Service worker registration/check error:", err);
      })
      .finally(() => {
        setIsLoading(false);
      });
  }, [isSupported]);

  async function handleToggle() {
    if (!isSupported) {
      toast.error(dict.settings.pushNotSupported);
      return;
    }

    const vapidKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
    if (!vapidKey) {
      toast.error(dict.settings.pushConfigMissing);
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
          dict.settings.pushDisabledSuccess,
        );
      } else {
        // Request Permission
        const perm = await Notification.requestPermission();
        setPermission(perm);

        if (perm !== "granted") {
          toast.error(
            dict.settings.pushPermissionDenied,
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
            dict.settings.pushEnabledSuccess,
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
          dict.settings.testPushSent,
        );
      } else if (res.success && res.sentCount === 0) {
        toast.error(dict.settings.noPushDevices);
      } else {
        toast.error(dict.settings.testPushError);
      }
    });
  }

  if (!isSupported) {
    return (
      <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-5 shadow-oul-sm">
        <div
          className="oul-hairline absolute inset-x-0 top-0 h-px"
          aria-hidden="true"
        />
        <div className="flex items-start gap-4">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-warning/25 bg-warning/12 text-warning">
            <svg
              className="h-5 w-5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
              />
            </svg>
          </div>
          <div className="space-y-1">
            <p className="text-sm font-semibold text-foreground">
              {dict.settings.pushNotifications}
            </p>
            <p className="text-xs leading-relaxed text-muted-foreground">
              {dict.settings.pushNotSupported}
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-5 shadow-oul-sm">
      <div
        className="oul-hairline absolute inset-x-0 top-0 h-px"
        aria-hidden="true"
      />

      {/* Setting row */}
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-4">
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border ${
              isSubscribed
                ? "border-success/25 bg-success/12 text-success"
                : "border-primary-500/25 bg-primary-500/12 text-primary-400"
            }`}
          >
            <svg
              className="h-5 w-5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
              />
            </svg>
          </div>

          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-semibold text-foreground">
                {dict.settings.pushNotifications}
              </span>
              {isSubscribed && (
                <Badge variant="success">
                  {dict.settings.pushEnabledSuccess}
                </Badge>
              )}
            </div>
            <p className="max-w-md text-xs leading-relaxed text-muted-foreground">
              {dict.settings.pushNotificationsDesc}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleToggle}
          disabled={isLoading}
          role="switch"
          aria-checked={isSubscribed}
          aria-label={dict.settings.pushNotifications}
          className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border border-transparent transition-colors duration-200 ease-apple focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:opacity-50 ${
            isSubscribed ? "bg-success" : "bg-muted"
          }`}
        >
          <span
            className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-oul-sm ring-0 transition duration-200 ease-apple ${
              isSubscribed ? "ltr:translate-x-5 rtl:-translate-x-5" : "translate-x-0"
            }`}
          />
        </button>
      </div>

      {/* When subscribed, provide a test notification trigger */}
      {isSubscribed && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
          <span className="flex items-center gap-2 text-xs font-medium text-success">
            <span className="inline-block h-2 w-2 rounded-full bg-success" />
            {dict.settings.pushEnabledSuccess}
          </span>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleSendTest}
            disabled={isSendingTest}
          >
            {isSendingTest
              ? dict.common.loading
              : dict.settings.sendTestPush}
          </Button>
        </div>
      )}

      {permission === "denied" && (
        <p className="mt-3 flex items-start gap-1.5 text-xs text-destructive">
          <svg
            className="mt-0.5 h-3.5 w-3.5 shrink-0"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
            aria-hidden="true"
          >
            <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
            <path d="M7 11V7a5 5 0 0 1 10 0v4" />
          </svg>
          {dict.settings.pushBlockedInstructions}
        </p>
      )}
    </div>
  );
}
