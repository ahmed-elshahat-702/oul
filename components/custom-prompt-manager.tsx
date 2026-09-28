"use client";

import { useState, useTransition } from "react";
import type { Dictionary } from "@/i18n/get-dictionary";
import { updateActivePrompt } from "@/actions/settings";
import { toast } from "@/components/ui/toast";

const PRESET_PROMPTS = [
  "خمّن صفتي المفضلة؟ 🔍",
  "اعترافات ليلية صريحة 🌙",
  "ما هو أول انطباع أخذته عني؟ ✨",
  "لو هتوصفني بكلمة واحدة، هتكون إيه؟ 💭",
  "سؤال نفسك تسأله لي ومحرج تسأله في العلن؟ 🙈",
  "نصيحة من القلب تتمنى أعمل بيها؟ 💡",
];

export default function CustomPromptManager({
  initialPrompt,
  username,
  dict,
}: {
  initialPrompt?: string | null;
  username: string;
  dict: Dictionary;
}) {
  const [activePrompt, setActivePrompt] = useState(initialPrompt || "");
  const [customText, setCustomText] = useState("");
  const [isUpdating, startUpdating] = useTransition();

  function handleSavePrompt(promptToSave: string | null) {
    const trimmed = promptToSave?.trim() || null;
    startUpdating(async () => {
      const res = await updateActivePrompt(trimmed);
      if (res?.success) {
        setActivePrompt(trimmed || "");
        setCustomText("");
        toast.success(
          trimmed
            ? "تم تفعيل السؤال المخصص بنجاح"
            : "تم إلغاء السؤال المخصص",
        );
      } else {
        toast.error(dict.common.error);
      }
    });
  }

  function copyPromptLink(prompt: string) {
    const url = `${window.location.origin}/${username}?prompt=${encodeURIComponent(
      prompt,
    )}`;
    navigator.clipboard.writeText(url);
    toast.success("تم نسخ رابط السؤال المخصص");
  }

  return (
    <div className="space-y-4 rounded-lg bg-card border border-border p-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <svg
              className="w-4 h-4 text-primary-600 dark:text-primary-400 shrink-0"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="10" />
              <circle cx="12" cy="12" r="6" />
              <circle cx="12" cy="12" r="2" />
            </svg>
            <h3 className="text-base font-bold text-foreground">
              صناديق الأسئلة المخصصة
            </h3>
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">
            حدد سؤالاً مميزاً يظهر للمتابعين أعلى صندوق الرسائل لتحفيزهم على الإجابة عنه.
          </p>
        </div>

        {isUpdating && (
          <span className="text-xs font-medium text-muted-foreground flex items-center gap-1.5 self-start sm:self-center">
            <svg
              className="w-3.5 h-3.5 animate-spin text-primary-600"
              viewBox="0 0 24 24"
              fill="none"
            >
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
              />
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
              />
            </svg>
            جاري الحفظ...
          </span>
        )}
      </div>

      {/* Current Active Prompt */}
      {activePrompt ? (
        <div className="p-4 rounded-lg bg-primary-50/40 dark:bg-primary-950/20 border border-primary-200 dark:border-primary-800/60 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              <span className="text-xs font-bold text-primary-700 dark:text-primary-300">
                السؤال النشط حالياً في بروفايلك
              </span>
            </div>
            <button
              type="button"
              onClick={() => handleSavePrompt(null)}
              disabled={isUpdating}
              className="text-xs text-red-600 hover:text-red-700 dark:text-red-400 font-medium hover:underline cursor-pointer disabled:opacity-50"
            >
              إلغاء التفعيل ✕
            </button>
          </div>

          <div className="p-3 rounded-md bg-card border border-border/80">
            <p className="text-sm font-bold text-foreground leading-relaxed">
              &ldquo;{activePrompt}&rdquo;
            </p>
          </div>

          <div className="flex items-center flex-wrap gap-2 pt-1">
            <button
              type="button"
              onClick={() => copyPromptLink(activePrompt)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium border border-border bg-card hover:bg-muted text-foreground transition-colors cursor-pointer"
            >
              <svg
                className="w-3.5 h-3.5 text-muted-foreground"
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
              <span>نسخ الرابط المباشر</span>
            </button>

            <a
              href={`/${username}?prompt=${encodeURIComponent(activePrompt)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
            >
              <span>معاينة في صفحتك</span>
              <svg
                className="w-3 h-3 rtl:rotate-180"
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
        </div>
      ) : (
        <div className="p-3.5 rounded-md bg-muted/40 border border-border text-xs text-muted-foreground flex items-center gap-2.5">
          <svg
            className="w-4 h-4 text-muted-foreground/60 shrink-0"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="8" x2="12" y2="12" />
            <line x1="12" y1="16" x2="12.01" y2="16" />
          </svg>
          <span>لا يوجد سؤال مخصص نشط حالياً. يظهر لزوار صفحتك صندوق الرسائل العام الافتراضي.</span>
        </div>
      )}

      {/* Preset Suggestions */}
      <div className="space-y-2">
        <label className="text-xs font-semibold text-muted-foreground block">
          اختر من الأسئلة المقترحة:
        </label>
        <div className="flex flex-wrap gap-2">
          {PRESET_PROMPTS.map((p) => {
            const isCurrent = activePrompt === p;
            return (
              <button
                key={p}
                type="button"
                onClick={() => handleSavePrompt(p)}
                disabled={isUpdating || isCurrent}
                className={`text-xs px-3 py-1.5 rounded-md border transition-all cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                  isCurrent
                    ? "bg-primary-600 text-white border-primary-600 font-semibold shadow-2xs"
                    : "bg-card hover:bg-muted border-border text-foreground hover:border-border/80"
                }`}
              >
                <span>{p}</span>
                {isCurrent && <span className="ms-1.5">✓</span>}
              </button>
            );
          })}
        </div>
      </div>

      {/* Custom Prompt Input */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (customText.trim()) {
            handleSavePrompt(customText);
          }
        }}
        className="space-y-1.5 pt-2 border-t border-border/50"
      >
        <label className="text-xs font-semibold text-muted-foreground block">
          أو اكتب سؤالك الخاص:
        </label>
        <div className="flex gap-2">
          <div className="relative flex-1">
            <input
              type="text"
              value={customText}
              onChange={(e) => setCustomText(e.target.value)}
              placeholder="اكتب سؤالاً مميزاً يحفز المتابعين على الإجابة..."
              maxLength={120}
              disabled={isUpdating}
              className="w-full rounded-md border border-input bg-background px-3.5 py-2 pe-10 text-xs focus:ring-2 focus:ring-ring focus:border-transparent transition-colors disabled:opacity-50"
            />
            {customText.length > 0 && !isUpdating && (
              <button
                type="button"
                onClick={() => setCustomText("")}
                className="absolute inset-y-0 inset-e-2 px-1 text-muted-foreground/60 hover:text-foreground text-xs"
                title="مسح"
              >
                ✕
              </button>
            )}
          </div>
          <button
            type="submit"
            disabled={isUpdating || !customText.trim()}
            className="px-4 py-2 rounded-md bg-primary-600 hover:bg-primary-700 text-white text-xs font-semibold transition-colors disabled:opacity-50 cursor-pointer shrink-0"
          >
            {isUpdating ? "جاري التفعيل..." : "تفعيل"}
          </button>
        </div>
        <div className="flex justify-between items-center text-[11px] text-muted-foreground">
          <span>يظهر هذا السؤال في أعلى صندوق الرسائل لجميع الزوار.</span>
          <span className="font-mono">{customText.length}/120</span>
        </div>
      </form>
    </div>
  );
}
