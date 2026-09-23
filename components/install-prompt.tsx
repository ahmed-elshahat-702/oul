"use client";

import { useState, useEffect } from "react";
import type { Dictionary } from "@/i18n/get-dictionary";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export default function InstallPrompt({ dict }: { dict: Dictionary }) {
  const [isStandalone, setIsStandalone] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isIos, setIsIos] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    // Check if already running as installed PWA
    const isStandaloneMode =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;

    if (isStandaloneMode) {
      setIsStandalone(true);
      return;
    }

    // Check for iOS
    const userAgent = window.navigator.userAgent.toLowerCase();
    const isIosDevice = /iphone|ipad|ipod/.test(userAgent);
    setIsIos(isIosDevice);

    // Listen for beforeinstallprompt event (Chromium-based browsers)
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    };
  }, []);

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
    <div className="relative rounded-2xl bg-gradient-to-r from-primary-600 to-indigo-600 p-4 text-white shadow-lg">
      <button
        type="button"
        onClick={() => setDismissed(true)}
        className="absolute top-3 end-3 text-white/70 hover:text-white transition-colors p-1"
        aria-label="Dismiss"
      >
        ✕
      </button>

      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pe-6">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="text-xl">📲</span>
            <h4 className="font-bold text-sm sm:text-base">
              {dict.settings.installApp || "تثبيت تطبيق قول على جهازك"}
            </h4>
          </div>
          <p className="text-xs text-white/90 max-w-lg">
            {dict.settings.installAppDesc ||
              "ثبّت التطبيق على شاشة جهازك لتجربة أسرع وإشعارات مباشرة وسهولة في الاستخدام."}
          </p>

          {isIos && !deferredPrompt && (
            <p className="text-xs font-medium text-amber-200 pt-1">
              {dict.settings.iosInstallInstructions ||
                "لتثبيت التطبيق على آيفون: اضغط على زر المشاركة ⎋ ثم 'إضافة إلى الصفحة الرئيسية ⊞'"}
            </p>
          )}
        </div>

        {deferredPrompt && (
          <button
            type="button"
            onClick={handleInstallClick}
            className="shrink-0 rounded-xl bg-white px-4 py-2 text-xs sm:text-sm font-bold text-primary-700 shadow hover:bg-neutral-100 transition-colors"
          >
            {dict.settings.installBtn || "تثبيت الآن"}
          </button>
        )}
      </div>
    </div>
  );
}
