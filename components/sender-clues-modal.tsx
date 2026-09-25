"use client";

import { useEffect, useState, useTransition } from "react";
import type { Dictionary } from "@/i18n/get-dictionary";
import { fetchMessageCluesAction } from "@/actions/messages";
import type { SenderClues } from "@/lib/clues";

export type SenderCluesModalProps = {
  isOpen: boolean;
  onClose: () => void;
  messageId: string;
  dict: Dictionary;
};

export default function SenderCluesModal({
  isOpen,
  onClose,
  messageId,
  dict,
}: SenderCluesModalProps) {
  const [clues, setClues] = useState<SenderClues | null>(null);
  const [isLoading, startLoading] = useTransition();
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      queueMicrotask(() => setRevealed(false));
      return;
    }

    startLoading(async () => {
      const res = await fetchMessageCluesAction(messageId);
      if (res.success && res.clues) {
        setClues(res.clues);
      }
    });
  }, [isOpen, messageId]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-sm bg-card border border-border rounded-lg p-6 shadow-lg space-y-5 text-center">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 inset-e-4 text-muted-foreground hover:text-foreground p-1 rounded-md hover:bg-muted transition-colors text-sm"
        >
          ✕
        </button>

        {/* Icon & Title */}
        <div className="space-y-1">
          <div className="mx-auto w-12 h-12 rounded-lg bg-primary-500/10 text-primary-600 dark:text-primary-400 flex items-center justify-center">
            <svg
              className="w-6 h-6"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM10 7v3m0 0v3m0-3h3m-3 0H7"
              />
            </svg>
          </div>
          <h3 className="text-lg font-bold text-foreground">
            {dict.clues?.title || "تلميحات عن المرسل"}
          </h3>
          <p className="text-xs text-muted-foreground max-w-xs mx-auto">
            {dict.clues?.subtitle ||
              "معلومات تقنية تقريبية مشفرة لمساعدتك في تخمين صاحب الرسالة دون كشف هويته."}
          </p>
        </div>

        {/* Content Area */}
        {isLoading ? (
          <div className="py-8 text-sm text-muted-foreground flex flex-col items-center gap-2">
            <svg
              className="w-6 h-6 animate-spin text-primary-600"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M4 12a8 8 0 018-8v8H4z"
              />
            </svg>
            <span>{dict.common.loading}...</span>
          </div>
        ) : !revealed ? (
          <div className="py-6 space-y-4">
            <div className="p-4 rounded-lg bg-muted/40 border border-border text-center space-y-1.5">
              <p className="text-sm font-semibold text-foreground">
                جاهز لكشف التلميحات؟
              </p>
              <p className="text-xs text-muted-foreground">
                اضغط على الزر أدناه لإظهار التلميحات المتاحة عن هذا المرسل.
              </p>
            </div>
            <button
              onClick={() => setRevealed(true)}
              className="w-full py-2.5 rounded-md bg-primary-600 hover:bg-primary-700 text-white font-medium text-sm transition-colors"
            >
              {(dict.clues?.revealBtn || "كشف التلميحات الآن").replace(/[🔓🔮]/g, "").trim()}
            </button>
          </div>
        ) : clues ? (
          <div className="space-y-2 text-start animate-in fade-in duration-200">
            {/* Clue 1: Device */}
            <div className="flex items-center justify-between p-2.5 rounded-md bg-muted/40 border border-border text-xs">
              <span className="text-muted-foreground flex items-center gap-2 font-medium">
                <svg
                  className="w-3.5 h-3.5"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                  aria-hidden="true"
                >
                  <rect x="5" y="2" width="14" height="20" rx="2" ry="2" />
                  <line x1="12" y1="18" x2="12.01" y2="18" />
                </svg>
                <span>{dict.clues?.device || "نوع الجهاز"}</span>
              </span>
              <span className="font-bold text-foreground">{clues.device}</span>
            </div>

            {/* Clue 2: Browser */}
            <div className="flex items-center justify-between p-2.5 rounded-md bg-muted/40 border border-border text-xs">
              <span className="text-muted-foreground flex items-center gap-2 font-medium">
                <svg
                  className="w-3.5 h-3.5"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                  aria-hidden="true"
                >
                  <circle cx="12" cy="12" r="10" />
                  <line x1="2" y1="12" x2="22" y2="12" />
                  <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
                </svg>
                <span>{dict.clues?.browser || "المتصفح"}</span>
              </span>
              <span className="font-semibold text-foreground">
                {clues.browser}
              </span>
            </div>

            {/* Clue 3: Time */}
            <div className="flex items-center justify-between p-2.5 rounded-md bg-muted/40 border border-border text-xs">
              <span className="text-muted-foreground flex items-center gap-2 font-medium">
                <svg
                  className="w-3.5 h-3.5"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                  aria-hidden="true"
                >
                  <circle cx="12" cy="12" r="10" />
                  <polyline points="12 6 12 12 16 14" />
                </svg>
                <span>{dict.clues?.timeOfDay || "وقت الإرسال"}</span>
              </span>
              <span className="font-semibold text-foreground">
                {clues.timeOfDay}
              </span>
            </div>

            {/* Clue 4: Region */}
            <div className="flex items-center justify-between p-2.5 rounded-md bg-muted/40 border border-border text-xs">
              <span className="text-muted-foreground flex items-center gap-2 font-medium">
                <svg
                  className="w-3.5 h-3.5"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                  aria-hidden="true"
                >
                  <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                  <circle cx="12" cy="10" r="3" />
                </svg>
                <span>{dict.clues?.region || "المنطقة التقريبية"}</span>
              </span>
              <span className="font-semibold text-foreground">
                {clues.country}
              </span>
            </div>

            {/* Clue 5: Frequency */}
            <div className="flex items-center justify-between p-2.5 rounded-md bg-muted/40 border border-border text-xs">
              <span className="text-muted-foreground flex items-center gap-2 font-medium">
                <svg
                  className="w-3.5 h-3.5"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                  aria-hidden="true"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
                <span>{dict.clues?.senderNature || "طبيعة المرسل"}</span>
              </span>
              <span
                className={`font-bold ${
                  clues.isRecurring
                    ? "text-primary-600 dark:text-primary-400"
                    : "text-emerald-600 dark:text-emerald-400"
                }`}
              >
                {clues.isRecurring
                  ? (
                      dict.clues?.recurring || "أرسل لك {count} رسائل سابقاً!"
                    ).replace("{count}", String(clues.messageCount))
                  : (dict.clues?.newSender || "مرسل جديد لأول مرة").replace("🎉", "").trim()}
              </span>
            </div>

            <p className="text-[11px] text-center text-muted-foreground pt-2 flex items-center justify-center gap-1">
              <svg
                className="w-3 h-3 text-muted-foreground"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
                aria-hidden="true"
              >
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                <path d="M7 11V7a5 5 0 0 1 10 0v4" />
              </svg>
              <span>
                {(dict.clues?.anonymousNote ||
                  "تبقى الهوية الشخصية للمرسل مجهولة وسرية تماماً.").replace("🔒", "").trim()}
              </span>
            </p>
          </div>
        ) : (
          <div className="py-6 text-sm text-muted-foreground">
            {dict.clues?.noClues ||
              "لا توجد تلميحات إضافية مسجلة لهذه الرسالة."}
          </div>
        )}
      </div>
    </div>
  );
}
