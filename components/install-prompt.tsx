"use client";

import { useState, useEffect, useSyncExternalStore } from "react";
import type { Dictionary } from "@/i18n/get-dictionary";
import { Button } from "@/components/ui";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const emptySubscribe = () => () => {};

export default function InstallPrompt({ dict }: { dict: Dictionary }) {
  const isStandalone = useSyncExternalStore(
    emptySubscribe,
    () =>
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone ===
        true,
    () => false,
  );
  const isIos = useSyncExternalStore(
    emptySubscribe,
    () => /iphone|ipad|ipod/.test(window.navigator.userAgent.toLowerCase()),
    () => false,
  );
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (isStandalone) return;

    // Listen for beforeinstallprompt event (Chromium-based browsers)
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);

    return () => {
      window.removeEventListener(
        "beforeinstallprompt",
        handleBeforeInstallPrompt,
      );
    };
  }, [isStandalone]);

  async function handleInstallClick() {
    if (!deferredPrompt) return;

    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === "accepted") {
      setDeferredPrompt(null);
    }
  }

  // If already installed or dismissed, or if neither install prompt nor iOS instructions apply
  if (isStandalone || dismissed) {
    return null;
  }

  // If not iOS and no install prompt available yet, render nothing
  if (!deferredPrompt && !isIos) {
    return null;
  }

  return (
    <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-5 shadow-oul-sm anim-slide-up">
      <div
        className="oul-hairline absolute inset-x-0 top-0 h-px"
        aria-hidden="true"
      />

      <button
        type="button"
        onClick={() => setDismissed(true)}
        className="absolute top-3 inset-e-3 rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-muted/60 hover:text-foreground"
        aria-label={dict.common.close}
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

      <div className="flex flex-col gap-4 pe-8 sm:flex-row sm:items-center sm:justify-between">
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
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
          </div>

          <div className="space-y-1">
            <span className="text-[13px] font-medium text-primary-400">
              {dict.common.appName}
            </span>
            <h4 className="text-sm font-semibold tracking-tight text-foreground sm:text-base">
              {dict.settings.installApp}
            </h4>
            <p className="max-w-lg text-xs leading-relaxed text-muted-foreground">
              {dict.settings.installAppDesc}
            </p>

            {isIos && !deferredPrompt && (
              <p className="flex items-start gap-1.5 pt-1 text-xs font-medium text-primary-400">
                <svg
                  className="mt-0.5 h-3.5 w-3.5 shrink-0"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                  aria-hidden="true"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 16V4m0 0L8 8m4-4l4 4" />
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1" />
                </svg>
                <span>
                  {dict.settings.iosInstallInstructions}
                </span>
              </p>
            )}
          </div>
        </div>

        {deferredPrompt && (
          <Button
            type="button"
            size="md"
            onClick={handleInstallClick}
            className="shrink-0 self-end sm:self-center"
          >
            <svg
              className="h-4 w-4"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
              aria-hidden="true"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v12m0 0-4-4m4 4 4-4M5 21h14" />
            </svg>
            {dict.settings.installBtn}
          </Button>
        )}
      </div>
    </div>
  );
}
