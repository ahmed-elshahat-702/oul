"use client";

import { useState, useEffect } from "react";
import {
  blockSender,
  deleteMessage,
  deleteReply,
  replyToMessage,
  toggleStarMessage,
  reportMessage,
  uploadReplyMedia,
  toggleMessagePublic,
} from "@/actions/messages";
import {
  dismissReportAction,
  approveFlaggedMessageAction,
} from "@/actions/moderation";
import { togglePinMessage } from "@/actions/settings";
import type { Dictionary } from "@/i18n/get-dictionary";
import ConfirmDialog from "@/components/ui/confirm-dialog";
import { toast } from "@/components/ui/toast";
import StoryCardModal from "@/components/story-card-modal";
import SenderCluesModal from "@/components/sender-clues-modal";

export type MessageData = {
  id: string;
  content: string;
  createdAt: Date | string;
  status: string;
  replyContent?: string | null;
  isReplyPublic?: boolean;
  replyMediaUrl?: string | null;
  replyMediaType?: string | null;
  reports?: Array<{ id: string; reason: string; status: string }>;
};

function HighlightedText({ text, query }: { text: string; query?: string }) {
  if (!query || !query.trim()) {
    return <>{text}</>;
  }

  const q = query.trim();
  const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const pattern = escaped
    .replace(/[اأإآٱ]/gi, "[اأإآٱ]")
    .replace(/[هة]/gi, "[هة]")
    .replace(/[يى]/gi, "[يى]");

  let parts: string[];
  try {
    parts = text.split(new RegExp(`(${pattern})`, "gi"));
  } catch {
    parts = text.split(new RegExp(`(${escaped})`, "gi"));
  }

  return (
    <>
      {parts.map((part, index) => {
        let isMatch = false;
        try {
          isMatch = new RegExp(`^(${pattern})$`, "i").test(part);
        } catch {
          isMatch = part.toLowerCase() === q.toLowerCase();
        }

        if (isMatch) {
          return (
            <mark
              key={index}
              className="bg-amber-200/90 text-amber-950 dark:bg-amber-500/30 dark:text-amber-200 rounded-xs px-0.5 font-medium transition-colors"
            >
              {part}
            </mark>
          );
        }
        return part;
      })}
    </>
  );
}

type MessageCardProps = {
  message: MessageData;
  trustScore?: number;
  dict: Dictionary;
  locale: string;
  username?: string;
  isPinnedInitial?: boolean;
  searchQuery?: string;
  onReplyDeleted?: (messageId: string) => void;
  onReplySaved?: (
    messageId: string,
    replyContent: string,
    isReplyPublic: boolean,
    replyMediaUrl?: string | null,
    replyMediaType?: string | null,
  ) => void;
  onMessageDeleted?: (messageId: string) => void;
};

export default function MessageCard({
  message,
  trustScore = 50,
  dict,
  locale,
  username,
  isPinnedInitial = false,
  searchQuery,
  onReplyDeleted,
  onReplySaved,
  onMessageDeleted,
}: MessageCardProps) {
  const [status, setStatus] = useState(message.status);
  const [isStarred, setIsStarred] = useState(message.status === "starred");
  const [isPinned, setIsPinned] = useState(isPinnedInitial);
  const [showStoryModal, setShowStoryModal] = useState(false);
  const [showCluesModal, setShowCluesModal] = useState(false);
  const [isTogglingPin, setIsTogglingPin] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isDeleted, setIsDeleted] = useState(false);
  const [showConfirmDelete, setShowConfirmDelete] = useState(false);
  const [isBlocking, setIsBlocking] = useState(false);
  const [isCopied, setIsCopied] = useState(false);
  const [isPublic, setIsPublic] = useState(message.isReplyPublic || false);
  const [isTogglingPublic, setIsTogglingPublic] = useState(false);

  // Reply state
  const [isReplyOpen, setIsReplyOpen] = useState(false);
  const [replyText, setReplyText] = useState(message.replyContent || "");
  const [isPublicReply, setIsPublicReply] = useState(
    message.isReplyPublic ?? true,
  );
  const [savedReply, setSavedReply] = useState<string | null>(
    message.replyContent || null,
  );
  const [savedIsPublic, setSavedIsPublic] = useState(
    message.isReplyPublic || false,
  );
  const [isSavingReply, setIsSavingReply] = useState(false);
  const [mediaUrl, setMediaUrl] = useState<string | null>(
    message.replyMediaUrl || null,
  );
  const [mediaType, setMediaType] = useState<string | null>(
    message.replyMediaType || null,
  );
  const [isUploadingMedia, setIsUploadingMedia] = useState(false);
  const [isDeletingReply, setIsDeletingReply] = useState(false);
  const [showConfirmDeleteReply, setShowConfirmDeleteReply] = useState(false);

  // Report state
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportReason, setReportReason] = useState("inappropriate");
  const [isReporting, setIsReporting] = useState(false);

  // Dismiss report / restore
  const [isRestoring, setIsRestoring] = useState(false);

  // Close report modal on Escape key
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && showReportModal && !isReporting) {
        setShowReportModal(false);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [showReportModal, isReporting]);

  // Star toggle
  async function handleToggleStar() {
    const nextStarred = !isStarred;
    setIsStarred(nextStarred);
    setStatus(nextStarred ? "starred" : "approved");

    const result = await toggleStarMessage(message.id);
    if (result?.success) {
      toast.success(
        nextStarred ? dict.inbox.starredSuccess : dict.inbox.unstarredSuccess,
      );
    } else {
      setIsStarred(!nextStarred);
      setStatus(message.status);
      toast.error(dict.common.error);
    }
  }

  // Toggle pin on profile
  async function handleTogglePin() {
    setIsTogglingPin(true);
    const nextPinned = !isPinned;
    setIsPinned(nextPinned);
    const res = await togglePinMessage(message.id);
    setIsTogglingPin(false);
    if (res?.success) {
      toast.success(
        nextPinned
          ? dict.inbox?.pinSuccess || "تم تثبيت الرسالة في أعلى ملفك الشخصي 📌"
          : dict.inbox?.unpinSuccess || "تم إلغاء تثبيت الرسالة من ملفك الشخصي",
      );
    } else {
      setIsPinned(!nextPinned);
      toast.error(dict.common.error);
    }
  }

  // Toggle message public on profile (with or without reply)
  async function handleTogglePublic() {
    setIsTogglingPublic(true);
    const nextPublic = !isPublic;
    setIsPublic(nextPublic);
    setSavedIsPublic(nextPublic);
    setIsPublicReply(nextPublic);

    const res = await toggleMessagePublic(message.id);
    setIsTogglingPublic(false);

    if (res?.success) {
      toast.success(
        nextPublic
          ? dict.inbox?.publishSuccess || "تم عرض الرسالة في ملفك الشخصي 🌐"
          : dict.inbox?.unpublishSuccess || "تم إخفاء الرسالة من ملفك الشخصي",
      );
    } else {
      setIsPublic(!nextPublic);
      setSavedIsPublic(!nextPublic);
      setIsPublicReply(!nextPublic);
      toast.error(dict.common.error);
    }
  }

  // Block sender
  async function handleBlockSender() {
    setIsBlocking(true);
    const result = await blockSender(message.id);
    setIsBlocking(false);
    if (result?.success) {
      toast.success(dict.inbox.senderBlocked);
    } else {
      toast.error(dict.common.error);
    }
  }

  // Delete message
  async function handleConfirmDelete() {
    setIsDeleting(true);
    const result = await deleteMessage(message.id);
    setIsDeleting(false);
    setShowConfirmDelete(false);

    if (result?.success) {
      setIsDeleted(true);
      toast.success(dict.inbox.messageDeleted);
      onMessageDeleted?.(message.id);
    } else {
      toast.error(dict.common.error);
    }
  }

  // Delete reply
  async function handleConfirmDeleteReply() {
    setIsDeletingReply(true);
    const result = await deleteReply(message.id);
    setIsDeletingReply(false);
    setShowConfirmDeleteReply(false);

    if (result?.success) {
      setSavedReply(null);
      setReplyText("");
      setMediaUrl(null);
      setMediaType(null);
      setSavedIsPublic(false);
      setIsPublic(false);
      setIsReplyOpen(false);
      toast.success(
        dict.inbox?.replyDeleted ||
          (locale === "ar" ? "تم حذف الرد بنجاح" : "Reply deleted successfully"),
      );
      onReplyDeleted?.(message.id);
    } else {
      toast.error(dict.common.error);
    }
  }

  // Copy message text
  async function handleCopyText(textToCopy: string) {
    try {
      await navigator.clipboard.writeText(textToCopy);
      setIsCopied(true);
      toast.success(
        dict.inbox?.messageCopied ||
          (locale === "ar" ? "تم نسخ نص الرسالة!" : "Message copied!"),
      );
      setTimeout(() => setIsCopied(false), 2000);
    } catch {
      toast.error(dict.common.error);
    }
  }

  // Submit reply
  async function handleSaveReply(e: React.FormEvent) {
    e.preventDefault();
    if (replyText.trim().length === 0 && !mediaUrl) return;

    setIsSavingReply(true);
    const result = await replyToMessage(message.id, replyText, isPublicReply);
    setIsSavingReply(false);

    if (result?.success) {
      const trimmed = replyText.trim();
      setSavedReply(trimmed);
      setSavedIsPublic(isPublicReply);
      setIsPublic(isPublicReply);
      setIsReplyOpen(false);
      toast.success(dict.inbox.replySent);
      onReplySaved?.(message.id, trimmed, isPublicReply, mediaUrl, mediaType);
    } else {
      toast.error(dict.common.error);
    }
  }

  // Media file upload
  async function handleMediaUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploadingMedia(true);
    const formData = new FormData();
    formData.append("media", file);

    const result = await uploadReplyMedia(message.id, formData);
    setIsUploadingMedia(false);

    if (result?.success) {
      setMediaType(file.type);
      setMediaUrl(URL.createObjectURL(file));
      toast.success(dict.common.success);
    } else {
      toast.error(dict.settings.storageUnavailable);
    }
  }

  // Submit report
  async function handleConfirmReport() {
    setIsReporting(true);
    const result = await reportMessage(message.id, reportReason);
    setIsReporting(false);
    setShowReportModal(false);

    if (result?.success) {
      setStatus("flagged");
      toast.success(dict.inbox.reportSuccess);
    } else {
      toast.error(dict.common.error);
    }
  }

  // Restore/dismiss report
  async function handleRestoreMessage() {
    setIsRestoring(true);
    let result;
    if (message.reports && message.reports.length > 0) {
      result = await dismissReportAction(message.reports[0].id);
    } else {
      result = await approveFlaggedMessageAction(message.id);
    }
    setIsRestoring(false);

    if (result?.success) {
      setStatus("approved");
      toast.success(dict.inbox.reportDismissed);
    } else {
      toast.error(dict.common.error);
    }
  }

  if (isDeleted) return null;

  const dateObj = new Date(message.createdAt);
  const formattedDate = new Intl.DateTimeFormat(
    locale === "ar" ? "ar-EG" : "en-US",
    {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "numeric",
    },
  ).format(dateObj);

  const fullDateString = new Intl.DateTimeFormat(
    locale === "ar" ? "ar-EG" : "en-US",
    {
      dateStyle: "full",
      timeStyle: "medium",
    },
  ).format(dateObj);

  // Trust badge styling
  const trustBadge =
    trustScore >= 70
      ? {
          label: dict.inbox.highTrust.replace(/🛡️/g, "").trim(),
          badgeClass:
            "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20",
          icon: (
            <svg
              className="w-3 h-3 shrink-0"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
              <path d="m9 12 2 2 4-4" />
            </svg>
          ),
        }
      : trustScore <= 35
        ? {
            label: dict.inbox.lowTrust.replace(/⚠️/g, "").trim(),
            badgeClass:
              "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/25",
            icon: (
              <svg
                className="w-3 h-3 shrink-0"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
                <line x1="12" y1="9" x2="12" y2="13" />
                <line x1="12" y1="17" x2="12.01" y2="17" />
              </svg>
            ),
          }
        : {
            label: dict.inbox.normalTrust,
            badgeClass: "bg-muted/80 text-muted-foreground border-border/70",
            icon: (
              <svg
                className="w-3 h-3 shrink-0"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
              </svg>
            ),
          };

  const isFlagged = status === "flagged";
  const parsedPrompt = (() => {
    const match = message.content.match(/^\[سؤال:\s*(.+?)\]\n\n([\s\S]*)$/);
    if (match) {
      return { prompt: match[1], body: match[2] };
    }
    return { prompt: null, body: message.content };
  })();

  return (
    <article
      className={`group relative rounded-2xl border transition-all duration-200 p-4 sm:p-5 shadow-xs hover:shadow-md ${
        isFlagged
          ? "border-red-300/70 dark:border-red-900/60 bg-red-500/3 dark:bg-red-950/20"
          : isStarred
            ? "border-amber-300/80 dark:border-amber-700/60 bg-amber-500/3 dark:bg-amber-950/20"
            : isPinned
              ? "border-primary-400/50 dark:border-primary-700/50 bg-card hover:border-primary-500/40"
              : "border-border/90 bg-card hover:border-border"
      }`}
    >
      {/* Top Header: Identity, Badges, Date, and Quick Actions */}
      <div className="flex items-center justify-between gap-3 mb-3.5 flex-wrap">
        <div className="flex items-center gap-2.5 flex-wrap min-w-0">
          {/* Stylized Anonymous Avatar */}
          <div className="w-8 h-8 rounded-full bg-linear-to-tr from-primary-500/15 via-primary-500/10 to-purple-500/15 border border-primary-500/20 flex items-center justify-center text-primary-600 dark:text-primary-400 shadow-xs shrink-0">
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
              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
              <circle cx="12" cy="7" r="4" />
            </svg>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-xs font-semibold text-foreground/90">
              {dict.inbox.anonymous ||
                (locale === "ar" ? "مجهول" : "Anonymous")}
            </span>

            {/* Trust badge */}
            <span
              className={`inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full border transition-colors ${trustBadge.badgeClass}`}
              title={`${dict.inbox.trustScore}: ${trustScore}%`}
            >
              {trustBadge.icon}
              <span>{trustBadge.label}</span>
            </span>

            {/* Pinned status badge */}
            {isPinned && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[11px] font-semibold text-amber-700 dark:text-amber-300 border border-amber-500/30">
                <svg
                  className="w-3 h-3"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path d="M16 12V4h1V2H7v2h1v8l-2 2v2h5.2v6h1.6v-6H18v-2l-2-2z" />
                </svg>
                <span>
                  {dict.inbox?.pinned || (locale === "ar" ? "مثبتة" : "Pinned")}
                </span>
              </span>
            )}

            {/* Public on Profile status badge */}
            {isPublic && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
                <svg
                  className="w-3 h-3"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  aria-hidden="true"
                >
                  <circle cx="12" cy="12" r="10" />
                  <line x1="2" y1="12" x2="22" y2="12" />
                  <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
                </svg>
                <span>
                  {dict.inbox?.publicBadge || (locale === "ar" ? "معروضة بالملف" : "Public")}
                </span>
              </span>
            )}

            {/* Flagged / Reported badge */}
            {isFlagged && (
              <span className="inline-flex items-center gap-1 rounded-full bg-red-500/15 px-2 py-0.5 text-[11px] font-semibold text-red-700 dark:text-red-300 border border-red-500/30">
                <svg
                  className="w-3 h-3"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  aria-hidden="true"
                >
                  <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
                  <line x1="12" y1="9" x2="12" y2="13" />
                  <line x1="12" y1="17" x2="12.01" y2="17" />
                </svg>
                <span>{dict.inbox.tabReported}</span>
              </span>
            )}
          </div>
        </div>

        {/* Date & Quick Action Icons */}
        <div className="flex items-center gap-1.5 ms-auto shrink-0">
          <time
            dateTime={dateObj.toISOString()}
            title={fullDateString}
            className="text-[11px] text-muted-foreground flex items-center gap-1 me-1 font-mono tracking-tight"
          >
            <svg
              className="w-3 h-3 text-muted-foreground/70"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <circle cx="12" cy="12" r="10" />
              <polyline points="12 6 12 12 16 14" />
            </svg>
            <span>{formattedDate}</span>
          </time>

          {/* Copy Message Text Button */}
          <button
            type="button"
            onClick={() => handleCopyText(parsedPrompt.body)}
            className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/80 transition-all duration-150 active:scale-95"
            title={
              dict.inbox?.copyMessage ||
              (locale === "ar" ? "نسخ نص الرسالة" : "Copy message text")
            }
            aria-label={
              dict.inbox?.copyMessage ||
              (locale === "ar" ? "نسخ نص الرسالة" : "Copy message text")
            }
          >
            {isCopied ? (
              <svg
                className="w-4 h-4 text-emerald-600 dark:text-emerald-400"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
              >
                <polyline points="20 6 9 17 4 12" />
              </svg>
            ) : (
              <svg
                className="w-4 h-4"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
              </svg>
            )}
          </button>

          {/* Star Toggle Button */}
          <button
            type="button"
            onClick={handleToggleStar}
            className={`p-1.5 rounded-lg transition-all duration-150 active:scale-90 ${
              isStarred
                ? "text-amber-500 bg-amber-500/10 hover:bg-amber-500/20"
                : "text-muted-foreground hover:text-foreground hover:bg-muted/80"
            }`}
            title={isStarred ? dict.inbox.unstar : dict.inbox.star}
            aria-label={isStarred ? dict.inbox.unstar : dict.inbox.star}
          >
            <svg
              className={`w-4 h-4 transition-transform duration-200 ${
                isStarred
                  ? "scale-105 fill-amber-400 stroke-amber-500"
                  : "fill-none stroke-current"
              }`}
              viewBox="0 0 24 24"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
            </svg>
          </button>
        </div>
      </div>

      {/* Question Prompt Badge (if responding to a custom question prompt) */}
      {parsedPrompt.prompt && (
        <div className="mb-3 p-2.5 rounded-xl bg-primary-500/[0.07] dark:bg-primary-500/12 border border-primary-500/20 text-xs">
          <div className="flex items-center gap-1.5 font-semibold text-primary-700 dark:text-primary-300 mb-1">
            <svg
              className="w-3.5 h-3.5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
            >
              <circle cx="12" cy="12" r="10" />
              <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
              <line x1="12" y1="17" x2="12.01" y2="17" />
            </svg>
            <span>{locale === "ar" ? "سؤال موجه:" : "Prompt Question:"}</span>
          </div>
          <p className="text-foreground/90 font-medium ps-5 leading-relaxed">
            <HighlightedText text={parsedPrompt.prompt} query={searchQuery} />
          </p>
        </div>
      )}

      {/* Main Message Content */}
      <div className="mb-3.5">
        <p className="text-foreground whitespace-pre-wrap wrap-break-word leading-relaxed text-sm sm:text-base font-normal tracking-normal select-text">
          <HighlightedText text={parsedPrompt.body} query={searchQuery} />
        </p>
      </div>

      {/* Display Existing Saved Reply */}
      {savedReply && (
        <div className="mt-3.5 mb-4 rounded-xl border border-primary-500/25 bg-linear-to-br from-primary-500/4 to-purple-500/2 dark:from-primary-950/40 dark:to-purple-950/20 p-3.5 sm:p-4 space-y-2.5 shadow-xs">
          <div className="flex items-center justify-between flex-wrap gap-2 text-xs">
            <div className="flex items-center gap-2">
              <span className="w-5 h-5 rounded-md bg-primary-500/15 text-primary-600 dark:text-primary-400 flex items-center justify-center shrink-0">
                <svg
                  className="w-3 h-3"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                >
                  <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                </svg>
              </span>
              <span className="font-semibold text-primary-700 dark:text-primary-300">
                {dict.inbox.yourReply}
              </span>
              <span
                className={`inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
                  savedIsPublic
                    ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20"
                    : "bg-muted text-muted-foreground border-border/70"
                }`}
              >
                {savedIsPublic ? (
                  <>
                    <svg
                      className="w-2.5 h-2.5"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.5"
                    >
                      <circle cx="12" cy="12" r="10" />
                      <line x1="2" y1="12" x2="22" y2="12" />
                      <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
                    </svg>
                    <span>{dict.inbox.publicReplyBadge}</span>
                  </>
                ) : (
                  <>
                    <svg
                      className="w-2.5 h-2.5"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.5"
                    >
                      <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                    </svg>
                    <span>{dict.inbox.privateReplyBadge}</span>
                  </>
                )}
              </span>
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              {savedIsPublic && (
                <button
                  type="button"
                  onClick={handleTogglePin}
                  disabled={isTogglingPin}
                  className={`inline-flex items-center gap-1 text-[11px] font-medium px-2.5 py-1 rounded-lg border transition-all ${
                    isPinned
                      ? "text-amber-700 bg-amber-500/15 dark:text-amber-300 border-amber-500/30"
                      : "text-muted-foreground hover:text-foreground bg-card border-border/80 hover:bg-muted"
                  }`}
                  title={isPinned ? dict.inbox?.unpin : dict.inbox?.pin}
                >
                  <svg
                    className="w-3 h-3"
                    viewBox="0 0 24 24"
                    fill="currentColor"
                  >
                    <path d="M16 12V4h1V2H7v2h1v8l-2 2v2h5.2v6h1.6v-6H18v-2l-2-2z" />
                  </svg>
                  <span>{isPinned ? dict.inbox?.unpin : dict.inbox?.pin}</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setShowStoryModal(true)}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-purple-700 dark:text-purple-300 bg-purple-500/10 hover:bg-purple-500/20 border border-purple-500/20 px-2.5 py-1 rounded-lg transition-colors"
                title="مشاركة كبطاقة ستوري"
              >
                <svg
                  className="w-3 h-3"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
                  <circle cx="12" cy="13" r="4" />
                </svg>
                <span>{dict.social?.storyCardBtn || "ستوري"}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setReplyText(savedReply || "");
                  setIsPublicReply(savedIsPublic);
                  setIsReplyOpen(true);
                }}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-primary-700 dark:text-primary-300 bg-primary-500/10 hover:bg-primary-500/20 border border-primary-500/20 px-2.5 py-1 rounded-lg transition-colors"
                title={dict.inbox?.editReply || "تعديل الرد"}
              >
                <svg
                  className="w-3 h-3"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z" />
                </svg>
                <span>
                  {dict.inbox?.editReply ||
                    (locale === "ar" ? "تعديل" : "Edit")}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setShowConfirmDeleteReply(true)}
                disabled={isDeletingReply}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-red-600 dark:text-red-400 bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 px-2.5 py-1 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
                title={
                  dict.inbox?.deleteReply ||
                  (locale === "ar" ? "حذف الرد" : "Delete reply")
                }
              >
                <svg
                  className="w-3 h-3"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <polyline points="3 6 5 6 21 6" />
                  <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                  <line x1="10" y1="11" x2="10" y2="17" />
                  <line x1="14" y1="11" x2="14" y2="17" />
                </svg>
                <span>
                  {dict.inbox?.deleteReply ||
                    (locale === "ar" ? "حذف الرد" : "Delete")}
                </span>
              </button>
            </div>
          </div>

          <p className="text-sm text-foreground whitespace-pre-wrap wrap-break-word leading-relaxed font-normal">
            <HighlightedText text={savedReply} query={searchQuery} />
          </p>

          {/* Media preview */}
          {mediaUrl && (
            <div className="pt-1.5">
              {mediaType?.startsWith("video/") ? (
                <video
                  controls
                  src={mediaUrl}
                  className="max-h-60 rounded-xl w-full border border-border bg-black/5"
                >
                  <track kind="captions" />
                </video>
              ) : (
                <div className="flex items-center gap-2.5 p-2 rounded-xl bg-card border border-border/80">
                  <div className="w-7 h-7 rounded-lg bg-primary-500/15 text-primary-600 dark:text-primary-400 flex items-center justify-center shrink-0">
                    <svg
                      className="w-3.5 h-3.5"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <path d="M9 18V5l12-2v13" />
                      <circle cx="6" cy="18" r="3" />
                      <circle cx="18" cy="16" r="3" />
                    </svg>
                  </div>
                  <audio controls src={mediaUrl} className="w-full h-8" />
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Expandable Reply Composer */}
      {isReplyOpen && (
        <form
          onSubmit={handleSaveReply}
          className="mt-3.5 mb-4 p-4 rounded-2xl border-2 border-primary-500/30 bg-card/80 backdrop-blur-sm space-y-3.5 shadow-md animate-in fade-in duration-200"
        >
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
              <svg
                className="w-3.5 h-3.5 text-primary-600 dark:text-primary-400"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
              >
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
              </svg>
              <span>
                {savedReply
                  ? dict.inbox?.editReply ||
                    (locale === "ar" ? "تعديل الرد" : "Edit reply")
                  : dict.inbox.reply}
              </span>
            </label>
            <span className="text-[11px] font-mono text-muted-foreground">
              {replyText.length} {locale === "ar" ? "حرف" : "chars"}
            </span>
          </div>

          <textarea
            value={replyText}
            onChange={(e) => setReplyText(e.target.value)}
            rows={3}
            required={!mediaUrl}
            placeholder={dict.inbox.replyPlaceholder}
            className="w-full rounded-xl border border-input bg-card p-3 text-sm placeholder:text-muted-foreground focus:ring-2 focus:ring-primary-500 focus:border-primary-500 focus:outline-none resize-none leading-relaxed transition-all"
          />

          {/* Privacy Switch: Public vs Private segmented control */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setIsPublicReply(true)}
              className={`flex items-start gap-2.5 p-2.5 rounded-xl border text-start transition-all cursor-pointer ${
                isPublicReply
                  ? "border-primary-500 bg-primary-500/10 text-foreground ring-1 ring-primary-500/30 shadow-xs"
                  : "border-border/80 bg-card text-muted-foreground hover:bg-muted/60"
              }`}
            >
              <div
                className={`p-1.5 rounded-lg shrink-0 ${isPublicReply ? "bg-primary-600 text-white" : "bg-muted text-muted-foreground"}`}
              >
                <svg
                  className="w-3.5 h-3.5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                >
                  <circle cx="12" cy="12" r="10" />
                  <line x1="2" y1="12" x2="22" y2="12" />
                  <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
                </svg>
              </div>
              <div className="min-w-0">
                <div className="text-xs font-semibold">
                  {dict.inbox.replyPublic}
                </div>
                <div className="text-[10px] text-muted-foreground truncate">
                  {locale === "ar"
                    ? "يظهر في ملفك الشخصي للجميع"
                    : "Visible on your public profile"}
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setIsPublicReply(false)}
              className={`flex items-start gap-2.5 p-2.5 rounded-xl border text-start transition-all cursor-pointer ${
                !isPublicReply
                  ? "border-primary-500 bg-primary-500/10 text-foreground ring-1 ring-primary-500/30 shadow-xs"
                  : "border-border/80 bg-card text-muted-foreground hover:bg-muted/60"
              }`}
            >
              <div
                className={`p-1.5 rounded-lg shrink-0 ${!isPublicReply ? "bg-primary-600 text-white" : "bg-muted text-muted-foreground"}`}
              >
                <svg
                  className="w-3.5 h-3.5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                >
                  <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                  <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                </svg>
              </div>
              <div className="min-w-0">
                <div className="text-xs font-semibold">
                  {dict.inbox.replyPrivate}
                </div>
                <div className="text-[10px] text-muted-foreground truncate">
                  {locale === "ar"
                    ? "خاص بك ولا يظهر للزوار"
                    : "Saved in inbox only; visitors cannot see it"}
                </div>
              </div>
            </button>
          </div>

          {/* Media preview chip if attached */}
          {mediaUrl && (
            <div className="flex items-center justify-between gap-2 p-2 rounded-xl bg-muted/60 border border-border">
              <div className="flex items-center gap-2 text-xs truncate">
                <span className="p-1 rounded-md bg-primary-500/15 text-primary-600 dark:text-primary-400">
                  <svg
                    className="w-3.5 h-3.5"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48" />
                  </svg>
                </span>
                <span className="truncate font-medium">
                  {mediaType?.startsWith("video/")
                    ? locale === "ar"
                      ? "فيديو مرفق"
                      : "Video attached"
                    : locale === "ar"
                      ? "ملف صوتي مرفق"
                      : "Audio attached"}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setMediaUrl(null);
                  setMediaType(null);
                }}
                className="text-xs text-red-500 hover:text-red-600 font-medium px-2 py-0.5 rounded-md hover:bg-red-500/10 transition-colors"
              >
                {dict.inbox?.removeAttachment ||
                  (locale === "ar" ? "إزالة المرفق" : "Remove")}
              </button>
            </div>
          )}

          {/* Action Bar */}
          <div className="flex items-center justify-between gap-2 pt-1 border-t border-border/70 flex-wrap">
            <label
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-border text-xs font-medium cursor-pointer hover:bg-muted transition-colors ${
                isUploadingMedia ? "opacity-50 pointer-events-none" : ""
              }`}
            >
              <svg
                className="w-3.5 h-3.5 text-muted-foreground"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48" />
              </svg>
              <span>
                {isUploadingMedia
                  ? dict.common.loading
                  : dict.inbox.uploadMedia}
              </span>
              <input
                type="file"
                accept="audio/*,video/*"
                onChange={handleMediaUpload}
                className="hidden"
              />
            </label>

            <div className="flex items-center gap-2">
              {savedReply && (
                <button
                  type="button"
                  onClick={() => setShowConfirmDeleteReply(true)}
                  disabled={isDeletingReply || isSavingReply}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-500/10 border border-red-500/20 transition-colors cursor-pointer disabled:opacity-50"
                  title={
                    dict.inbox?.deleteReply ||
                    (locale === "ar" ? "حذف الرد" : "Delete reply")
                  }
                >
                  <svg
                    className="w-3.5 h-3.5"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <polyline points="3 6 5 6 21 6" />
                    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                  </svg>
                  <span>
                    {dict.inbox?.deleteReply ||
                      (locale === "ar" ? "حذف الرد" : "Delete")}
                  </span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsReplyOpen(false)}
                className="px-3.5 py-1.5 rounded-xl text-xs font-medium text-muted-foreground hover:bg-muted transition-colors"
              >
                {dict.common.cancel}
              </button>
              <button
                type="submit"
                disabled={isSavingReply}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-primary-600 hover:bg-primary-700 text-white text-xs font-semibold shadow-xs transition-all disabled:opacity-50"
              >
                {isSavingReply ? (
                  <>
                    <svg
                      className="w-3.5 h-3.5 animate-spin"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.5"
                    >
                      <circle
                        cx="12"
                        cy="12"
                        r="10"
                        strokeDasharray="32"
                        strokeDashoffset="10"
                      />
                    </svg>
                    <span>{dict.common.loading}</span>
                  </>
                ) : (
                  <>
                    <svg
                      className="w-3.5 h-3.5"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <line x1="22" y1="2" x2="11" y2="13" />
                      <polygon points="22 2 15 22 11 13 2 9 22 2" />
                    </svg>
                    <span>{dict.inbox.sendReply}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Footer Action Bar */}
      <div className="flex items-center justify-between pt-3 border-t border-border/80 flex-wrap gap-2 text-xs">
        {/* Primary User Actions */}
        <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
          {/* Reply Button */}
          <button
            type="button"
            onClick={() => {
              if (savedReply && !isReplyOpen) {
                setReplyText(savedReply);
                setIsPublicReply(savedIsPublic);
              }
              setIsReplyOpen(!isReplyOpen);
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
              isReplyOpen
                ? "bg-primary-600 text-white shadow-xs"
                : savedReply
                  ? "bg-primary-500/10 text-primary-700 dark:text-primary-300 hover:bg-primary-500/20"
                  : "bg-muted/70 text-foreground hover:bg-muted"
            }`}
          >
            <svg
              className="w-3.5 h-3.5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <polyline points="9 17 4 12 9 7" />
              <path d="M20 18v-2a4 4 0 0 0-4-4H4" />
            </svg>
            <span>
              {savedReply
                ? dict.inbox?.editReply ||
                  (locale === "ar" ? "تعديل الرد" : "Edit reply")
                : dict.inbox.reply}
            </span>
          </button>

          {/* Toggle Public on Profile Button */}
          <button
            type="button"
            onClick={handleTogglePublic}
            disabled={isTogglingPublic}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
              isPublic
                ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/25 shadow-2xs"
                : "bg-muted/70 text-muted-foreground hover:text-foreground hover:bg-muted border border-border/70"
            }`}
            title={
              isPublic
                ? dict.inbox?.makePrivate || "إخفاء من الملف"
                : dict.inbox?.makePublic || "عرض في الملف"
            }
          >
            <svg
              className={`w-3.5 h-3.5 ${isTogglingPublic ? "animate-spin" : ""}`}
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <circle cx="12" cy="12" r="10" />
              <line x1="2" y1="12" x2="22" y2="12" />
              <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
            </svg>
            <span>
              {isTogglingPublic
                ? dict.common.loading
                : isPublic
                  ? dict.inbox?.publicBadge || (locale === "ar" ? "معروضة بالملف" : "Public")
                  : dict.inbox?.makePublic || (locale === "ar" ? "عرض بالملف" : "Show on Profile")}
            </span>
          </button>

          {/* Pin directly to profile if public and no reply bubble yet */}
          {isPublic && !savedReply && (
            <button
              type="button"
              onClick={handleTogglePin}
              disabled={isTogglingPin}
              className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1.5 rounded-xl border transition-all cursor-pointer ${
                isPinned
                  ? "text-amber-700 bg-amber-500/15 dark:text-amber-300 border-amber-500/30"
                  : "text-muted-foreground hover:text-foreground bg-card border-border/80 hover:bg-muted"
              }`}
              title={isPinned ? dict.inbox?.unpin : dict.inbox?.pin}
            >
              <svg className="w-3 h-3" viewBox="0 0 24 24" fill="currentColor">
                <path d="M16 12V4h1V2H7v2h1v8l-2 2v2h5.2v6h1.6v-6H18v-2l-2-2z" />
              </svg>
              <span>{isPinned ? dict.inbox?.unpin : dict.inbox?.pin}</span>
            </button>
          )}

          {/* Share to Story Button */}
          <button
            type="button"
            onClick={() => setShowStoryModal(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-purple-700 dark:text-purple-300 bg-purple-500/10 hover:bg-purple-500/20 transition-all border border-purple-500/20 shadow-2xs"
            title="مشاركة كبطاقة ستوري"
          >
            <svg
              className="w-3.5 h-3.5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
              <circle cx="12" cy="13" r="4" />
            </svg>
            <span>{dict.social?.storyCardBtn || "ستوري"}</span>
          </button>

          {/* Sender Clues Button */}
          <button
            type="button"
            onClick={() => setShowCluesModal(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-indigo-700 dark:text-indigo-300 bg-indigo-500/10 hover:bg-indigo-500/20 transition-all border border-indigo-500/20 shadow-2xs"
            title={dict.clues?.title || "تلميحات عن المرسل"}
          >
            <svg
              className="w-3.5 h-3.5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
              <path d="m11 8 1 2 2 1-2 1-1 2-1-2-2-1 2-1z" />
            </svg>
            <span>
              {dict.clues?.cluesBtn || (locale === "ar" ? "تلميحات" : "Clues")}
            </span>
          </button>

          {/* If Flagged: Restore Button */}
          {isFlagged && (
            <button
              type="button"
              onClick={handleRestoreMessage}
              disabled={isRestoring}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/20 transition-colors disabled:opacity-50"
            >
              <svg
                className="w-3.5 h-3.5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                <path d="m9 12 2 2 4-4" />
              </svg>
              <span>
                {isRestoring ? dict.common.loading : dict.inbox.restoreMessage}
              </span>
            </button>
          )}
        </div>

        {/* Secondary / Moderation Actions */}
        <div className="flex items-center gap-1 ms-auto">
          {/* Report Button (when not flagged) */}
          {!isFlagged && (
            <button
              type="button"
              onClick={() => setShowReportModal(true)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-muted-foreground hover:text-amber-600 dark:hover:text-amber-400 hover:bg-amber-500/10 transition-colors"
              title={dict.inbox.report}
              aria-label={dict.inbox.report}
            >
              <svg
                className="w-3.5 h-3.5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z" />
                <line x1="4" y1="22" x2="4" y2="15" />
              </svg>
              <span className="hidden sm:inline">{dict.inbox.report}</span>
            </button>
          )}

          {/* Block Sender Button */}
          <button
            type="button"
            onClick={handleBlockSender}
            disabled={isBlocking}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-muted-foreground hover:text-red-600 dark:hover:text-red-400 hover:bg-red-500/10 transition-colors disabled:opacity-50"
            title={dict.inbox.blockSender}
            aria-label={dict.inbox.blockSender}
          >
            <svg
              className="w-3.5 h-3.5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <circle cx="12" cy="12" r="10" />
              <line x1="4.93" y1="4.93" x2="19.07" y2="19.07" />
            </svg>
            <span className="hidden sm:inline">{dict.inbox.blockSender}</span>
          </button>

          {/* Delete Message Button */}
          <button
            type="button"
            onClick={() => setShowConfirmDelete(true)}
            disabled={isDeleting}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-muted-foreground hover:text-red-600 dark:hover:text-red-400 hover:bg-red-500/10 transition-colors disabled:opacity-50"
            title={dict.common.delete}
            aria-label={dict.common.delete}
          >
            <svg
              className="w-3.5 h-3.5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <polyline points="3 6 5 6 21 6" />
              <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
              <line x1="10" y1="11" x2="10" y2="17" />
              <line x1="14" y1="11" x2="14" y2="17" />
            </svg>
            <span className="hidden sm:inline">{dict.common.delete}</span>
          </button>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      <ConfirmDialog
        isOpen={showConfirmDelete}
        title={dict.common.delete}
        description={dict.inbox.deleteConfirm}
        confirmLabel={dict.common.delete}
        cancelLabel={dict.common.cancel}
        isDestructive={true}
        isLoading={isDeleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setShowConfirmDelete(false)}
      />

      {/* Delete Reply Confirmation Modal */}
      <ConfirmDialog
        isOpen={showConfirmDeleteReply}
        title={
          dict.inbox?.deleteReplyTitle ||
          (locale === "ar" ? "حذف الرد" : "Delete Reply")
        }
        description={
          dict.inbox?.deleteReplyConfirm ||
          (locale === "ar"
            ? "هل أنت متأكد من حذف ردك؟ سيتم إخفاء الرد من ملفك الشخصي ومن الرسالة."
            : "Are you sure you want to delete your reply? It will be removed from your profile and this message.")
        }
        confirmLabel={dict.common.delete}
        cancelLabel={dict.common.cancel}
        isDestructive={true}
        isLoading={isDeletingReply}
        onConfirm={handleConfirmDeleteReply}
        onCancel={() => setShowConfirmDeleteReply(false)}
      />

      {/* Report Modal */}
      {showReportModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-200"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget && !isReporting)
              setShowReportModal(false);
          }}
        >
          <div className="bg-card text-card-foreground border border-border rounded-2xl p-5 sm:p-6 max-w-md w-full shadow-2xl space-y-4 animate-in zoom-in-95 duration-200">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                  <svg
                    className="w-5 h-5"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
                    <line x1="12" y1="9" x2="12" y2="13" />
                    <line x1="12" y1="17" x2="12.01" y2="17" />
                  </svg>
                </div>
                <div>
                  <h3 className="text-base font-bold text-foreground">
                    {dict.inbox.reportTitle}
                  </h3>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {dict.inbox.reportDesc}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowReportModal(false)}
                disabled={isReporting}
                className="p-1 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                aria-label={dict.common.cancel}
              >
                <svg
                  className="w-4 h-4"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>

            <div className="space-y-2 pt-1">
              {[
                { id: "spam", label: dict.inbox.reasonSpam },
                { id: "harassment", label: dict.inbox.reasonHarassment },
                { id: "inappropriate", label: dict.inbox.reasonInappropriate },
                { id: "other", label: dict.inbox.reasonOther },
              ].map((reason) => (
                <label
                  key={reason.id}
                  className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-all ${
                    reportReason === reason.id
                      ? "border-primary-500 bg-primary-500/10 text-foreground font-medium ring-1 ring-primary-500/20"
                      : "border-border hover:bg-muted text-muted-foreground"
                  }`}
                >
                  <input
                    type="radio"
                    name="reportReason"
                    value={reason.id}
                    checked={reportReason === reason.id}
                    onChange={() => setReportReason(reason.id)}
                    className="text-primary-600 focus:ring-primary-500 accent-primary-600 w-4 h-4"
                  />
                  <span className="text-xs sm:text-sm">{reason.label}</span>
                </label>
              ))}
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setShowReportModal(false)}
                disabled={isReporting}
                className="px-4 py-2 rounded-xl border border-border text-xs font-semibold hover:bg-muted transition-colors disabled:opacity-50"
              >
                {dict.common.cancel}
              </button>
              <button
                type="button"
                onClick={handleConfirmReport}
                disabled={isReporting}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-red-600 text-white hover:bg-red-700 text-xs font-semibold disabled:opacity-50 shadow-xs transition-colors"
              >
                {isReporting ? (
                  <>
                    <svg
                      className="w-3.5 h-3.5 animate-spin"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.5"
                    >
                      <circle
                        cx="12"
                        cy="12"
                        r="10"
                        strokeDasharray="32"
                        strokeDashoffset="10"
                      />
                    </svg>
                    <span>{dict.common.loading}</span>
                  </>
                ) : (
                  <span>{dict.inbox.report}</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Story Card Modal */}
      <StoryCardModal
        isOpen={showStoryModal}
        onClose={() => setShowStoryModal(false)}
        dict={dict}
        type="message"
        username={username || "user"}
        messageContent={message.content}
        replyContent={savedReply || undefined}
      />

      {/* Sender Clues Modal */}
      <SenderCluesModal
        isOpen={showCluesModal}
        onClose={() => setShowCluesModal(false)}
        messageId={message.id}
        dict={dict}
      />
    </article>
  );
}
