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
    vibe: "بنفسجي أنيق",
    bgHex: "#ffffff",
    cardHex: "#f5f5f5",
    accentHex: "#9333ea",
    isDark: false,
  },
  {
    id: "midnight",
    name: "الليل الفاخر",
    nameEn: "Midnight Emerald",
    vibe: "زمردي داكن",
    bgHex: "#030712",
    cardHex: "#0b1a17",
    accentHex: "#059669",
    isDark: true,
  },
  {
    id: "sunset",
    name: "الغروب المتوهج",
    nameEn: "Warm Sunset",
    vibe: "دافئ وجذاب",
    bgHex: "#1a0e0a",
    cardHex: "#26140d",
    accentHex: "#e11d48",
    isDark: true,
  },
  {
    id: "cyberpunk",
    name: "سايبربانك نيون",
    nameEn: "Cyberpunk Neon",
    vibe: "فوشيا مستقبلي",
    bgHex: "#05010f",
    cardHex: "#12061f",
    accentHex: "#c026d3",
    isDark: true,
  },
  {
    id: "minimal",
    name: "مينيمال نظيف",
    nameEn: "Clean Minimal",
    vibe: "أبيض وأسود",
    bgHex: "#fafafa",
    cardHex: "#ffffff",
    accentHex: "#18181b",
    isDark: false,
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

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {PROFILE_THEMES.map((theme) => {
          const isSelected = currentTheme === theme.id;
          return (
            <button
              key={theme.id}
              type="button"
              onClick={() => handleSelectTheme(theme.id)}
              disabled={isUpdating}
              className={`group relative flex flex-col gap-2.5 p-3 rounded-lg border text-start transition-colors cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                isSelected
                  ? "border-primary-600 ring-2 ring-primary-500/20 bg-primary-50/10 dark:bg-primary-950/20"
                  : "border-border hover:border-border/80 bg-card hover:bg-muted/40"
              }`}
            >
              {/* Miniature realistic preview of theme profile layout */}
              <div
                className="w-full h-16 rounded-md p-2 flex flex-col justify-between overflow-hidden relative border border-border/30"
                style={{ backgroundColor: theme.bgHex }}
              >
                {/* Top mock: avatar dot + mock handle bar */}
                <div className="flex items-center gap-1.5">
                  <div
                    className="w-4 h-4 rounded-full shrink-0 shadow-2xs"
                    style={{ backgroundColor: theme.accentHex }}
                  />
                  <div className="space-y-0.5">
                    <div
                      className="h-1.5 rounded-full w-12 opacity-80"
                      style={{
                        backgroundColor: theme.isDark ? "#ffffff" : "#171717",
                      }}
                    />
                    <div
                      className="h-1 rounded-full w-8 opacity-40"
                      style={{
                        backgroundColor: theme.isDark ? "#ffffff" : "#171717",
                      }}
                    />
                  </div>
                </div>

                {/* Bottom mock: mock reply bubble with accent badge */}
                <div
                  className="rounded p-1 flex items-center justify-between gap-1 border border-border/20"
                  style={{ backgroundColor: theme.cardHex }}
                >
                  <div
                    className="h-1 rounded-full w-14 opacity-50"
                    style={{
                      backgroundColor: theme.isDark ? "#ffffff" : "#171717",
                    }}
                  />
                  <div
                    className="h-3 px-1.5 rounded text-[8px] font-bold text-white flex items-center justify-center shrink-0"
                    style={{ backgroundColor: theme.accentHex }}
                  >
                    إرسال
                  </div>
                </div>
              </div>

              {/* Theme title and vibe label */}
              <div className="flex items-center justify-between w-full">
                <div>
                  <span className="text-xs font-bold text-foreground block">
                    {theme.name}
                  </span>
                  <span className="text-xs text-muted-foreground block">
                    {theme.vibe}
                  </span>
                </div>
                {isSelected && (
                  <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-primary-600 text-xs font-bold text-white">
                    ✓
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
