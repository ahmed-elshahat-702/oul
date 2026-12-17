"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import Image from "next/image";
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
import { createPortal } from "react-dom";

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
              className="bg-warning/25 text-foreground rounded-xs px-0.5 font-medium transition-colors"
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

  // Overflow menu state
  const [showMenu, setShowMenu] = useState(false);
  const [openUpwards, setOpenUpwards] = useState(false);
  const [menuPos, setMenuPos] = useState<{
    right: number;
    top: number;
    bottom: number;
    maxHeight: number;
  } | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Report state
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportReason, setReportReason] = useState("inappropriate");
  const [isReporting, setIsReporting] = useState(false);

  // Dismiss report / restore
  const [isRestoring, setIsRestoring] = useState(false);

  // Detect whether to open upwards or downwards depending on obstacles (bottom tabs, viewport)
  const checkPlacement = useCallback(() => {
    if (typeof window === "undefined" || !menuRef.current) return false;

    const rect = menuRef.current.getBoundingClientRect();

    // Check bottom obstacle (e.g. mobile bottom navigation bar or viewport edge)
    const bottomNav = document.querySelector(
      'nav[aria-label="Mobile Bottom Navigation"]',
    );
    const bottomNavRect =
      bottomNav && window.getComputedStyle(bottomNav).display !== "none"
        ? bottomNav.getBoundingClientRect()
        : null;

    const viewportHeight = window.visualViewport
      ? window.visualViewport.height
      : window.innerHeight;

    const bottomLimit =
      bottomNavRect && bottomNavRect.top > 0
        ? Math.min(bottomNavRect.top, viewportHeight)
        : viewportHeight;

    // Check top obstacle (e.g. sticky header or top of viewport)
    const header = document.querySelector("header");
    const headerRect =
      header && window.getComputedStyle(header).position === "sticky"
        ? header.getBoundingClientRect()
        : null;
    const topLimit = headerRect ? Math.max(0, headerRect.bottom) : 0;

    const spaceBelow = bottomLimit - rect.bottom;
    const spaceAbove = rect.top - topLimit;

    // Dropdown estimated or measured height
    const menuHeight = dropdownRef.current?.offsetHeight || 250;

    // Open upwards if there's not enough room below and there is more room above
    return spaceBelow < menuHeight + 12 && spaceAbove > spaceBelow;
  }, []);

  const updateMenuLayout = useCallback(() => {
    if (typeof window === "undefined" || !menuRef.current) return;
    const rect = menuRef.current.getBoundingClientRect();
    const upwards = checkPlacement();
    setOpenUpwards(upwards);
    setMenuPos({
      right: window.innerWidth - rect.right,
      top: rect.bottom + 8,
      bottom: window.innerHeight - rect.top + 8,
      maxHeight: upwards
        ? rect.top - 12
        : window.innerHeight - rect.bottom - 12,
    });
  }, [checkPlacement]);

  const handleToggleMenu = () => {
    if (!showMenu) {
      updateMenuLayout();
      setShowMenu(true);
    } else {
      setShowMenu(false);
    }
  };

  // Close overflow menu on outside click or Escape key, and update position on scroll/resize
  useEffect(() => {
    if (!showMenu) return;

    // Refine placement once mounted with measured dimensions
    const raf = requestAnimationFrame(updateMenuLayout);

    function handleClickOutside(e: MouseEvent | TouchEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setShowMenu(false);
      }
    }

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setShowMenu(false);
      }
    }

    function handleScrollOrResize() {
      updateMenuLayout();
    }

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("touchstart", handleClickOutside, {
      passive: true,
    });
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("scroll", handleScrollOrResize, { passive: true });
    window.addEventListener("resize", handleScrollOrResize);

    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("touchstart", handleClickOutside);
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("scroll", handleScrollOrResize);
      window.removeEventListener("resize", handleScrollOrResize);
    };
  }, [showMenu, updateMenuLayout]);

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

  // Toggle message public on profile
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
          (locale === "ar"
            ? "تم حذف الرد بنجاح"
            : "Reply deleted successfully"),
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
    const input = e.currentTarget;
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploadingMedia(true);
    const formData = new FormData();
    formData.append("media", file);

    try {
      const result = await uploadReplyMedia(message.id, formData);
      if (result?.success && result.data?.mediaUrl) {
        setMediaType(result.data.mediaType || file.type);
        setMediaUrl(result.data.mediaUrl);
        toast.success(dict.common.success);
      } else if (result?.error === "fileTooLarge") {
        toast.error(dict.inbox.mediaFileTooLarge);
      } else if (result?.error === "invalidMedia") {
        toast.error(dict.inbox.invalidMedia);
      } else if (result?.error === "storageUnavailable") {
        toast.error(dict.settings.storageUnavailable);
      } else {
        toast.error(dict.common.error);
      }
    } catch {
      toast.error(dict.common.error);
    } finally {
      setIsUploadingMedia(false);
      input.value = "";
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

  const isFlagged = status === "flagged";
  const parsedPrompt = (() => {
    const match = message.content.match(/^\[سؤال:\s*(.+?)\]\n\n([\s\S]*)$/);
    if (match) {
      return { prompt: match[1], body: match[2] };
    }
    return { prompt: null, body: message.content };
  })();
  const menuStyle = menuPos
    ? {
        position: "fixed" as const,
        right: menuPos.right,
        ...(openUpwards ? { bottom: menuPos.bottom } : { top: menuPos.top }),
        width: 224,
        maxHeight: menuPos.maxHeight,
        zIndex: 1000,
      }
    : undefined;

  return (
    <article
      className={`group relative overflow-hidden rounded-2xl border p-4 ps-5 shadow-oul-sm transition-all duration-500 ease-apple hover:-translate-y-0.5 hover:shadow-oul sm:p-5 sm:ps-6 ${
        showMenu ? "z-30" : ""
      } ${
        isFlagged
          ? "border-destructive/30 bg-destructive/4"
          : "border-border/70 bg-card/80 backdrop-blur-sm hover:border-primary-500/25"
      }`}
    >
      {/* Accent rail */}
      <div
        className={`absolute inset-y-4 inset-s-0 w-0.75 rounded-full ${
          isFlagged
            ? "bg-destructive"
            : "bg-linear-to-b from-primary-400 to-primary-600"
        }`}
        aria-hidden="true"
      />
      <div
        className="oul-hairline absolute inset-x-0 top-0 h-px"
        aria-hidden="true"
      />

      {/* Top Header: Identity, Badges, Date, and Quick Star/Copy */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 flex-wrap items-center gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border/60 bg-elevated text-muted-foreground">
            <svg
              className="h-4 w-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M20 13c0 3.87-3.58 7-8 7-1.05 0-2.06-.18-2.97-.5L4 21l1.2-3.6C4.45 16.23 4 14.67 4 13c0-3.87 3.58-7 8-7s8 3.13 8 7Z" />
              <path d="M9.5 12.5h.01M14.5 12.5h.01" />
            </svg>
          </div>
          <span className="text-[12px] font-semibold text-foreground/90">
            {dict.inbox.anonymous || (locale === "ar" ? "مجهول" : "Anonymous")}
          </span>

          {/* Trust badge (Shown only for unusual trust levels: >= 70 or <= 35) */}
          {trustScore >= 70 && (
            <span
              className="inline-flex items-center gap-1 text-[11px] font-medium text-success"
              title={`${dict.inbox.trustScore}: ${trustScore}%`}
            >
              <svg
                className="w-3 h-3 shrink-0"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                <path d="m9 12 2 2 4-4" />
              </svg>
              <span>{dict.inbox.highTrust.replace(/🛡️/g, "").trim()}</span>
            </span>
          )}

          {trustScore <= 35 && (
            <span
              className="inline-flex items-center gap-1 text-[11px] font-medium text-warning"
              title={`${dict.inbox.trustScore}: ${trustScore}%`}
            >
              <svg
                className="w-3 h-3 shrink-0"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
                <line x1="12" y1="9" x2="12" y2="13" />
                <line x1="12" y1="17" x2="12.01" y2="17" />
              </svg>
              <span>{dict.inbox.lowTrust.replace(/⚠️/g, "").trim()}</span>
            </span>
          )}

          {/* Pinned status badge (subtle text with icon) */}
          {isPinned && (
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-warning">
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
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
              <svg
                className="w-3 h-3 text-success"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                aria-hidden="true"
              >
                <circle cx="12" cy="12" r="10" />
                <line x1="2" y1="12" x2="22" y2="12" />
                <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
              </svg>
              <span>
                {dict.inbox?.publicBadge ||
                  (locale === "ar" ? "معروضة بالملف" : "Public")}
              </span>
            </span>
          )}

          {/* Flagged / Reported badge */}
          {isFlagged && (
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-destructive">
              <svg
                className="w-3 h-3"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                aria-hidden="true"
              >
                <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z" />
                <line x1="4" y1="22" x2="4" y2="15" />
              </svg>
              <span>{dict.inbox.tabReported}</span>
            </span>
          )}
        </div>

        {/* Date & Quick Action Icons */}
        <div className="flex items-center gap-1 ms-auto shrink-0">
          <time
            dateTime={dateObj.toISOString()}
            title={fullDateString}
            className="text-xs text-muted-foreground me-1 font-mono tracking-tight"
          >
            {formattedDate}
          </time>

          {/* Copy Message Text Button */}
          <button
            type="button"
            onClick={() => handleCopyText(parsedPrompt.body)}
            className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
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
                className="w-4 h-4 text-success"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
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
            className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
              isStarred
                ? "text-warning hover:bg-warning/10"
                : "text-muted-foreground hover:text-foreground hover:bg-muted"
            }`}
            title={isStarred ? dict.inbox.unstar : dict.inbox.star}
            aria-label={isStarred ? dict.inbox.unstar : dict.inbox.star}
          >
            <svg
              className={`w-4 h-4 ${
                isStarred
                  ? "fill-warning stroke-warning"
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
        <div className="mb-3.5 rounded-lg border border-border/60 bg-elevated/40 px-3 py-2.5">
          <div className="mb-1 flex items-center gap-1.5 text-[10px] font-semibold text-primary-300">
            <svg
              className="h-3 w-3"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="9" />
              <circle cx="12" cy="12" r="3.5" />
            </svg>
            <span>{locale === "ar" ? "سؤال موجه" : "Prompt"}</span>
          </div>
          <p className="text-[12px] font-medium leading-relaxed text-foreground/85">
            <HighlightedText text={parsedPrompt.prompt} query={searchQuery} />
          </p>
        </div>
      )}

      {/* Main Message Content — Highest visual priority */}
      <div className="mb-3.5">
        <p className="oul-message-text select-text">
          <HighlightedText text={parsedPrompt.body} query={searchQuery} />
        </p>
      </div>

      {/* Display Existing Saved Reply — quiet owner bubble */}
      {savedReply && (
        <div className="mb-3.5 mt-3 space-y-2 rounded-xl border border-primary-500/15 bg-primary-500/5 p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-1.5">
              <span className="flex h-5 w-5 items-center justify-center rounded-full border border-primary-500/25 bg-primary-500/15 text-[8px] font-semibold text-primary-300">
                {(dict.inbox.yourReply || "Y").charAt(0)}
              </span>
              <span className="text-[11px] font-semibold text-primary-300">
                {dict.inbox.yourReply}
              </span>
              <span className="text-[10px] font-normal text-subtle-foreground">
                {savedIsPublic
                  ? `(${dict.inbox.publicReplyBadge})`
                  : `(${dict.inbox.privateReplyBadge})`}
              </span>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  setReplyText(savedReply || "");
                  setIsPublicReply(savedIsPublic);
                  setIsReplyOpen(true);
                }}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
                title={
                  dict.inbox?.editReply ||
                  (locale === "ar" ? "تعديل الرد" : "Edit reply")
                }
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
                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors cursor-pointer disabled:opacity-50"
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
                </svg>
                <span>
                  {dict.inbox?.deleteReply ||
                    (locale === "ar" ? "حذف" : "Delete")}
                </span>
              </button>
            </div>
          </div>

          <p className="text-sm text-foreground whitespace-pre-wrap wrap-break-word leading-relaxed font-normal">
            <HighlightedText text={savedReply} query={searchQuery} />
          </p>

          {/* Media preview */}
          {mediaUrl && (
            <div className="pt-1">
              {mediaType?.startsWith("image/") ? (
                <Image
                  src={mediaUrl}
                  alt={locale === "ar" ? "وسائط الرد" : "Reply media"}
                  className="max-h-60 w-full rounded-lg border border-border object-contain"
                  width={800}
                  height={600}
                  unoptimized
                />
              ) : mediaType?.startsWith("video/") ? (
                <video
                  controls
                  src={mediaUrl}
                  className="max-h-60 w-full rounded-lg border border-border bg-elevated"
                >
                  <track kind="captions" />
                </video>
              ) : (
                <div className="flex items-center gap-2.5 p-2 rounded-lg bg-muted/40 border border-border">
                  <svg
                    className="w-4 h-4 text-primary-600 dark:text-primary-400 shrink-0"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <path d="M9 18V5l12-2v13" />
                    <circle cx="6" cy="18" r="3" />
                    <circle cx="18" cy="16" r="3" />
                  </svg>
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
          className="mb-3.5 mt-3 space-y-3 rounded-xl border border-border/70 bg-elevated/50 p-3.5 sm:p-4"
        >
          <div className="flex items-center justify-between">
            <label className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
              <svg
                className="h-3.5 w-3.5 text-primary-300 rtl:rotate-180"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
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
            className="w-full rounded-xl border border-transparent bg-input p-3 text-sm placeholder:text-muted-foreground/70 focus:outline-none focus:ring-2 focus:ring-ring focus:border-transparent resize-none leading-relaxed transition-colors duration-200 ease-apple"
          />

          {/* Privacy Switch: Public vs Private segmented control */}
          <div className="grid grid-cols-2 gap-2 text-xs">
            <button
              type="button"
              onClick={() => setIsPublicReply(true)}
              className={`flex items-center justify-center gap-2 p-2.5 rounded-xl border text-center font-medium transition-colors cursor-pointer ${
                isPublicReply
                  ? "border-primary-500/30 bg-primary-500/12 text-primary-400"
                  : "border-border bg-input text-muted-foreground hover:bg-muted"
              }`}
            >
              <svg
                className="w-3.5 h-3.5 shrink-0"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <circle cx="12" cy="12" r="10" />
                <line x1="2" y1="12" x2="22" y2="12" />
                <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
              </svg>
              <span>{dict.inbox.replyPublic}</span>
            </button>

            <button
              type="button"
              onClick={() => setIsPublicReply(false)}
              className={`flex items-center justify-center gap-2 p-2.5 rounded-xl border text-center font-medium transition-colors cursor-pointer ${
                !isPublicReply
                  ? "border-primary-500/30 bg-primary-500/12 text-primary-400"
                  : "border-border bg-input text-muted-foreground hover:bg-muted"
              }`}
            >
              <svg
                className="w-3.5 h-3.5 shrink-0"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                <path d="M7 11V7a5 5 0 0 1 10 0v4" />
              </svg>
              <span>{dict.inbox.replyPrivate}</span>
            </button>
          </div>

          {/* Media preview chip if attached */}
          {mediaUrl && (
            <div className="flex items-center justify-between gap-2 p-2 rounded-lg bg-muted/50 border border-border text-xs">
              <div className="flex items-center gap-2 truncate">
                <svg
                  className="w-3.5 h-3.5 text-primary-600 dark:text-primary-400 shrink-0"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48" />
                </svg>
                <span className="truncate font-medium">
                  {mediaType?.startsWith("video/")
                    ? locale === "ar"
                      ? "فيديو مرفق"
                      : "Video attached"
                    : mediaType?.startsWith("image/")
                      ? locale === "ar"
                        ? "صورة مرفقة"
                        : "Image attached"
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
                className="text-xs text-destructive hover:underline font-medium px-1 cursor-pointer"
              >
                {dict.inbox?.removeAttachment ||
                  (locale === "ar" ? "إزالة" : "Remove")}
              </button>
            </div>
          )}

          {/* Action Bar */}
          <div className="flex items-center justify-between gap-2 pt-2 border-t border-border flex-wrap">
            <label
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border text-xs font-medium cursor-pointer hover:bg-muted transition-colors ${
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
                accept="audio/mpeg,audio/mp4,audio/webm,video/mp4,video/webm,image/jpeg,image/png,image/webp,image/gif"
                onChange={handleMediaUpload}
                disabled={isUploadingMedia}
                className="hidden"
              />
            </label>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsReplyOpen(false)}
                className="px-3 py-1.5 rounded-lg text-xs font-medium text-muted-foreground hover:bg-muted transition-colors cursor-pointer"
              >
                {dict.common.cancel}
              </button>
              <button
                type="submit"
                disabled={isSavingReply || isUploadingMedia}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-primary-600 hover:bg-primary-500 text-white text-xs font-semibold transition-colors disabled:opacity-50 cursor-pointer"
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
                      className="w-3.5 h-3.5 rtl:rotate-180"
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
      <div className="flex items-center justify-between pt-2.5 border-t border-border flex-wrap gap-2 text-xs">
        {/* Primary User Actions (max 3 buttons) */}
        <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
          {/* 1. Reply Button */}
          <button
            type="button"
            onClick={() => {
              if (savedReply && !isReplyOpen) {
                setReplyText(savedReply);
                setIsPublicReply(savedIsPublic);
              }
              setIsReplyOpen(!isReplyOpen);
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
              isReplyOpen
                ? "bg-primary-600 text-white"
                : savedReply
                  ? "bg-primary-500/12 text-primary-400 hover:bg-primary-500/20"
                  : "bg-muted text-foreground hover:bg-muted/80"
            }`}
          >
            <svg
              className="w-3.5 h-3.5 rtl:rotate-180"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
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

          {/* 2. Share to Story Button */}
          <button
            type="button"
            onClick={() => setShowStoryModal(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
            title={
              dict.social?.storyCardBtn ||
              (locale === "ar" ? "بطاقة ستوري" : "Story card")
            }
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
            <span>
              {dict.social?.storyCardBtn ||
                (locale === "ar" ? "ستوري" : "Story")}
            </span>
          </button>

          {/* 3. Sender Clues Button */}
          <button
            type="button"
            onClick={() => setShowCluesModal(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
            title={
              dict.clues?.title ||
              (locale === "ar" ? "تلميحات عن المرسل" : "Sender clues")
            }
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
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-success bg-success/10 hover:bg-success/20 border border-success/20 transition-colors disabled:opacity-50 cursor-pointer"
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

        {/* Overflow Menu Button & Dropdown for Secondary Actions */}
        <div
          className={`relative ms-auto ${showMenu ? "z-40" : ""}`}
          ref={menuRef}
        >
          <button
            type="button"
            onClick={handleToggleMenu}
            aria-haspopup="true"
            aria-expanded={showMenu}
            aria-label={
              dict.inbox?.moreOptions ||
              (locale === "ar" ? "خيارات إضافية" : "More options")
            }
            title={locale === "ar" ? "خيارات إضافية" : "More options"}
            className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
          >
            <svg
              className="w-4 h-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="12" cy="12" r="1" />
              <circle cx="19" cy="12" r="1" />
              <circle cx="5" cy="12" r="1" />
            </svg>
          </button>

          {showMenu &&
            typeof document !== "undefined" &&
            createPortal(
              <div
                ref={dropdownRef}
                role="menu"
                style={menuStyle}
                className={`overflow-y-auto rounded-xl border border-border/70 bg-card p-1 shadow-oul space-y-0.5 anim-scale-in ${
                  openUpwards
                    ? "origin-bottom-right rtl:origin-bottom-left"
                    : "origin-top-right rtl:origin-top-left"
                }`}
              >
                {/* Toggle Public on Profile */}
                <button
                  type="button"
                  role="menuitem"
                  disabled={isTogglingPublic}
                  onClick={() => {
                    setShowMenu(false);
                    handleTogglePublic();
                  }}
                  className="w-full text-start flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs hover:bg-muted transition-colors cursor-pointer disabled:opacity-50"
                >
                  <svg
                    className="w-3.5 h-3.5 text-muted-foreground shrink-0"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <circle cx="12" cy="12" r="10" />
                    <line x1="2" y1="12" x2="22" y2="12" />
                    <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
                  </svg>
                  <span className="truncate">
                    {isPublic
                      ? dict.inbox?.makePrivate ||
                        (locale === "ar"
                          ? "إخفاء من الملف"
                          : "Hide from profile")
                      : dict.inbox?.makePublic ||
                        (locale === "ar" ? "عرض في الملف" : "Show on profile")}
                  </span>
                </button>

                {/* Toggle Pin on Profile (available when public) */}
                {isPublic && (
                  <button
                    type="button"
                    role="menuitem"
                    disabled={isTogglingPin}
                    onClick={() => {
                      setShowMenu(false);
                      handleTogglePin();
                    }}
                    className="w-full text-start flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs hover:bg-muted transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <svg
                      className="w-3.5 h-3.5 text-muted-foreground shrink-0"
                      viewBox="0 0 24 24"
                      fill="currentColor"
                    >
                      <path d="M16 12V4h1V2H7v2h1v8l-2 2v2h5.2v6h1.6v-6H18v-2l-2-2z" />
                    </svg>
                    <span className="truncate">
                      {isPinned
                        ? dict.inbox?.unpin ||
                          (locale === "ar"
                            ? "إلغاء التثبيت"
                            : "Unpin from profile")
                        : dict.inbox?.pin ||
                          (locale === "ar"
                            ? "تثبيت في البروفايل"
                            : "Pin to profile")}
                    </span>
                  </button>
                )}

                {/* Copy Text */}
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setShowMenu(false);
                    handleCopyText(parsedPrompt.body);
                  }}
                  className="w-full text-start flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs hover:bg-muted transition-colors cursor-pointer"
                >
                  <svg
                    className="w-3.5 h-3.5 text-muted-foreground shrink-0"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                  </svg>
                  <span className="truncate">
                    {dict.inbox?.copyMessage ||
                      (locale === "ar"
                        ? "نسخ نص الرسالة"
                        : "Copy message text")}
                  </span>
                </button>

                <div className="border-t border-border my-1" />

                {/* Report Button (when not flagged) */}
                {!isFlagged && (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setShowMenu(false);
                      setShowReportModal(true);
                    }}
                    className="w-full text-start flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs text-warning hover:bg-warning/10 transition-colors cursor-pointer"
                  >
                    <svg
                      className="w-3.5 h-3.5 shrink-0"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z" />
                      <line x1="4" y1="22" x2="4" y2="15" />
                    </svg>
                    <span className="truncate">{dict.inbox.report}</span>
                  </button>
                )}

                {/* Block Sender Button */}
                <button
                  type="button"
                  role="menuitem"
                  disabled={isBlocking}
                  onClick={() => {
                    setShowMenu(false);
                    handleBlockSender();
                  }}
                  className="w-full text-start flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs text-destructive hover:bg-destructive/10 transition-colors cursor-pointer disabled:opacity-50"
                >
                  <svg
                    className="w-3.5 h-3.5 shrink-0"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <circle cx="12" cy="12" r="10" />
                    <line x1="4.93" y1="4.93" x2="19.07" y2="19.07" />
                  </svg>
                  <span className="truncate">{dict.inbox.blockSender}</span>
                </button>

                <div className="border-t border-border my-1" />

                {/* Delete Message Button */}
                <button
                  type="button"
                  role="menuitem"
                  disabled={isDeleting}
                  onClick={() => {
                    setShowMenu(false);
                    setShowConfirmDelete(true);
                  }}
                  className="w-full text-start flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs text-destructive hover:bg-destructive/10 transition-colors cursor-pointer disabled:opacity-50"
                >
                  <svg
                    className="w-3.5 h-3.5 shrink-0"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <polyline points="3 6 5 6 21 6" />
                    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                  </svg>
                  <span className="truncate">{dict.common.delete}</span>
                </button>
              </div>,
              document.body,
            )}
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
      {showReportModal &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-background/70 p-4 backdrop-blur-md anim-fade"
            role="dialog"
            aria-modal="true"
            onClick={(e) => {
              if (e.target === e.currentTarget && !isReporting)
                setShowReportModal(false);
            }}
          >
            <div className="oul-panel anim-scale-in w-full max-w-md space-y-4 rounded-2xl p-5 text-card-foreground sm:p-6">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-warning/15 text-warning flex items-center justify-center shrink-0">
                    <svg
                      className="w-4 h-4"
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
                    <h3 className="text-base font-semibold tracking-tight text-foreground">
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
                  className="p-1 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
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

              <div className="space-y-1.5 pt-1">
                {[
                  { id: "spam", label: dict.inbox.reasonSpam },
                  { id: "harassment", label: dict.inbox.reasonHarassment },
                  {
                    id: "inappropriate",
                    label: dict.inbox.reasonInappropriate,
                  },
                  { id: "other", label: dict.inbox.reasonOther },
                ].map((reason) => (
                  <label
                    key={reason.id}
                    className={`flex items-center gap-3 p-2.5 rounded-xl border cursor-pointer transition-colors ${
                      reportReason === reason.id
                        ? "border-primary-500/30 bg-primary-500/12 text-foreground font-medium"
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

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowReportModal(false)}
                  disabled={isReporting}
                  className="px-3.5 py-1.5 rounded-xl border border-border text-xs font-medium hover:bg-muted transition-colors disabled:opacity-50 cursor-pointer"
                >
                  {dict.common.cancel}
                </button>
                <button
                  type="button"
                  onClick={handleConfirmReport}
                  disabled={isReporting}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-destructive text-white hover:opacity-90 text-xs font-semibold disabled:opacity-50 transition-all duration-200 ease-apple active:scale-[0.97] cursor-pointer"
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
          </div>,
          document.body,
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
