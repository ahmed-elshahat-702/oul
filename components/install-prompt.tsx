"use client";

import { useState, useEffect, useSyncExternalStore } from "react";
import type { Dictionary } from "@/i18n/get-dictionary";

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
    <div className="relative rounded-lg bg-card border border-border p-4 shadow-sm">
      <button
        type="button"
        onClick={() => setDismissed(true)}
        className="absolute top-3 inset-e-3 text-muted-foreground hover:text-foreground transition-colors p-1 rounded-md"
        aria-label="Dismiss"
      >
        ✕
      </button>

      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pe-6">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-md bg-primary-500/10 text-primary-600 dark:text-primary-400 flex items-center justify-center shrink-0">
              <svg
                className="w-4 h-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
                aria-hidden="true"
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
              </svg>
            </div>
            <h4 className="font-bold text-sm sm:text-base text-foreground">
              {dict.settings.installApp || "تثبيت تطبيق قول على جهازك"}
            </h4>
          </div>
          <p className="text-xs text-muted-foreground max-w-lg">
            {dict.settings.installAppDesc ||
              "ثبّت التطبيق على شاشة جهازك لتجربة أسرع وإشعارات مباشرة وسهولة في الاستخدام."}
          </p>

          {isIos && !deferredPrompt && (
            <p className="text-xs font-medium text-primary-600 dark:text-primary-400 pt-1">
              {dict.settings.iosInstallInstructions ||
                "لتثبيت التطبيق على آيفون: اضغط على زر المشاركة ثم 'إضافة إلى الصفحة الرئيسية'"}
            </p>
          )}
        </div>

        {deferredPrompt && (
          <button
            type="button"
            onClick={handleInstallClick}
            className="shrink-0 rounded-md bg-primary-600 hover:bg-primary-700 px-4 py-2 text-xs sm:text-sm font-medium text-white transition-colors"
          >
            {dict.settings.installBtn || "تثبيت الآن"}
          </button>
        )}
      </div>
    </div>
  );
}
