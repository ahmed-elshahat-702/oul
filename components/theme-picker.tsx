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
  onThemeChange,
}: {
  initialTheme?: string;
  dict: Dictionary;
  onThemeChange?: (theme: string) => void;
}) {
  const [currentTheme, setCurrentTheme] = useState(initialTheme);
  const [isUpdating, startUpdating] = useTransition();

  function handleSelectTheme(themeId: string) {
    if (themeId === currentTheme) return;
    setCurrentTheme(themeId);
    onThemeChange?.(themeId);

    startUpdating(async () => {
      const res = await updateProfileTheme(themeId);
      if (res?.success) {
        toast.success(
          dict.settings.themeUpdated || "تم تحديث ثيم الملف الشخصي بنجاح",
        );
      } else {
        toast.error(dict.common.error);
      }
    });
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
            <circle cx="13.5" cy="6.5" r=".5" fill="currentColor" />
            <circle cx="17.5" cy="10.5" r=".5" fill="currentColor" />
            <circle cx="8.5" cy="7.5" r=".5" fill="currentColor" />
            <circle cx="6.5" cy="12.5" r=".5" fill="currentColor" />
            <path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.563-2.512 5.563-5.563C22 6.5 17.5 2 12 2Z" />
          </svg>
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
              className={`relative flex flex-col items-center gap-2.5 p-3 rounded-md border text-center transition-colors cursor-pointer ${
                isSelected
                  ? "border-primary-600 ring-2 ring-primary-500/20 bg-primary-50/10 dark:bg-primary-950/20"
                  : "border-border hover:border-border/80 bg-card hover:bg-muted/50"
              }`}
            >
              <div
                className={`w-full h-10 rounded-md bg-linear-to-r ${theme.previewGradient}`}
              />
              <span className="text-xs font-semibold text-foreground">
                {theme.name}
              </span>
              {isSelected && (
                <span className="absolute top-2 inset-e-2 flex h-4 w-4 items-center justify-center rounded-full bg-primary-600 text-[10px] text-white">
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
