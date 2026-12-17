"use client";

import { useState, useTransition } from "react";
import type { Dictionary } from "@/i18n/get-dictionary";
import { updateActivePrompt } from "@/actions/settings";
import { toast } from "@/components/ui/toast";
import {
  Badge,
  Button,
  Card,
  CardHairline,
  CardHeader,
  CardEyebrow,
  CardTitle,
  CardDescription,
  CardContent,
  Input,
} from "@/components/ui";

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
            ? dict.settings.promptUpdated
            : dict.settings.promptCancelled,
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
    toast.success(dict.settings.linkCopied);
  }

  return (
    <Card>
      <CardHairline />
      <CardHeader>
        <CardEyebrow>{dict.settings.customPrompts}</CardEyebrow>
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
          <div className="min-w-0">
            <CardTitle className="mt-1">
              {dict.settings.customPrompts}
            </CardTitle>
            <CardDescription className="mt-1">
              {dict.settings.customPromptsDesc}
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

      <CardContent className="space-y-5">
        {/* Current Active Prompt — hero state */}
        {activePrompt ? (
          <div className="relative overflow-hidden oul-panel rounded-2xl p-4 sm:p-5">
            <div
              className="oul-hairline pointer-events-none absolute inset-x-0 top-0 h-px"
              aria-hidden="true"
            />
            <div className="relative flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Badge variant="accent">
                  <span className="h-1.5 w-1.5 rounded-full bg-success" />
                  {dict.settings.activePromptTitle}
                </Badge>
              </div>
              <button
                type="button"
                onClick={() => handleSavePrompt(null)}
                disabled={isUpdating}
                className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-destructive transition-colors hover:bg-destructive/10 hover:text-destructive disabled:opacity-50"
              >
                <span>{dict.settings.deactivatePrompt}</span>
                <svg
                  className="h-3 w-3"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>

            <p className="relative mt-3 text-base font-semibold leading-relaxed text-white wrap-break-word sm:text-lg">
              &ldquo;{activePrompt}&rdquo;
            </p>

            <div className="relative mt-4 flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => copyPromptLink(activePrompt)}
                className="border-white/15 bg-white/5 text-white hover:bg-white/10"
              >
                <svg
                  className="h-3.5 w-3.5"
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
                <span>{dict.settings.copyPromptLink}</span>
              </Button>

              <a
                href={`/${username}?prompt=${encodeURIComponent(activePrompt)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-primary-100/80 transition-colors hover:text-white"
              >
                <span>{dict.settings.previewInProfile}</span>
                <svg
                  className="h-3 w-3 rtl:rotate-180"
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
          <div className="flex items-center gap-2.5 rounded-xl border border-border bg-muted/40 p-3.5 text-xs text-muted-foreground">
            <svg
              className="h-4 w-4 shrink-0 text-muted-foreground/60"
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
            <span>
              {dict.settings.noActivePrompt}
            </span>
          </div>
        )}

        {/* Preset Suggestions */}
        <div className="space-y-2.5">
          <label className="block text-[13px] font-medium text-primary-400">
            {dict.settings.presetPrompts}
          </label>
          <div className="flex flex-wrap gap-2">
            {dict.settings.promptSuggestions.map((p) => {
              const isCurrent = activePrompt === p;
              return (
                <button
                  key={p}
                  type="button"
                  onClick={() => handleSavePrompt(p)}
                  disabled={isUpdating || isCurrent}
                  aria-pressed={isCurrent}
                  className={`cursor-pointer rounded-full border px-3 py-1.5 text-xs font-medium outline-none transition-all duration-200 ease-apple focus-visible:ring-2 focus-visible:ring-ring active:scale-[0.97] ${
                    isCurrent
                      ? "border-primary-500/60 bg-primary-500/12 font-semibold text-primary-400"
                      : "border-border bg-elevated/40 text-foreground hover:border-primary-500/40 hover:bg-muted"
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
          className="space-y-1.5 border-t border-border/60 pt-4"
        >
          <label
            htmlFor="custom-prompt-input"
            className="block text-[13px] font-medium text-muted-foreground"
          >
            {dict.settings.customPromptLabel}
          </label>
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Input
                id="custom-prompt-input"
                type="text"
                value={customText}
                onChange={(e) => setCustomText(e.target.value)}
                placeholder={dict.settings.customPromptPlaceholder}
                maxLength={120}
                disabled={isUpdating}
                className="pe-9 text-xs"
              />
              {customText.length > 0 && !isUpdating && (
                <button
                  type="button"
                  onClick={() => setCustomText("")}
                  title={dict.settings.clearCustomPrompt}
                  aria-label={dict.settings.clearCustomPrompt}
                  className="absolute inset-y-0 inset-e-2 my-auto flex h-6 w-6 items-center justify-center rounded-full text-muted-foreground/60 transition-colors hover:bg-muted hover:text-foreground"
                >
                  <svg
                    className="h-3.5 w-3.5"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <line x1="18" y1="6" x2="6" y2="18" />
                    <line x1="6" y1="6" x2="18" y2="18" />
                  </svg>
                </button>
              )}
            </div>
            <Button
              type="submit"
              size="sm"
              disabled={isUpdating || !customText.trim()}
              className="shrink-0"
            >
              {isUpdating
                ? dict.settings.activatingPrompt
                : dict.settings.activatePrompt}
            </Button>
          </div>
          <div className="flex items-center justify-between text-[11px] text-muted-foreground">
            <span>{dict.settings.customPromptFootnote}</span>
            <span className="font-mono">{customText.length}/120</span>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
