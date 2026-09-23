"use client";

import { useState } from "react";
import {
  blockSender,
  deleteMessage,
  replyToMessage,
  toggleStarMessage,
  reportMessage,
  uploadReplyMedia,
} from "@/actions/messages";
import { dismissReportAction, approveFlaggedMessageAction } from "@/actions/moderation";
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

type MessageCardProps = {
  message: MessageData;
  trustScore?: number;
  dict: Dictionary;
  locale: string;
  username?: string;
  isPinnedInitial?: boolean;
};

export default function MessageCard({
  message,
  trustScore = 50,
  dict,
  locale,
  username,
  isPinnedInitial = false,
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

  // Reply state
  const [isReplyOpen, setIsReplyOpen] = useState(false);
  const [replyText, setReplyText] = useState(message.replyContent || "");
  const [isPublicReply, setIsPublicReply] = useState(message.isReplyPublic || false);
  const [savedReply, setSavedReply] = useState<string | null>(message.replyContent || null);
  const [savedIsPublic, setSavedIsPublic] = useState(message.isReplyPublic || false);
  const [isSavingReply, setIsSavingReply] = useState(false);
  const [mediaUrl, setMediaUrl] = useState<string | null>(message.replyMediaUrl || null);
  const [mediaType, setMediaType] = useState<string | null>(message.replyMediaType || null);
  const [isUploadingMedia, setIsUploadingMedia] = useState(false);

  // Report state
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportReason, setReportReason] = useState("inappropriate");
  const [isReporting, setIsReporting] = useState(false);

  // Dismiss report / restore
  const [isRestoring, setIsRestoring] = useState(false);

  // Star toggle
  async function handleToggleStar() {
    const nextStarred = !isStarred;
    setIsStarred(nextStarred);
    setStatus(nextStarred ? "starred" : "approved");

    const result = await toggleStarMessage(message.id);
    if (result?.success) {
      toast.success(
        nextStarred ? dict.inbox.starredSuccess : dict.inbox.unstarredSuccess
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
          ? (dict.inbox?.pinSuccess || "تم تثبيت الرسالة في أعلى ملفك الشخصي 📌")
          : (dict.inbox?.unpinSuccess || "تم إلغاء تثبيت الرسالة من ملفك الشخصي")
      );
    } else {
      setIsPinned(!nextPinned);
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
    } else {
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
      setSavedReply(replyText.trim());
      setSavedIsPublic(isPublicReply);
      setIsReplyOpen(false);
      toast.success(dict.inbox.replySent);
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

  const formattedDate = new Intl.DateTimeFormat(
    locale === "ar" ? "ar-EG" : "en-US",
    {
      dateStyle: "medium",
      timeStyle: "short",
    }
  ).format(new Date(message.createdAt));

  // Trust badge styling
  const trustBadge =
    trustScore >= 70
      ? { text: dict.inbox.highTrust, color: "text-emerald-700 bg-emerald-50 dark:bg-emerald-950/40 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800" }
      : trustScore <= 35
      ? { text: dict.inbox.lowTrust, color: "text-amber-700 bg-amber-50 dark:bg-amber-950/40 dark:text-amber-300 border-amber-200 dark:border-amber-800" }
      : { text: dict.inbox.normalTrust, color: "text-zinc-600 bg-zinc-100 dark:bg-zinc-800 dark:text-zinc-400 border-zinc-200 dark:border-zinc-700" };

  const isFlagged = status === "flagged";
  const parsedPrompt = (() => {
    const match = message.content.match(/^\[سؤال:\s*(.+?)\]\n\n([\s\S]*)$/);
    if (match) {
      return { prompt: match[1], body: match[2] };
    }
    return { prompt: null, body: message.content };
  })();

  return (
    <div
      className={`bg-card border rounded-2xl p-5 transition-all shadow-sm ${
        isFlagged
          ? "border-red-200 dark:border-red-900/40 bg-red-50/20 dark:bg-red-950/10"
          : isStarred
          ? "border-amber-200 dark:border-amber-800/60 bg-amber-50/20 dark:bg-amber-950/10"
          : "border-border hover:shadow"
      }`}
    >
      {/* Top Header: Trust score badge, date, star button */}
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2 flex-wrap">
          {/* Trust badge */}
          <span
            className={`inline-flex items-center text-[11px] font-medium px-2 py-0.5 rounded-full border ${trustBadge.color}`}
            title={`${dict.inbox.trustScore}: ${trustScore}%`}
          >
            {trustBadge.text}
          </span>

          {/* Pinned status badge */}
          {isPinned && (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 dark:bg-amber-950/50 px-2 py-0.5 text-xs font-semibold text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
              <span>📌</span>
              <span>{dict.inbox?.pinned || "مثبتة"}</span>
            </span>
          )}

          {/* Pending status indicator */}
          {status === "pending" && (
            <span className="inline-flex items-center rounded-full bg-yellow-100 dark:bg-yellow-900/30 px-2 py-0.5 text-xs text-yellow-700 dark:text-yellow-400">
              ⏳
            </span>
          )}

          {/* Flagged/reported badge */}
          {isFlagged && (
            <span className="inline-flex items-center rounded-full bg-red-100 dark:bg-red-900/40 px-2 py-0.5 text-xs font-semibold text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800">
              ⚠️ {dict.inbox.tabReported}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <span className="text-xs text-muted-foreground">{formattedDate}</span>
          {/* Star toggle button */}
          <button
            type="button"
            onClick={handleToggleStar}
            className={`p-1.5 rounded-lg hover:bg-muted transition-colors ${
              isStarred
                ? "text-amber-500 hover:text-amber-600"
                : "text-muted-foreground hover:text-foreground"
            }`}
            title={isStarred ? dict.inbox.unstar : dict.inbox.star}
            aria-label={isStarred ? dict.inbox.unstar : dict.inbox.star}
          >
            <svg
              aria-hidden="true"
              className="w-4 h-4 fill-current"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={isStarred ? "0" : "1.5"}
            >
              <path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z" />
            </svg>
          </button>
        </div>
      </div>

      {/* Question prompt badge if answering a custom question */}
      {parsedPrompt.prompt && (
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-primary-100/80 dark:bg-primary-950/60 border border-primary-200 dark:border-primary-800 text-primary-700 dark:text-primary-300 text-xs font-semibold mb-2.5">
          <span>🎯</span>
          <span>{parsedPrompt.prompt}</span>
        </div>
      )}

      {/* Message content */}
      <p className="text-foreground whitespace-pre-wrap leading-relaxed text-sm sm:text-base mb-4 font-normal">
        {parsedPrompt.body}
      </p>

      {/* Display existing reply if present */}
      {savedReply && (
        <div className="mt-3 mb-4 rounded-xl bg-primary-50/60 dark:bg-primary-950/30 border border-primary-100 dark:border-primary-900/50 p-3.5 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-primary-700 dark:text-primary-300 flex items-center gap-1.5">
              <span>💬</span>
              <span>{dict.inbox.yourReply}</span>
            </span>
            <div className="flex items-center gap-1.5">
              {savedIsPublic && (
                <button
                  type="button"
                  onClick={handleTogglePin}
                  disabled={isTogglingPin}
                  className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full transition-colors ${
                    isPinned
                      ? "text-amber-700 bg-amber-100 dark:bg-amber-950/60 dark:text-amber-300"
                      : "text-muted-foreground hover:text-foreground bg-muted"
                  }`}
                  title={
                    isPinned
                      ? dict.inbox?.unpin || "إلغاء التثبيت"
                      : dict.inbox?.pin || "تثبيت في البروفايل"
                  }
                >
                  <span>📌</span>
                  <span>
                    {isPinned
                      ? dict.inbox?.unpin || "إلغاء التثبيت"
                      : dict.inbox?.pin || "تثبيت"}
                  </span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowStoryModal(true)}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-purple-600 dark:text-purple-400 hover:text-purple-700 bg-purple-100/70 dark:bg-purple-950/50 px-2 py-0.5 rounded-full transition-colors"
                title="مشاركة كبطاقة ستوري"
              >
                <span>📸</span>
                <span>{dict.social?.storyCardBtn || "ستوري"}</span>
              </button>
              <span
                className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${
                  savedIsPublic
                    ? "bg-primary-100 text-primary-700 dark:bg-primary-900/50 dark:text-primary-300"
                    : "bg-zinc-200 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
                }`}
              >
                {savedIsPublic
                  ? dict.inbox.publicReplyBadge
                  : dict.inbox.privateReplyBadge}
              </span>
            </div>
          </div>
          <p className="text-sm text-foreground whitespace-pre-wrap leading-relaxed">
            {savedReply}
          </p>

          {/* Media preview */}
          {mediaUrl && (
            <div className="pt-1">
              {mediaType?.startsWith("video/") ? (
                <video
                  controls
                  src={mediaUrl}
                  className="max-h-60 rounded-lg w-full border border-border"
                >
                  <track kind="captions" />
                </video>
              ) : (
                <audio controls src={mediaUrl} className="w-full h-9" />
              )}
            </div>
          )}
        </div>
      )}

      {/* Expandable reply form */}
      {isReplyOpen && (
        <form
          onSubmit={handleSaveReply}
          className="mt-3 mb-4 p-4 rounded-xl border border-primary-200 dark:border-primary-800 bg-background space-y-3"
        >
          <textarea
            value={replyText}
            onChange={(e) => setReplyText(e.target.value)}
            rows={3}
            required={!mediaUrl}
            placeholder={dict.inbox.replyPlaceholder}
            className="w-full rounded-lg border border-input bg-card px-3 py-2 text-sm placeholder:text-muted-foreground focus:ring-2 focus:ring-primary-500 focus:outline-none resize-none leading-relaxed"
          />

          {/* Controls: Public checkbox, media attach, send button */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
            <label className="flex items-center gap-2 cursor-pointer text-xs font-medium text-muted-foreground select-none">
              <input
                type="checkbox"
                checked={isPublicReply}
                onChange={(e) => setIsPublicReply(e.target.checked)}
                className="rounded border-input text-primary-600 focus:ring-primary-500 h-4 w-4"
              />
              <span>{dict.inbox.replyPublic}</span>
            </label>

            <div className="flex items-center gap-2">
              {/* Media attach input */}
              <label
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border text-xs font-medium cursor-pointer hover:bg-muted transition-colors ${
                  isUploadingMedia ? "opacity-50 pointer-events-none" : ""
                }`}
              >
                <span>📎</span>
                <span>
                  {isUploadingMedia
                    ? dict.common.loading
                    : mediaUrl
                    ? "✓ " + dict.inbox.uploadMedia
                    : dict.inbox.uploadMedia}
                </span>
                <input
                  type="file"
                  accept="audio/*,video/*"
                  onChange={handleMediaUpload}
                  className="hidden"
                />
              </label>

              <button
                type="button"
                onClick={() => setIsReplyOpen(false)}
                className="px-3 py-1.5 rounded-lg text-xs font-medium text-muted-foreground hover:bg-muted"
              >
                {dict.common.cancel}
              </button>

              <button
                type="submit"
                disabled={isSavingReply}
                className="px-4 py-1.5 rounded-lg bg-primary-600 text-white hover:bg-primary-700 text-xs font-semibold disabled:opacity-50 transition-colors shadow-sm"
              >
                {isSavingReply ? dict.common.loading : dict.inbox.sendReply}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Footer action buttons */}
      <div className="flex items-center justify-between pt-3 border-t border-border/80 flex-wrap gap-2 text-xs">
        <div className="flex items-center gap-2">
          {/* Reply button */}
          <button
            type="button"
            onClick={() => setIsReplyOpen(!isReplyOpen)}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-primary-600 dark:text-primary-400 hover:bg-primary-50 dark:hover:bg-primary-950/40 font-medium transition-colors"
          >
            <span>↩️</span>
            <span>{savedReply ? dict.inbox.reply : dict.inbox.reply}</span>
          </button>

          {/* Share to Story button */}
          <button
            type="button"
            onClick={() => setShowStoryModal(true)}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-purple-600 dark:text-purple-400 hover:bg-purple-50 dark:hover:bg-purple-950/40 font-medium transition-colors"
            title="مشاركة كبطاقة ستوري"
          >
            <span>📸</span>
            <span>{dict.social?.storyCardBtn || "ستوري"}</span>
          </button>

          {/* Sender Clues button */}
          <button
            type="button"
            onClick={() => setShowCluesModal(true)}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 font-medium transition-colors"
            title={dict.clues?.title || "تلميحات عن المرسل"}
          >
            <span>🕵️‍♂️</span>
            <span>{dict.clues?.cluesBtn || "تلميحات"}</span>
          </button>

          {/* If flagged, show restore button */}
          {isFlagged && (
            <button
              type="button"
              onClick={handleRestoreMessage}
              disabled={isRestoring}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 font-medium transition-colors disabled:opacity-50"
            >
              <span>🛡️</span>
              <span>{isRestoring ? dict.common.loading : dict.inbox.restoreMessage}</span>
            </button>
          )}

          {/* Report button */}
          {!isFlagged && (
            <button
              type="button"
              onClick={() => setShowReportModal(true)}
              className="text-muted-foreground hover:text-amber-600 dark:hover:text-amber-400 px-2 py-1 rounded-lg transition-colors"
            >
              {dict.inbox.report}
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          {/* Block sender */}
          <button
            type="button"
            onClick={handleBlockSender}
            disabled={isBlocking}
            className="text-muted-foreground hover:text-red-500 px-2 py-1 rounded-lg transition-colors disabled:opacity-50"
          >
            {isBlocking ? dict.common.loading : dict.inbox.blockSender}
          </button>

          {/* Delete message */}
          <button
            type="button"
            onClick={() => setShowConfirmDelete(true)}
            disabled={isDeleting}
            className="text-muted-foreground hover:text-red-500 px-2 py-1 rounded-lg transition-colors disabled:opacity-50"
            aria-label={dict.common.delete}
          >
            {isDeleting ? dict.common.loading : dict.common.delete}
          </button>
        </div>
      </div>

      {/* Delete confirmation modal */}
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

      {/* Report Modal */}
      {showReportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-card border border-border rounded-2xl p-6 max-w-md w-full shadow-xl space-y-4">
            <h3 className="text-lg font-bold text-foreground flex items-center gap-2">
              <span>⚠️</span>
              <span>{dict.inbox.reportTitle}</span>
            </h3>
            <p className="text-sm text-muted-foreground leading-relaxed">
              {dict.inbox.reportDesc}
            </p>

            <div className="space-y-2">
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
                      ? "border-primary-500 bg-primary-50/50 dark:bg-primary-950/30 text-foreground font-medium"
                      : "border-border hover:bg-muted text-muted-foreground"
                  }`}
                >
                  <input
                    type="radio"
                    name="reportReason"
                    value={reason.id}
                    checked={reportReason === reason.id}
                    onChange={() => setReportReason(reason.id)}
                    className="text-primary-600 focus:ring-primary-500"
                  />
                  <span className="text-xs sm:text-sm">{reason.label}</span>
                </label>
              ))}
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowReportModal(false)}
                className="px-4 py-2 rounded-xl border border-border text-xs font-medium hover:bg-muted"
              >
                {dict.common.cancel}
              </button>
              <button
                type="button"
                onClick={handleConfirmReport}
                disabled={isReporting}
                className="px-4 py-2 rounded-xl bg-red-600 text-white hover:bg-red-700 text-xs font-semibold disabled:opacity-50 shadow-sm"
              >
                {isReporting ? dict.common.loading : dict.inbox.report}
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
    </div>
  );
}
