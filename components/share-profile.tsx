"use client";

import { useState } from "react";
import type { Dictionary } from "@/i18n/get-dictionary";
import { toast } from "@/components/ui/toast";
import StoryCardModal from "@/components/story-card-modal";
import { Button, Input } from "@/components/ui";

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
      <div className="oul-panel relative overflow-hidden p-5 sm:p-6">
        <div className="oul-noise" aria-hidden="true" />
        <div
          className="pointer-events-none absolute -top-24 -inset-e-16 h-56 w-56 rounded-full bg-primary-500/12 blur-3xl"
          aria-hidden="true"
        />

        <div className="relative space-y-5">
          {/* Header */}
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
            <div className="flex items-start gap-3.5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-primary-500/25 bg-primary-500/10 text-primary-300">
                <svg
                  className="h-5 w-5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
                  <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
                </svg>
              </span>
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-primary-300">
                  {dict.nav.inbox}
                </p>
                <h2 className="text-balance text-[15px] font-semibold tracking-tight text-foreground sm:text-base">
                  {dict.social.shareYourProfile}
                </h2>
                <p className="mt-1 max-w-sm text-[11px] leading-relaxed text-muted-foreground">
                  {dict.inbox.noMessagesDescription}
                </p>
              </div>
            </div>

            <a
              href={profileUrl}
              target="_blank"
              rel="noopener noreferrer"
              title={dict.social.openProfile}
              className="group inline-flex w-fit shrink-0 items-center gap-1.5 rounded-lg border border-border/70 bg-elevated/60 px-2.5 py-1.5 font-mono text-[11px] text-muted-foreground transition-colors hover:border-primary-500/40 hover:text-foreground"
              dir="ltr"
            >
              <span>@{username}</span>
              <svg
                className="h-3 w-3 transition-colors group-hover:text-primary-300 rtl:rotate-180"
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

          {/* Link field with copy */}
          <div className="flex flex-col items-stretch gap-2 sm:flex-row sm:items-center">
            <div className="relative flex flex-1 items-center">
              <div className="pointer-events-none absolute inset-y-0 inset-s-3 flex items-center text-primary-300">
                <svg
                  className="h-4 w-4"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
                  <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
                </svg>
              </div>
              <Input
                type="text"
                readOnly
                value={profileUrl}
                dir="ltr"
                onClick={(e) => (e.target as HTMLInputElement).select()}
                className="pe-11 ps-9 py-2.5 font-mono text-[11px] text-muted-foreground select-all sm:text-xs"
              />
              <a
                href={profileUrl}
                target="_blank"
                rel="noopener noreferrer"
                title={dict.social.openProfile}
                aria-label={dict.social.openProfile}
                className="absolute inset-y-0 inset-e-2 my-auto flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted/80 hover:text-foreground"
              >
                <svg
                  className="h-3.5 w-3.5 rtl:rotate-180"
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

            {copied ? (
              <Button
                type="button"
                variant="outline"
                onClick={handleCopy}
                className="shrink-0 border-success/30 bg-success/10 text-success hover:bg-success/15"
              >
                <svg
                  className="h-4 w-4"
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
              </Button>
            ) : (
              <Button
                type="button"
                variant="primary"
                onClick={handleCopy}
                className="shrink-0"
              >
                <svg
                  className="h-4 w-4"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
                  <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
                </svg>
                <span>{dict.common.copyLink}</span>
              </Button>
            )}
          </div>

          {/* Share destinations */}
          <div className="flex flex-wrap items-center gap-2 border-t border-border/60 pt-4">
            <span className="me-1 text-[10px] font-medium text-subtle-foreground">
              {dict.social.shareNative}
            </span>

            <Button
              type="button"
              variant="accent"
              size="sm"
              onClick={() => setShowStoryModal(true)}
              className="me-auto"
            >
              <svg
                className="h-3.5 w-3.5"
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
              <span>{dict.social.storyCardBtn}</span>
              <span className="rounded bg-black/15 px-1 font-mono text-[9px]">
                9:16
              </span>
            </Button>

            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={dict.social.shareOnWhatsApp}
              title={dict.social.shareOnWhatsApp}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border/70 bg-card/60 px-2.5 text-[11px] font-medium text-muted-foreground transition-all duration-200 hover:border-emerald-500/40 hover:text-foreground active:scale-[0.97]"
            >
              <svg
                className="h-3.5 w-3.5 fill-emerald-500"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
              </svg>
              <span className="hidden sm:inline">
                {dict.social.shareOnWhatsApp}
              </span>
            </a>

            <a
              href={telegramUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={dict.social.shareOnTelegram}
              title={dict.social.shareOnTelegram}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border/70 bg-card/60 px-2.5 text-[11px] font-medium text-muted-foreground transition-all duration-200 hover:border-[#229ED9]/40 hover:text-foreground active:scale-[0.97]"
            >
              <svg
                className="h-3.5 w-3.5 fill-[#229ED9]"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path d="M12 0C5.373 0 0 5.373 0 12s5.373 12 12 12 12-5.373 12-12S18.627 0 12 0zm5.894 8.221l-1.97 9.28c-.145.658-.537.818-1.084.508l-3-2.21-1.446 1.394c-.16.16-.295.295-.605.295l.213-3.053 5.56-5.023c.242-.213-.054-.333-.373-.121l-6.871 4.326-2.962-.924c-.643-.204-.657-.643.136-.953l11.57-4.461c.536-.196 1.006.128.832.942z" />
              </svg>
              <span className="hidden sm:inline">
                {dict.social.shareOnTelegram}
              </span>
            </a>

            <a
              href={twitterUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={dict.social.shareOnX}
              title={dict.social.shareOnX}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border/70 bg-card/60 px-2.5 text-[11px] font-medium text-muted-foreground transition-all duration-200 hover:border-border-strong hover:text-foreground active:scale-[0.97]"
            >
              <svg
                className="h-3 w-3 fill-current"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
              </svg>
              <span className="hidden sm:inline">{dict.social.shareOnX}</span>
            </a>

            {typeof navigator !== "undefined" && "share" in navigator && (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={handleNativeShare}
              >
                <svg
                  className="h-3.5 w-3.5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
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
              </Button>
            )}
          </div>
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
