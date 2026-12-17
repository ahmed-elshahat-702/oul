"use client";

import { useState } from "react";
import type { Dictionary } from "@/i18n/get-dictionary";
import { toast } from "@/components/ui/toast";
import { Button } from "@/components/ui";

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
    <div className="flex flex-wrap items-center justify-center gap-2 select-none">
      {/* Copy Link Button */}
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={handleCopy}
        title={dict.common.copyLink}
      >
        {copied ? (
          <>
            <svg
              className="w-3.5 h-3.5 text-success"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.6"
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
              className="w-3.5 h-3.5"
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
      </Button>

      {/* Share Button (Native / WhatsApp) */}
      <Button
        type="button"
        variant="primary"
        size="sm"
        onClick={handleNativeShare}
        title={dict.social.shareNative}
      >
        <svg
          className="w-3.5 h-3.5"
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
      </Button>
    </div>
  );
}
