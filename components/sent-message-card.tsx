"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { deleteSentForMe, deleteSentForEveryone } from "@/actions/messages";
import type { SentMessageData } from "@/actions/messages";
import type { Dictionary } from "@/i18n/get-dictionary";
import ConfirmDialog from "@/components/ui/confirm-dialog";
import { toast } from "@/components/ui/toast";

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

type SentMessageCardProps = {
  message: SentMessageData;
  dict: Dictionary;
  locale: string;
  searchQuery?: string;
  onDeleted?: (id: string) => void;
};

export default function SentMessageCard({
  message,
  dict,
  locale,
  searchQuery,
  onDeleted,
}: SentMessageCardProps) {
  const [isDeleted, setIsDeleted] = useState(false);
  const [showDeleteMenu, setShowDeleteMenu] = useState(false);
  const [showConfirmForEveryone, setShowConfirmForEveryone] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isCopied, setIsCopied] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // Close delete dropdown on click outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setShowDeleteMenu(false);
      }
    }
    if (showDeleteMenu) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [showDeleteMenu]);

  // Close dropdown on Escape key
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setShowDeleteMenu(false);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const parsedPrompt = (() => {
    const match = message.content.match(/^\[سؤال:\s*(.+?)\]\n\n([\s\S]*)$/);
    if (match) {
      return { prompt: match[1], body: match[2] };
    }
    return { prompt: null, body: message.content };
  })();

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

  const isPending = message.status === "pending";
  const isFlagged = message.status === "flagged";

  const statusBadge = isPending
    ? {
        label: dict.inbox.sent?.statusPending || (locale === "ar" ? "قيد المراجعة" : "Pending review"),
        badgeClass: "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/25",
        icon: (
          <svg className="w-3 h-3 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <circle cx="12" cy="12" r="10" />
            <polyline points="12 6 12 12 16 14" />
          </svg>
        ),
      }
    : isFlagged
      ? {
          label: dict.inbox.sent?.statusFlagged || (locale === "ar" ? "تم الإبلاغ عنها" : "Reported"),
          badgeClass: "bg-red-500/10 text-red-700 dark:text-red-300 border-red-500/30",
          icon: (
            <svg className="w-3 h-3 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
              <line x1="12" y1="9" x2="12" y2="13" />
              <line x1="12" y1="17" x2="12.01" y2="17" />
            </svg>
          ),
        }
      : {
          label: dict.inbox.sent?.statusApproved || (locale === "ar" ? "تم التسليم" : "Delivered"),
          badgeClass: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20",
          icon: (
            <svg className="w-3 h-3 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M20 6 9 17l-5-5" />
            </svg>
          ),
        };

  async function handleCopyText() {
    try {
      await navigator.clipboard.writeText(parsedPrompt.body);
      setIsCopied(true);
      toast.success(
        dict.inbox?.messageCopied || (locale === "ar" ? "تم نسخ نص الرسالة!" : "Message copied!"),
      );
      setTimeout(() => setIsCopied(false), 2000);
    } catch {
      toast.error(dict.common.error);
    }
  }

  async function handleDeleteForMe() {
    setIsDeleting(true);
    const result = await deleteSentForMe(message.id);
    setIsDeleting(false);
    setShowDeleteMenu(false);

    if (result?.success) {
      setIsDeleted(true);
      onDeleted?.(message.id);
      toast.success(
        dict.inbox.sent?.deletedForMe ||
          (locale === "ar" ? "تم حذف الرسالة من قائمتك" : "Message removed from your outbox"),
      );
    } else {
      toast.error(dict.common.error);
    }
  }

  async function handleDeleteForEveryone() {
    setIsDeleting(true);
    const result = await deleteSentForEveryone(message.id);
    setIsDeleting(false);
    setShowConfirmForEveryone(false);
    setShowDeleteMenu(false);

    if (result?.success) {
      setIsDeleted(true);
      onDeleted?.(message.id);
      toast.success(
        dict.inbox.sent?.deletedForEveryone ||
          (locale === "ar" ? "تم حذف الرسالة للجميع بنجاح" : "Message deleted for everyone"),
      );
    } else {
      toast.error(dict.common.error);
    }
  }

  if (isDeleted) return null;

  return (
    <article className="group relative rounded-2xl border border-border/90 bg-card hover:border-border transition-all duration-200 p-4 sm:p-5 shadow-xs hover:shadow-md">
      {/* Top Header: Recipient info, Status badge, Date, Actions */}
      <div className="flex items-center justify-between gap-3 mb-3.5 flex-wrap">
        <div className="flex items-center gap-2.5 flex-wrap min-w-0">
          {/* Recipient Link */}
          {message.recipientUsername ? (
            <Link
              href={`/${message.recipientUsername}`}
              className="flex items-center gap-2 group/recipient hover:opacity-90 transition-opacity"
            >
              <div className="w-8 h-8 rounded-full bg-linear-to-tr from-blue-500/15 via-blue-500/10 to-indigo-500/15 border border-blue-500/25 flex items-center justify-center text-blue-600 dark:text-blue-400 shadow-xs shrink-0">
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

              <div className="flex items-center gap-1.5">
                <span className="text-xs text-muted-foreground font-medium">
                  {locale === "ar" ? "إلى:" : "To:"}
                </span>
                <span className="text-xs font-bold text-foreground group-hover/recipient:text-primary-600 dark:group-hover/recipient:text-primary-400 transition-colors">
                  @{message.recipientUsername}
                </span>
              </div>
            </Link>
          ) : (
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-muted border border-border flex items-center justify-center text-muted-foreground shrink-0">
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                  <circle cx="12" cy="7" r="4" />
                </svg>
              </div>
              <span className="text-xs font-semibold text-muted-foreground">
                {locale === "ar" ? "مستخدم محذوف" : "Deleted User"}
              </span>
            </div>
          )}

          {/* Status badge */}
          <span
            className={`inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full border transition-colors ${statusBadge.badgeClass}`}
          >
            {statusBadge.icon}
            <span>{statusBadge.label}</span>
          </span>

          {/* Public Reply indicator badge */}
          {message.replyContent && message.isReplyPublic && (
            <span className="inline-flex items-center gap-1 rounded-full bg-purple-500/15 px-2 py-0.5 text-[11px] font-semibold text-purple-700 dark:text-purple-300 border border-purple-500/30">
              <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
              </svg>
              <span>{dict.inbox.replied || (locale === "ar" ? "تم الرد" : "Replied")}</span>
            </span>
          )}
        </div>

        {/* Date and Action buttons */}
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
            onClick={handleCopyText}
            className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/80 transition-all duration-150 active:scale-95"
            title={dict.inbox?.copyMessage || (locale === "ar" ? "نسخ نص الرسالة" : "Copy message text")}
            aria-label={dict.inbox?.copyMessage || (locale === "ar" ? "نسخ نص الرسالة" : "Copy message text")}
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

          {/* Delete Menu Dropdown */}
          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setShowDeleteMenu((prev) => !prev)}
              disabled={isDeleting}
              className="p-1.5 rounded-lg text-muted-foreground hover:text-red-600 hover:bg-red-500/10 transition-all duration-150 active:scale-95 disabled:opacity-50"
              title={dict.inbox.sent?.deleteOptions || (locale === "ar" ? "خيارات الحذف" : "Delete options")}
              aria-label={dict.inbox.sent?.deleteOptions || (locale === "ar" ? "خيارات الحذف" : "Delete options")}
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
                <path d="M3 6h18" />
                <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
                <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
                <line x1="10" y1="11" x2="10" y2="17" />
                <line x1="14" y1="11" x2="14" y2="17" />
              </svg>
            </button>

            {/* Dropdown Menu */}
            {showDeleteMenu && (
              <div className="absolute end-0 top-full mt-1.5 z-30 w-60 rounded-xl border border-border bg-card shadow-xl p-1.5 space-y-1 animate-in fade-in zoom-in-95 duration-150">
                <button
                  type="button"
                  onClick={handleDeleteForMe}
                  disabled={isDeleting}
                  className="w-full text-start flex flex-col gap-0.5 px-3 py-2 rounded-lg text-xs hover:bg-muted transition-colors cursor-pointer"
                >
                  <span className="font-semibold text-foreground flex items-center gap-1.5">
                    <span>🙈</span>
                    <span>{dict.inbox.sent?.deleteForMe || (locale === "ar" ? "حذف لدي فقط" : "Delete for me only")}</span>
                  </span>
                  <span className="text-[11px] text-muted-foreground ps-5 leading-tight">
                    {dict.inbox.sent?.deleteForMeDesc ||
                      (locale === "ar"
                        ? "ستختفي من قائمتك فقط، والمستلم سيبقى يراها"
                        : "Hides from your outbox. The recipient can still see it.")}
                  </span>
                </button>

                <div className="border-t border-border/70 my-1" />

                <button
                  type="button"
                  onClick={() => {
                    setShowDeleteMenu(false);
                    setShowConfirmForEveryone(true);
                  }}
                  disabled={isDeleting}
                  className="w-full text-start flex flex-col gap-0.5 px-3 py-2 rounded-lg text-xs hover:bg-red-500/10 text-red-600 dark:text-red-400 transition-colors cursor-pointer"
                >
                  <span className="font-semibold flex items-center gap-1.5">
                    <span>🗑️</span>
                    <span>{dict.inbox.sent?.deleteForEveryone || (locale === "ar" ? "حذف للجميع" : "Delete for everyone")}</span>
                  </span>
                  <span className="text-[11px] opacity-80 ps-5 leading-tight">
                    {locale === "ar"
                      ? "حذف نهائي من صندوقك وصندوق المستلم"
                      : "Permanent delete for you and the recipient"}
                  </span>
                </button>
              </div>
            )}
          </div>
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

      {/* Public Reply Preview (if recipient answered publicly) */}
      {message.replyContent && message.isReplyPublic && (
        <div className="mt-3.5 rounded-xl border border-primary-500/25 bg-linear-to-br from-primary-500/4 to-purple-500/2 dark:from-primary-950/40 dark:to-purple-950/20 p-3.5 sm:p-4 space-y-2 shadow-xs">
          <div className="flex items-center gap-2 text-xs">
            <span className="w-5 h-5 rounded-md bg-primary-500/15 text-primary-600 dark:text-primary-400 flex items-center justify-center shrink-0">
              <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
              </svg>
            </span>
            <span className="font-semibold text-primary-700 dark:text-primary-300">
              {dict.inbox.sent?.theyReplied || (locale === "ar" ? "ردوا عليك:" : "They replied:")}
            </span>
          </div>
          <p className="text-sm text-foreground whitespace-pre-wrap wrap-break-word leading-relaxed font-normal">
            <HighlightedText text={message.replyContent} query={searchQuery} />
          </p>
        </div>
      )}

      {/* Confirmation Dialog for "Delete for Everyone" */}
      <ConfirmDialog
        isOpen={showConfirmForEveryone}
        title={
          dict.inbox.sent?.deleteForEveryoneTitle ||
          (locale === "ar" ? "حذف الرسالة للجميع؟" : "Delete for everyone?")
        }
        description={
          dict.inbox.sent?.deleteForEveryoneConfirm ||
          (locale === "ar"
            ? "سيتم حذف هذه الرسالة نهائياً من قائمتك ومن صندوق المستلم ولا يمكن التراجع عن هذا الإجراء."
            : "This will permanently delete the message from your outbox and the recipient's inbox. This cannot be undone.")
        }
        confirmLabel={
          dict.inbox.sent?.deleteForEveryone ||
          (locale === "ar" ? "حذف للجميع" : "Delete for everyone")
        }
        cancelLabel={dict.common.cancel || (locale === "ar" ? "إلغاء" : "Cancel")}
        isDestructive={true}
        isLoading={isDeleting}
        onConfirm={handleDeleteForEveryone}
        onCancel={() => setShowConfirmForEveryone(false)}
      />
    </article>
  );
}
