"use client";

import { useState } from "react";
import type { Dictionary } from "@/i18n/get-dictionary";
import { toast } from "@/components/ui/toast";
import StoryCardModal from "@/components/story-card-modal";

type ShareProfileProps = {
  profileUrl: string;
  username: string;
  dict: Dictionary;
};

export default function ShareProfile({
  profileUrl,
  username,
  dict,
}: ShareProfileProps) {
  const [copied, setCopied] = useState(false);
  const [showStoryModal, setShowStoryModal] = useState(false);

  const shareText = `${dict.social.shareDescription} @${username}`;

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(profileUrl);
      setCopied(true);
      toast.success(dict.common.linkCopied);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error(dict.common.error);
    }
  }

  async function handleNativeShare() {
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({
          title: `@${username} - ${dict.common.appName}`,
          text: shareText,
          url: profileUrl,
        });
      } catch (err: unknown) {
        // Ignore user cancel
        if ((err as { name?: string })?.name !== "AbortError") {
          toast.error(dict.common.error);
        }
      }
    } else {
      handleCopy();
    }
  }

  const whatsappUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(
    `${shareText}\n${profileUrl}`
  )}`;

  const twitterUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(
    shareText
  )}&url=${encodeURIComponent(profileUrl)}`;

  const telegramUrl = `https://t.me/share/url?url=${encodeURIComponent(
    profileUrl
  )}&text=${encodeURIComponent(shareText)}`;

  return (
    <div className="bg-primary-50/80 dark:bg-primary-950/40 border border-primary-200/80 dark:border-primary-800/80 rounded-2xl p-5 shadow-sm">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
        <p className="text-sm font-semibold text-primary-900 dark:text-primary-100 flex items-center gap-2">
          <span>🔗</span>
          <span>{dict.social.shareYourProfile}</span>
        </p>
        <span className="text-xs text-primary-700/80 dark:text-primary-300/80 font-mono" dir="ltr">
          @{username}
        </span>
      </div>

      {/* Link display + copy */}
      <div className="flex items-center gap-2 mb-4">
        <input
          type="text"
          readOnly
          value={profileUrl}
          dir="ltr"
          onClick={(e) => (e.target as HTMLInputElement).select()}
          className="flex-1 bg-white dark:bg-zinc-900/90 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm border border-primary-200 dark:border-primary-800 text-foreground font-mono focus:outline-none select-all"
        />
        <button
          onClick={handleCopy}
          type="button"
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-primary-600 text-white hover:bg-primary-700 active:scale-95 transition-all text-xs sm:text-sm font-medium whitespace-nowrap shadow-sm shadow-primary-600/20"
        >
          {copied ? "✓ " + dict.common.linkCopied : dict.common.copyLink}
        </button>
      </div>

      {/* Platform share shortcuts */}
      <div className="flex items-center flex-wrap gap-2 pt-2 border-t border-primary-200/60 dark:border-primary-800/60">
        <button
          onClick={() => setShowStoryModal(true)}
          type="button"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white text-xs font-semibold shadow-sm transition-all"
        >
          <span>📸</span>
          <span>{dict.social?.storyCardBtn || "بطاقة ستوري"}</span>
        </button>

        {typeof navigator !== "undefined" && "share" in navigator && (
          <button
            onClick={handleNativeShare}
            type="button"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white dark:bg-zinc-900 text-xs font-medium border border-border hover:bg-muted transition-colors text-foreground"
          >
            <span>📱</span>
            <span>{dict.social.shareNative}</span>
          </button>
        )}

        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-medium transition-colors"
        >
          <span>💬</span>
          <span>{dict.social.shareOnWhatsApp}</span>
        </a>

        <a
          href={twitterUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-900 dark:bg-zinc-100 dark:text-zinc-900 hover:bg-black text-white text-xs font-medium transition-colors"
        >
          <span>𝕏</span>
          <span>{dict.social.shareOnX}</span>
        </a>

        <a
          href={telegramUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-600 text-white text-xs font-medium transition-colors"
        >
          <span>✈️</span>
          <span>{dict.social.shareOnTelegram}</span>
        </a>
      </div>

      <StoryCardModal
        isOpen={showStoryModal}
        onClose={() => setShowStoryModal(false)}
        dict={dict}
        type="profile"
        username={username}
        profileUrl={profileUrl}
      />
    </div>
  );
}
