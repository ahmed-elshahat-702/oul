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
    `${shareText}\n${profileUrl}`,
  )}`;

  const twitterUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(
    shareText,
  )}&url=${encodeURIComponent(profileUrl)}`;

  const telegramUrl = `https://t.me/share/url?url=${encodeURIComponent(
    profileUrl,
  )}&text=${encodeURIComponent(shareText)}`;

  return (
    <>
      <div className="relative overflow-hidden rounded-3xl border border-primary-500/20 dark:border-primary-500/15 bg-linear-to-b from-card via-card to-primary-500/4 dark:to-primary-950/20 shadow-xs dark:shadow-md p-4 sm:p-5 backdrop-blur-xl transition-all">
      {/* Ambient background glow */}
      <div
        className="pointer-events-none absolute -top-12 -inset-e-12 w-48 h-48 bg-primary-500/10 dark:bg-primary-500/15 rounded-full blur-2xl"
        aria-hidden="true"
      />

      {/* Header */}
      <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3.5">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-primary-500/10 dark:bg-primary-500/15 border border-primary-500/20 text-primary-600 dark:text-primary-400 flex items-center justify-center shrink-0">
            <svg
              className="w-4.5 h-4.5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
              <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
            </svg>
          </div>
          <div>
            <h2 className="text-sm sm:text-base font-bold text-foreground">
              {dict.social.shareYourProfile}
            </h2>
            <p className="text-[11px] sm:text-xs text-muted-foreground">
              {dict.inbox.noMessagesDescription ||
                "شارك رابطك لاستقبال رسائل مجهولة من أصدقائك ومتابعيك"}
            </p>
          </div>
        </div>

        {/* User Handle badge with direct profile link */}
        <a
          href={profileUrl}
          target="_blank"
          rel="noopener noreferrer"
          title={dict.common.appName || "Visit profile"}
          className="self-start sm:self-auto inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-card/80 hover:bg-card border border-border/70 text-xs text-muted-foreground hover:text-foreground font-mono transition-colors shadow-2xs cursor-pointer group"
          dir="ltr"
        >
          <span>@{username}</span>
          <svg
            className="w-3 h-3 text-muted-foreground group-hover:text-primary-600 dark:group-hover:text-primary-400 transition-colors"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
            <polyline points="15 3 21 3 21 9" />
            <line x1="10" y1="14" x2="21" y2="3" />
          </svg>
        </a>
      </div>

      {/* Link display & Quick Actions */}
      <div className="relative flex flex-col sm:flex-row items-stretch sm:items-center gap-2 mb-3.5">
        <div className="relative flex-1 flex items-center">
          <div className="absolute inset-y-0 inset-s-3 flex items-center pointer-events-none text-muted-foreground">
            <svg
              className="w-4 h-4 text-primary-500/80"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
              <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
            </svg>
          </div>
          <input
            type="text"
            readOnly
            value={profileUrl}
            dir="ltr"
            onClick={(e) => (e.target as HTMLInputElement).select()}
            className="w-full bg-card/90 dark:bg-zinc-900/90 rounded-xl ps-9 pe-10 py-2.5 text-xs sm:text-sm border border-border/80 text-foreground font-mono focus:outline-none focus:ring-2 focus:ring-primary-500/25 focus:border-primary-500/60 select-all shadow-2xs transition-all"
          />
          {/* Quick open profile link in new tab */}
          <a
            href={profileUrl}
            target="_blank"
            rel="noopener noreferrer"
            title={dict.common.appName || "Open profile"}
            aria-label="Open profile"
            className="absolute inset-y-0 inset-e-2 flex items-center justify-center w-7 h-7 my-auto rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/80 transition-colors cursor-pointer"
          >
            <svg
              className="w-3.5 h-3.5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
              <polyline points="15 3 21 3 21 9" />
              <line x1="10" y1="14" x2="21" y2="3" />
            </svg>
          </a>
        </div>

        {/* Copy Button */}
        <button
          onClick={handleCopy}
          type="button"
          className={`inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl font-semibold text-xs sm:text-sm transition-all duration-200 active:scale-95 shadow-xs cursor-pointer select-none shrink-0 ${
            copied
              ? "bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-600/20"
              : "bg-primary-600 hover:bg-primary-700 text-white shadow-primary-600/20"
          }`}
        >
          {copied ? (
            <>
              <svg
                className="w-4 h-4 animate-in zoom-in-75 duration-200"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <polyline points="20 6 9 17 4 12" />
              </svg>
              <span>{dict.common.linkCopied}</span>
            </>
          ) : (
            <>
              <svg
                className="w-4 h-4"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
                <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
              </svg>
              <span>{dict.common.copyLink}</span>
            </>
          )}
        </button>
      </div>

      {/* Platform share shortcuts */}
      <div className="relative pt-3 border-t border-border/60 flex items-center flex-wrap gap-2">
        {/* Story Card Featured Button */}
        <button
          onClick={() => setShowStoryModal(true)}
          type="button"
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-linear-to-r from-purple-600 via-pink-600 to-amber-500 hover:opacity-95 text-white text-xs sm:text-sm font-bold shadow-xs hover:shadow-sm shadow-pink-500/20 active:scale-95 transition-all cursor-pointer"
        >
          <svg
            className="w-4 h-4"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
            <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
            <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
          </svg>
          <span>{dict.social?.storyCardBtn || "بطاقة ستوري"}</span>
          <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
        </button>

        {/* WhatsApp */}
        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={dict.social.shareOnWhatsApp}
          title={dict.social.shareOnWhatsApp}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-xs hover:shadow-sm active:scale-95 transition-all"
        >
          <svg
            className="w-4 h-4 fill-current"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
          </svg>
          <span>{dict.social.shareOnWhatsApp}</span>
        </a>

        {/* X (Twitter) */}
        <a
          href={twitterUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={dict.social.shareOnX}
          title={dict.social.shareOnX}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-zinc-900 hover:bg-black dark:bg-white dark:hover:bg-zinc-200 text-white dark:text-zinc-900 text-xs font-semibold shadow-xs hover:shadow-sm active:scale-95 transition-all"
        >
          <svg
            className="w-3.5 h-3.5 fill-current"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
          </svg>
          <span>{dict.social.shareOnX}</span>
        </a>

        {/* Telegram */}
        <a
          href={telegramUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={dict.social.shareOnTelegram}
          title={dict.social.shareOnTelegram}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#229ED9] hover:bg-[#1E8CC2] text-white text-xs font-semibold shadow-xs hover:shadow-sm active:scale-95 transition-all"
        >
          <svg
            className="w-4 h-4 fill-current"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path d="M12 0C5.373 0 0 5.373 0 12s5.373 12 12 12 12-5.373 12-12S18.627 0 12 0zm5.894 8.221l-1.97 9.28c-.145.658-.537.818-1.084.508l-3-2.21-1.446 1.394c-.16.16-.295.295-.605.295l.213-3.053 5.56-5.023c.242-.213-.054-.333-.373-.121l-6.871 4.326-2.962-.924c-.643-.204-.657-.643.136-.953l11.57-4.461c.536-.196 1.006.128.832.942z" />
          </svg>
          <span>{dict.social.shareOnTelegram}</span>
        </a>

        {/* Native Share on mobile devices */}
        {typeof navigator !== "undefined" && "share" in navigator && (
          <button
            onClick={handleNativeShare}
            type="button"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-card hover:bg-muted text-xs font-semibold border border-border/80 shadow-2xs hover:shadow-xs active:scale-95 transition-all text-foreground cursor-pointer"
          >
            <svg
              className="w-4 h-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <circle cx="18" cy="5" r="3" />
              <circle cx="6" cy="12" r="3" />
              <circle cx="18" cy="19" r="3" />
              <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
              <line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
            </svg>
            <span>{dict.social.shareNative}</span>
          </button>
        )}
        </div>
      </div>

      <StoryCardModal
        isOpen={showStoryModal}
        onClose={() => setShowStoryModal(false)}
        dict={dict}
        type="profile"
        username={username}
        profileUrl={profileUrl}
      />
    </>
  );
}
