"use client";

import { useState } from "react";
import type { Dictionary } from "@/i18n/get-dictionary";
import { toast } from "@/components/ui/toast";

export type ProfileShareBarProps = {
  profileUrl: string;
  username: string;
  dict: Dictionary;
  avatarUrl?: string | null;
  bio?: string | null;
};

export default function ProfileShareBar({
  profileUrl,
  username,
  dict,
}: ProfileShareBarProps) {
  const [copied, setCopied] = useState(false);

  const shareText = `${dict.social.shareDescription} @${username}`;

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(profileUrl);
      setCopied(true);
      toast.success(dict.common.linkCopied);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Fallback
      const textarea = document.createElement("textarea");
      textarea.value = profileUrl;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
      setCopied(true);
      toast.success(dict.common.linkCopied);
      setTimeout(() => setCopied(false), 2500);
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
        if ((err as { name?: string })?.name !== "AbortError") {
          handleCopy();
        }
      }
    } else {
      const whatsappUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(
        `${shareText}\n${profileUrl}`,
      )}`;
      window.open(whatsappUrl, "_blank", "noopener,noreferrer");
    }
  }

  return (
    <>
      <div className="flex items-center justify-center flex-wrap gap-2 pt-1 select-none">
        {/* Copy Link Button */}
        <button
          type="button"
          onClick={handleCopy}
          className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-all duration-200 active:scale-95 cursor-pointer shadow-2xs ${
            copied
              ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-600 dark:text-emerald-400"
              : "bg-card hover:bg-muted border-border/80 text-foreground/80 hover:text-foreground hover:border-primary-500/30"
          }`}
          title={dict.common.copyLink}
        >
          {copied ? (
            <>
              <span className="text-emerald-500 text-sm">✓</span>
              <span>{dict.common.linkCopied}</span>
            </>
          ) : (
            <>
              <svg
                className="w-3.5 h-3.5 text-muted-foreground"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
              </svg>
              <span>
                {dict.profile.copyProfileLink || dict.common.copyLink}
              </span>
            </>
          )}
        </button>

        {/* Share Button (Native / WhatsApp) */}
        <button
          type="button"
          onClick={handleNativeShare}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-card hover:bg-muted border border-border/80 hover:border-primary-500/30 text-foreground/80 hover:text-foreground transition-all duration-200 active:scale-95 cursor-pointer shadow-2xs"
          title={dict.social.shareNative}
        >
          <svg
            className="w-3.5 h-3.5 text-muted-foreground"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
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
          <span>{dict.profile.shareProfileBtn || dict.social.shareNative}</span>
        </button>
      </div>
    </>
  );
}
