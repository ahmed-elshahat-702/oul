"use client";

import { useState, useTransition } from "react";
import type { Dictionary } from "@/i18n/get-dictionary";
import { updateProfileTheme } from "@/actions/settings";
import { toast } from "@/components/ui/toast";
import {
  Card,
  CardHairline,
  CardHeader,
  CardEyebrow,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui";

export const PROFILE_THEMES = [
  {
    id: "default",
    bgHex: "#08070d",
    cardHex: "#100d18",
    accentHex: "#8b5cf6",
    isDark: true,
  },
  {
    id: "midnight",
    bgHex: "#030712",
    cardHex: "#0b1a17",
    accentHex: "#059669",
    isDark: true,
  },
  {
    id: "sunset",
    bgHex: "#1a0e0a",
    cardHex: "#26140d",
    accentHex: "#e11d48",
    isDark: true,
  },
  {
    id: "cyberpunk",
    bgHex: "#05010f",
    cardHex: "#12061f",
    accentHex: "#c026d3",
    isDark: true,
  },
  {
    id: "minimal",
    bgHex: "#fafafa",
    cardHex: "#ffffff",
    accentHex: "#18181b",
    isDark: false,
  },
] as const;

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
          dict.settings.themeUpdated,
        );
      } else {
        toast.error(dict.common.error);
      }
    });
  }

  return (
    <Card>
      <CardHairline />
      <CardHeader>
        <CardEyebrow>{dict.settings.appearance}</CardEyebrow>
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
          <div className="min-w-0">
            <CardTitle className="mt-1">
              {dict.settings.profileTheme}
            </CardTitle>
            <CardDescription className="mt-1">
              {dict.settings.profileThemeDesc}
            </CardDescription>
          </div>

          {isUpdating && (
            <span className="flex shrink-0 items-center gap-1.5 self-start text-xs font-medium text-muted-foreground sm:self-center">
              <svg
                className="h-3.5 w-3.5 animate-spin text-primary-400"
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
              {dict.settings.saving}
            </span>
          )}
        </div>
      </CardHeader>

      <CardContent>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {PROFILE_THEMES.map((theme) => {
            const isSelected = currentTheme === theme.id;
            return (
              <button
                key={theme.id}
                type="button"
                onClick={() => handleSelectTheme(theme.id)}
                disabled={isUpdating}
                aria-pressed={isSelected}
                className={`group relative flex cursor-pointer flex-col gap-3 rounded-xl border p-2.5 text-start outline-none transition-all duration-200 ease-apple focus-visible:ring-2 focus-visible:ring-ring active:scale-[0.97] ${
                  isSelected
                    ? "border-primary-500/60 bg-primary-500/10 shadow-oul-sm"
                    : "border-border bg-elevated/40 hover:border-primary-500/40"
                }`}
              >
                {/* Miniature realistic preview of theme profile layout */}
                <div
                  className="relative flex h-16 w-full flex-col justify-between overflow-hidden rounded-xl border border-black/10 p-2"
                  style={{ backgroundColor: theme.bgHex }}
                >
                  {/* Top mock: avatar dot + mock handle bar */}
                  <div className="flex items-center gap-1.5">
                    <div
                      className="h-4 w-4 shrink-0 rounded-full shadow-oul-sm"
                      style={{ backgroundColor: theme.accentHex }}
                    />
                    <div className="space-y-0.5">
                      <div
                        className="h-1.5 w-12 rounded-full opacity-80"
                        style={{
                          backgroundColor: theme.isDark ? "#ffffff" : "#171717",
                        }}
                      />
                      <div
                        className="h-1 w-8 rounded-full opacity-40"
                        style={{
                          backgroundColor: theme.isDark ? "#ffffff" : "#171717",
                        }}
                      />
                    </div>
                  </div>

                  {/* Bottom mock: mock reply bubble with accent badge */}
                  <div
                    className="flex items-center justify-between gap-1 rounded-lg border border-black/10 p-1"
                    style={{ backgroundColor: theme.cardHex }}
                  >
                    <div
                      className="h-1 w-14 rounded-full opacity-50"
                      style={{
                        backgroundColor: theme.isDark ? "#ffffff" : "#171717",
                      }}
                    />
                    <div
                      className="flex h-3 shrink-0 items-center justify-center rounded px-1.5 text-[8px] font-semibold text-white"
                      style={{ backgroundColor: theme.accentHex }}
                    >
                      {dict.common.send}
                    </div>
                  </div>
                </div>

                {/* Theme title and vibe label */}
                <div className="flex w-full items-center justify-between gap-2">
                  <div className="min-w-0">
                    <span className="block truncate text-xs font-semibold text-foreground">
                      {dict.settings.profileThemes[theme.id].name}
                    </span>
                    <span className="block truncate text-[11px] text-muted-foreground">
                      {dict.settings.profileThemes[theme.id].vibe}
                    </span>
                  </div>
                  {isSelected && (
                    <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-primary-500 text-white">
                      <svg
                        className="h-2.5 w-2.5"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="3.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
