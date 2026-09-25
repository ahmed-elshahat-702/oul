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
    startUpdating(async () => {
      const res = await updateActivePrompt(promptToSave);
      if (res?.success) {
        setActivePrompt(promptToSave || "");
        setCustomText("");
        toast.success(
          promptToSave
            ? "تم تفعيل السؤال المخصص بنجاح"
            : "تم إلغاء السؤال المخصص.",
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
      <div>
        <div className="flex items-center gap-2">
          <svg
            className="w-4 h-4 text-primary-600 dark:text-primary-400"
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
          حدد سؤالاً مميزاً يظهر للمتابعين في صفحة رابطك لتحفيزهم على الإجابة عنه.
        </p>
      </div>

      {/* Current Active Prompt */}
      {activePrompt ? (
        <div className="p-4 rounded-md bg-primary-50/50 dark:bg-primary-950/20 border border-primary-200 dark:border-primary-800 space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-primary-700 dark:text-primary-300">
            <span>السؤال النشط حالياً في بروفايلك:</span>
            <button
              onClick={() => handleSavePrompt(null)}
              disabled={isUpdating}
              className="text-red-500 hover:text-red-600 transition-colors text-xs font-medium cursor-pointer"
            >
              إلغاء السؤال ✕
            </button>
          </div>
          <p className="text-sm font-bold text-foreground">
            &ldquo;{activePrompt}&rdquo;
          </p>
          <button
            type="button"
            onClick={() => copyPromptLink(activePrompt)}
            className="text-xs text-primary-600 dark:text-primary-400 font-medium hover:underline inline-flex items-center gap-1.5 pt-1 cursor-pointer"
          >
            <svg
              className="w-3.5 h-3.5"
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
            <span>نسخ الرابط المباشر لهذا السؤال</span>
          </button>
        </div>
      ) : (
        <div className="p-3 rounded-md bg-muted/60 border border-border text-xs text-muted-foreground">
          لا يوجد سؤال مخصص نشط حالياً. سيظهر للزوار الصندوق العام العادي.
        </div>
      )}

      {/* Preset Suggestions */}
      <div className="space-y-2">
        <label className="text-xs font-semibold text-muted-foreground">
          اختر من الأسئلة المقترحة:
        </label>
        <div className="flex flex-wrap gap-2">
          {PRESET_PROMPTS.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => handleSavePrompt(p)}
              disabled={isUpdating || activePrompt === p}
              className={`text-xs px-3 py-1.5 rounded-md border transition-colors cursor-pointer ${
                activePrompt === p
                  ? "bg-primary-600 text-white border-primary-600 font-semibold"
                  : "bg-background hover:bg-muted border-border text-foreground"
              }`}
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      {/* Custom Prompt Input */}
      <div className="pt-2 flex gap-2">
        <input
          type="text"
          value={customText}
          onChange={(e) => setCustomText(e.target.value)}
          placeholder="أو اكتب سؤالك الخاص هنا..."
          maxLength={120}
          className="flex-1 rounded-md border border-input bg-background px-3.5 py-2 text-xs focus:ring-2 focus:ring-ring"
        />
        <button
          type="button"
          onClick={() => handleSavePrompt(customText)}
          disabled={isUpdating || !customText.trim()}
          className="px-4 py-2 rounded-md bg-primary-600 hover:bg-primary-700 text-white text-xs font-semibold transition-colors disabled:opacity-50 cursor-pointer"
        >
          {isUpdating ? "..." : "تفعيل"}
        </button>
      </div>
    </div>
  );
}
