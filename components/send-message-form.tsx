"use client";

import { useActionState, useState, useEffect, useRef } from "react";
import { sendMessage, type MessageState } from "@/actions/messages";
import type { Dictionary } from "@/i18n/get-dictionary";
import { toast } from "@/components/ui/toast";

const MAX_LENGTH = 1000;
const QUICK_EMOJIS = [
  "❤️",
  "🔥",
  "😂",
  "👏",
  "🥺",
  "🤫",
  "✨",
  "🤍",
  "👀",
  "💔",
];

export default function SendMessageForm({
  dict,
  recipientUsername,
  activePrompt,
}: {
  dict: Dictionary;
  recipientUsername: string;
  activePrompt?: string;
}) {
  const [state, formAction, isPending] = useActionState<MessageState, FormData>(
    sendMessage,
    null,
  );
  const [content, setContent] = useState("");
  const [isSuccess, setIsSuccess] = useState(false);
  const [isShuffling, setIsShuffling] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const lastHandledStateRef = useRef<MessageState>(null);

  // Suggested prompts pool
  const allPrompts = [
    dict.prompts.prompt1,
    dict.prompts.prompt2,
    dict.prompts.prompt3,
    dict.prompts.prompt4,
    dict.prompts.prompt5,
    dict.prompts.prompt6,
    dict.prompts.prompt7,
    dict.prompts.prompt8,
  ];

  const [promptOffset, setPromptOffset] = useState(0);

  // Show 3 prompts at a time
  const visiblePrompts = [
    allPrompts[promptOffset % allPrompts.length],
    allPrompts[(promptOffset + 1) % allPrompts.length],
    allPrompts[(promptOffset + 2) % allPrompts.length],
  ];

  function handleShufflePrompts() {
    setIsShuffling(true);
    setPromptOffset((prev) => (prev + 3) % allPrompts.length);
    setTimeout(() => setIsShuffling(false), 300);
  }

  function handleSelectPrompt(promptText: string) {
    setContent(promptText);
    textareaRef.current?.focus();
  }

  function handleAddEmoji(emoji: string) {
    setContent((prev) => prev + emoji);
    textareaRef.current?.focus();
  }

  function handleReset() {
    setContent("");
    setIsSuccess(false);
    lastHandledStateRef.current = null;
    setTimeout(() => textareaRef.current?.focus(), 50);
  }

  // Clear content and show toast only when state actually changes
  useEffect(() => {
    if (!state || state === lastHandledStateRef.current) return;
    lastHandledStateRef.current = state;

    if (state.success) {
      setContent("");
      setIsSuccess(true);
      toast.success(dict.profile.messageSent);
    } else if (state.error) {
      const msg =
        dict.profile[state.error as keyof typeof dict.profile] ||
        dict.profile.messageError;
      toast.error(msg);
    }
  }, [state, dict]);

  // If successfully sent, show interactive celebration card
  if (isSuccess) {
    return (
      <div className="text-center py-8 px-4 rounded-3xl bg-linear-to-b from-emerald-500/10 via-emerald-500/5 to-transparent border border-emerald-500/25 shadow-lg space-y-4 animate-in fade-in zoom-in-95 duration-300">
        <div className="w-16 h-16 rounded-full bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 mx-auto flex items-center justify-center text-3xl shadow-inner border border-emerald-500/30">
          🎉
        </div>
        <div className="space-y-1 max-w-sm mx-auto">
          <h3 className="text-lg font-bold text-foreground">
            {dict.profile.messageSent}
          </h3>
          <p className="text-xs sm:text-sm text-muted-foreground">
            {dict.profile.anonymousEncrypted}
          </p>
        </div>
        <div className="pt-2">
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl font-bold text-sm bg-linear-to-r from-primary-600 to-purple-600 hover:from-primary-700 hover:to-purple-700 text-white shadow-md shadow-primary-600/20 active:scale-95 transition-all cursor-pointer"
          >
            <span>{dict.profile.sendAnother}</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Error banner if submission failed */}
      {state?.error && (
        <div className="rounded-2xl bg-destructive/10 border border-destructive/25 p-4 text-sm font-medium text-destructive flex items-center gap-2">
          <span>⚠️</span>
          <span>
            {dict.profile[state.error as keyof typeof dict.profile] ||
              dict.profile.messageError}
          </span>
        </div>
      )}

      {/* Suggested prompts section */}
      <div className="bg-muted/40 rounded-2xl p-3.5 border border-border/70 backdrop-blur-xs">
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <span className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5">
            <span>💡</span>
            <span>{dict.prompts.title}</span>
          </span>
          <button
            type="button"
            onClick={handleShufflePrompts}
            className="text-xs text-primary-600 dark:text-primary-400 hover:underline font-semibold flex items-center gap-1 cursor-pointer transition-transform duration-200"
          >
            <span>{dict.prompts.shuffle}</span>
          </button>
        </div>
        <div className="flex flex-wrap gap-2">
          {visiblePrompts.map((prompt, idx) => (
            <button
              key={`${promptOffset}-${idx}`}
              type="button"
              onClick={() => handleSelectPrompt(prompt)}
              className="text-xs bg-card hover:bg-primary-500/10 text-foreground/90 hover:text-primary-600 dark:hover:text-primary-300 border border-border/80 hover:border-primary-500/40 rounded-full px-3.5 py-1.5 transition-all text-start shadow-2xs hover:shadow-xs active:scale-95 cursor-pointer leading-relaxed"
            >
              &ldquo;{prompt}&rdquo;
            </button>
          ))}
        </div>
      </div>

      <form action={formAction} className="space-y-3.5">
        <input
          type="hidden"
          name="recipientUsername"
          value={recipientUsername}
        />
        {activePrompt && (
          <input type="hidden" name="customPrompt" value={activePrompt} />
        )}

        <div className="relative group">
          <textarea
            ref={textareaRef}
            name="content"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            maxLength={MAX_LENGTH}
            rows={4}
            required
            placeholder={
              activePrompt
                ? `${dict.profile.messagePlaceholder}`
                : dict.profile.messagePlaceholder
            }
            className="w-full rounded-2xl border border-input/80 bg-background/80 focus:bg-background px-4 py-3.5 text-sm resize-none placeholder:text-muted-foreground focus:ring-2 focus:ring-primary-500/30 focus:border-primary-500 transition-all leading-relaxed shadow-inner"
          />

          {/* Quick Clear Button if text exists */}
          {content.length > 0 && !isPending && (
            <button
              type="button"
              onClick={() => setContent("")}
              className="absolute top-3 inset-e-3 p-1 rounded-full text-muted-foreground/60 hover:text-foreground hover:bg-muted transition-colors text-xs"
              title="Clear"
            >
              ✕
            </button>
          )}
        </div>

        {/* Quick Emoji Toolbar */}
        <div className="flex items-center justify-between flex-wrap gap-2 pt-0.5">
          <div className="flex items-center gap-1 overflow-x-auto py-1 scrollbar-none max-w-full">
            <span className="text-[11px] font-semibold text-muted-foreground me-1 hidden sm:inline">
              {dict.profile.quickEmojis}:
            </span>
            {QUICK_EMOJIS.map((emoji) => (
              <button
                key={emoji}
                type="button"
                onClick={() => handleAddEmoji(emoji)}
                className="w-7 h-7 inline-flex items-center justify-center rounded-lg hover:bg-muted text-base transition-transform active:scale-125 hover:scale-110 cursor-pointer"
              >
                {emoji}
              </button>
            ))}
          </div>

          {/* Character counter */}
          <span
            className={`text-xs font-mono font-medium ${
              content.length > MAX_LENGTH * 0.95
                ? "text-rose-500 font-bold"
                : content.length > MAX_LENGTH * 0.8
                  ? "text-amber-500"
                  : "text-muted-foreground"
            }`}
          >
            {content.length}/{MAX_LENGTH}
          </span>
        </div>

        {/* Action bar with trust note and submit button */}
        <div className="flex items-center justify-between gap-3 pt-2 border-t border-border/50">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground font-medium">
            <span className="text-emerald-500 text-sm">🔒</span>
            <span className="hidden sm:inline">
              {dict.profile.anonymousEncrypted}
            </span>
          </div>

          <button
            type="submit"
            disabled={isPending || content.trim().length === 0}
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-linear-to-r from-primary-600 via-purple-600 to-pink-600 hover:from-primary-700 hover:via-purple-700 hover:to-pink-700 px-4 py-2 text-sm font-bold text-white shadow-lg hover:shadow-xl shadow-primary-600/25 active:scale-95 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          >
            {isPending ? (
              <>
                <svg
                  className="animate-spin h-4 w-4 text-white"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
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
                <span>{dict.common.loading}</span>
              </>
            ) : (
              <>
                <span>{dict.profile.sendButton}</span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
