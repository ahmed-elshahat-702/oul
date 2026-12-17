"use client";

import { useState, useEffect, useTransition } from "react";
import type { Dictionary } from "@/i18n/get-dictionary";
import { saveSubscription } from "@/actions/push-notifications";
import { toast } from "@/components/ui/toast";
import { Button } from "@/components/ui";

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

export default function AutoPushPrompt({ dict }: { dict: Dictionary }) {
  const [showPrompt, setShowPrompt] = useState(false);
  const [isSubscribing, startSubscribing] = useTransition();

  useEffect(() => {
    if (
      typeof window === "undefined" ||
      !("Notification" in window) ||
      !("serviceWorker" in navigator) ||
      !("PushManager" in window)
    ) {
      return;
    }

    const vapidKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
    if (!vapidKey) return;

    // Check if user dismissed prompt for this session
    const isDismissed =
      sessionStorage.getItem("oul_push_prompt_dismissed") === "true";

    navigator.serviceWorker.ready.then(async (reg) => {
      try {
        const existingSub = await reg.pushManager.getSubscription();

        if (existingSub) {
          // Already subscribed on this browser; silently sync with backend
          const subJson = existingSub.toJSON();
          if (subJson.endpoint && subJson.keys?.p256dh && subJson.keys?.auth) {
            saveSubscription(
              {
                endpoint: subJson.endpoint,
                keys: {
                  p256dh: subJson.keys.p256dh,
                  auth: subJson.keys.auth,
                },
              },
              navigator.userAgent,
            ).catch(() => {});
          }
          return;
        }

        // Not yet subscribed on this device
        if (Notification.permission === "granted") {
          // Permission already granted previously, subscribe automatically!
          const applicationServerKey = urlBase64ToUint8Array(vapidKey);
          const newSub = await reg.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey:
              applicationServerKey as unknown as BufferSource,
          });

          const subJson = newSub.toJSON();
          if (subJson.endpoint && subJson.keys?.p256dh && subJson.keys?.auth) {
            await saveSubscription(
              {
                endpoint: subJson.endpoint,
                keys: {
                  p256dh: subJson.keys.p256dh,
                  auth: subJson.keys.auth,
                },
              },
              navigator.userAgent,
            );
          }
        } else if (Notification.permission === "default") {
          // If not dismissed, show prompt and attempt immediate permission request
          if (!isDismissed) {
            setShowPrompt(true);

            // Attempt direct browser request on load (works on Desktop Chrome, Edge, etc.)
            try {
              Notification.requestPermission()
                .then(async (perm) => {
                  if (perm === "granted") {
                    setShowPrompt(false);
                    const applicationServerKey =
                      urlBase64ToUint8Array(vapidKey);
                    const newSub = await reg.pushManager.subscribe({
                      userVisibleOnly: true,
                      applicationServerKey:
                        applicationServerKey as unknown as BufferSource,
                    });

                    const subJson = newSub.toJSON();
                    if (
                      subJson.endpoint &&
                      subJson.keys?.p256dh &&
                      subJson.keys?.auth
                    ) {
                      await saveSubscription(
                        {
                          endpoint: subJson.endpoint,
                          keys: {
                            p256dh: subJson.keys.p256dh,
                            auth: subJson.keys.auth,
                          },
                        },
                        navigator.userAgent,
                      );
                      toast.success(
                        dict.settings.pushEnabledSuccess,
                      );
                    }
                  } else if (perm === "denied") {
                    setShowPrompt(false);
                  }
                })
                .catch(() => {});
            } catch {
              // Browser may require user gesture; fallback to visible banner click
            }
          }
        }
      } catch (err) {
        console.warn("[AutoPushPrompt] Check failed:", err);
      }
    });
  }, [dict]);

  async function handleEnablePush() {
    const vapidKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
    if (!vapidKey) return;

    startSubscribing(async () => {
      try {
        const perm = await Notification.requestPermission();
        if (perm === "granted") {
          const reg = await navigator.serviceWorker.ready;
          const applicationServerKey = urlBase64ToUint8Array(vapidKey);
          const newSub = await reg.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey:
              applicationServerKey as unknown as BufferSource,
          });

          const subJson = newSub.toJSON();
          if (subJson.endpoint && subJson.keys?.p256dh && subJson.keys?.auth) {
            await saveSubscription(
              {
                endpoint: subJson.endpoint,
                keys: {
                  p256dh: subJson.keys.p256dh,
                  auth: subJson.keys.auth,
                },
              },
              navigator.userAgent,
            );
            toast.success(
              dict.settings.pushEnabledSuccess,
            );
          }
          setShowPrompt(false);
        } else {
          toast.error(
            dict.settings.pushPermissionDenied,
          );
          setShowPrompt(false);
        }
      } catch (err) {
        console.error("Error subscribing to push:", err);
        toast.error(dict.common.error);
      }
    });
  }

  function handleDismiss() {
    sessionStorage.setItem("oul_push_prompt_dismissed", "true");
    setShowPrompt(false);
  }

  if (!showPrompt) {
    return null;
  }

  return (
    <div className="relative mb-6 overflow-hidden rounded-2xl border border-border bg-card shadow-oul-sm anim-slide-up">
      <div
        className="oul-hairline absolute inset-x-0 top-0 h-px"
        aria-hidden="true"
      />

      <button
        type="button"
        onClick={handleDismiss}
        className="absolute top-3.5 inset-e-3.5 rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-muted/60 hover:text-foreground"
        aria-label={dict.settings.later}
      >
        <svg
          className="h-3.5 w-3.5"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <line x1="18" y1="6" x2="6" y2="18" />
          <line x1="6" y1="6" x2="18" y2="18" />
        </svg>
      </button>

      <div className="flex flex-col gap-4 p-5 pe-12 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-4">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-primary-600 text-white">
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
            <span className="text-[13px] font-medium text-primary-400">
              {dict.common.appName}
            </span>
            <h4 className="text-sm font-semibold tracking-tight text-foreground sm:text-base">
              {dict.settings.pushNotificationsPromptTitle}
            </h4>
            <p className="max-w-xl text-xs leading-relaxed text-muted-foreground">
              {dict.settings.pushNotificationsPromptDesc}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2 self-end sm:self-center">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleDismiss}
          >
            {dict.settings.later}
          </Button>
          <Button
            type="button"
            size="md"
            onClick={handleEnablePush}
            disabled={isSubscribing}
          >
            {isSubscribing
              ? dict.common.loading
              : dict.settings.enablePushNow}
          </Button>
        </div>
      </div>
    </div>
  );
}
