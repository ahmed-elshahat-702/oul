"use client";

import { useState, useTransition } from "react";
import type { Dictionary } from "@/i18n/get-dictionary";
import { updateProfileTheme } from "@/actions/settings";
import { toast } from "@/components/ui/toast";

export const PROFILE_THEMES = [
  {
    id: "default",
    name: "قول الكلاسيكي",
    nameEn: "Classic Indigo",
    previewGradient: "from-indigo-600 via-purple-600 to-pink-600",
    pageBg: "bg-background",
    accentBg: "bg-primary-600 text-white",
  },
  {
    id: "midnight",
    name: "الليل الفاخر",
    nameEn: "Midnight Emerald",
    previewGradient: "from-emerald-600 via-teal-700 to-zinc-900",
    pageBg: "bg-zinc-950",
    accentBg: "bg-emerald-600 text-white",
  },
  {
    id: "sunset",
    name: "الغروب المتوهج",
    nameEn: "Warm Sunset",
    previewGradient: "from-rose-600 via-orange-600 to-amber-600",
    pageBg: "bg-zinc-950",
    accentBg: "bg-rose-600 text-white",
  },
  {
    id: "cyberpunk",
    name: "سايبربانك نيون",
    nameEn: "Cyberpunk Neon",
    previewGradient: "from-cyan-500 via-fuchsia-600 to-purple-800",
    pageBg: "bg-zinc-950",
    accentBg: "bg-fuchsia-600 text-white",
  },
  {
    id: "minimal",
    name: "مينيمال نظيف",
    nameEn: "Clean Minimal",
    previewGradient: "from-zinc-300 via-zinc-500 to-zinc-800",
    pageBg: "bg-background",
    accentBg: "bg-zinc-900 text-white dark:bg-white dark:text-zinc-900",
  },
];

export default function ThemePicker({
  initialTheme = "default",
  dict,
}: {
  initialTheme?: string;
  dict: Dictionary;
}) {
  const [currentTheme, setCurrentTheme] = useState(initialTheme);
  const [isUpdating, startUpdating] = useTransition();

  function handleSelectTheme(themeId: string) {
    if (themeId === currentTheme) return;
    setCurrentTheme(themeId);

    startUpdating(async () => {
      const res = await updateProfileTheme(themeId);
      if (res?.success) {
        toast.success(dict.settings.themeUpdated || "تم تحديث ثيم الملف الشخصي بنجاح! 🎨");
      } else {
        toast.error(dict.common.error);
      }
    });
  }

  return (
    <div className="space-y-4 rounded-2xl bg-card border border-border p-5">
      <div>
        <div className="flex items-center gap-2">
          <span className="text-xl">🎨</span>
          <h3 className="text-base font-bold text-foreground">
            {dict.settings.profileTheme || "ثيم ومظهر الملف الشخصي"}
          </h3>
        </div>
        <p className="text-xs text-muted-foreground mt-0.5">
          {dict.settings.profileThemeDesc ||
            "اختر الطابع اللوني الذي يظهر لزوار رابطك الشخصي وصفحة الصراحة."}
        </p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {PROFILE_THEMES.map((theme) => {
          const isSelected = currentTheme === theme.id;
          return (
            <button
              key={theme.id}
              type="button"
              onClick={() => handleSelectTheme(theme.id)}
              disabled={isUpdating}
              className={`relative flex flex-col items-center gap-2.5 p-3 rounded-xl border text-center transition-all ${
                isSelected
                  ? "border-primary-500 ring-2 ring-primary-500/30 bg-primary-50/20 dark:bg-primary-950/20 shadow-sm"
                  : "border-border hover:border-border/80 bg-card hover:bg-muted/50"
              }`}
            >
              <div
                className={`w-full h-10 rounded-lg bg-gradient-to-r ${theme.previewGradient} shadow-inner`}
              />
              <span className="text-xs font-semibold text-foreground">
                {theme.name}
              </span>
              {isSelected && (
                <span className="absolute top-2 end-2 flex h-4 w-4 items-center justify-center rounded-full bg-primary-600 text-[10px] text-white">
                  ✓
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
