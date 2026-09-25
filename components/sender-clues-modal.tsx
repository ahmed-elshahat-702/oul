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
      <div className="relative w-full max-w-sm bg-card border border-border rounded-3xl p-6 shadow-2xl space-y-5 text-center">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 inset-e-4 text-muted-foreground hover:text-foreground p-1 rounded-lg hover:bg-muted transition-colors text-sm"
        >
          ✕
        </button>

        {/* Icon & Title */}
        <div className="space-y-1">
          <div className="mx-auto w-14 h-14 rounded-2xl bg-primary-100 dark:bg-primary-950/50 text-primary-600 dark:text-primary-400 flex items-center justify-center text-3xl shadow-inner">
            🕵️‍♂️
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
            <span className="animate-spin text-2xl">🔍</span>
            <span>{dict.common.loading}...</span>
          </div>
        ) : !revealed ? (
          <div className="py-6 space-y-4">
            <div className="p-4 rounded-2xl bg-muted/60 border border-dashed border-border text-center space-y-2">
              <p className="text-sm font-semibold text-foreground">
                جاهز لكشف التلميحات؟ 🔮
              </p>
              <p className="text-xs text-muted-foreground">
                اضغط على الزر أدناه لإظهار التلميحات المتاحة عن هذا المرسل.
              </p>
            </div>
            <button
              onClick={() => setRevealed(true)}
              className="w-full py-2.5 rounded-xl bg-primary-600 hover:bg-primary-700 text-white font-semibold text-sm shadow-md transition-all active:scale-95"
            >
              {dict.clues?.revealBtn || "كشف التلميحات الآن 🔓"}
            </button>
          </div>
        ) : clues ? (
          <div className="space-y-3 text-start animate-in fade-in zoom-in-95 duration-200">
            {/* Clue 1: Device */}
            <div className="flex items-center justify-between p-3 rounded-xl bg-muted/70 border border-border text-xs">
              <span className="text-muted-foreground flex items-center gap-1.5 font-medium">
                <span>📱</span>
                <span>{dict.clues?.device || "نوع الجهاز"}</span>
              </span>
              <span className="font-bold text-foreground">{clues.device}</span>
            </div>

            {/* Clue 2: Browser */}
            <div className="flex items-center justify-between p-3 rounded-xl bg-muted/70 border border-border text-xs">
              <span className="text-muted-foreground flex items-center gap-1.5 font-medium">
                <span>🌐</span>
                <span>{dict.clues?.browser || "المتصفح"}</span>
              </span>
              <span className="font-semibold text-foreground">
                {clues.browser}
              </span>
            </div>

            {/* Clue 3: Time */}
            <div className="flex items-center justify-between p-3 rounded-xl bg-muted/70 border border-border text-xs">
              <span className="text-muted-foreground flex items-center gap-1.5 font-medium">
                <span>⏰</span>
                <span>{dict.clues?.timeOfDay || "وقت الإرسال"}</span>
              </span>
              <span className="font-semibold text-foreground">
                {clues.timeOfDay}
              </span>
            </div>

            {/* Clue 4: Region */}
            <div className="flex items-center justify-between p-3 rounded-xl bg-muted/70 border border-border text-xs">
              <span className="text-muted-foreground flex items-center gap-1.5 font-medium">
                <span>📍</span>
                <span>{dict.clues?.region || "المنطقة التقريبية"}</span>
              </span>
              <span className="font-semibold text-foreground">
                {clues.country}
              </span>
            </div>

            {/* Clue 5: Frequency */}
            <div className="flex items-center justify-between p-3 rounded-xl bg-muted/70 border border-border text-xs">
              <span className="text-muted-foreground flex items-center gap-1.5 font-medium">
                <span>🔁</span>
                <span>{dict.clues?.senderNature || "طبيعة المرسل"}</span>
              </span>
              <span
                className={`font-bold ${
                  clues.isRecurring
                    ? "text-purple-600 dark:text-purple-400"
                    : "text-emerald-600 dark:text-emerald-400"
                }`}
              >
                {clues.isRecurring
                  ? (
                      dict.clues?.recurring || "أرسل لك {count} رسائل سابقاً!"
                    ).replace("{count}", String(clues.messageCount))
                  : dict.clues?.newSender || "مرسل جديد لأول مرة 🎉"}
              </span>
            </div>

            <p className="text-[11px] text-center text-muted-foreground/80 pt-2">
              {dict.clues?.anonymousNote ||
                "🔒 تبقى الهوية الشخصية للمرسل مجهولة وسرية تماماً."}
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
