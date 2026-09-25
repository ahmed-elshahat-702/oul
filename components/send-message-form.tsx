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
    setPromptOffset((prev) => (prev + 3) % allPrompts.length);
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
      toast.success(dict.profile.messageSent);
      queueMicrotask(() => {
        setContent("");
        setIsSuccess(true);
      });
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
      <div className="text-center py-8 px-4 space-y-4">
        <div className="w-12 h-12 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 mx-auto flex items-center justify-center">
          <svg
            className="w-6 h-6"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <polyline points="20 6 9 17 4 12" />
          </svg>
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
            className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-md font-semibold text-sm bg-primary-600 hover:bg-primary-700 text-white transition-colors cursor-pointer"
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
        <div className="rounded-md bg-destructive/10 border border-destructive/25 p-3 text-sm font-medium text-destructive flex items-center gap-2">
          <svg
            className="w-4 h-4 shrink-0"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
            <line x1="12" y1="9" x2="12" y2="13" />
            <line x1="12" y1="17" x2="12.01" y2="17" />
          </svg>
          <span>
            {dict.profile[state.error as keyof typeof dict.profile] ||
              dict.profile.messageError}
          </span>
        </div>
      )}

      {/* Suggested prompts section */}
      <div className="bg-muted/30 rounded-lg p-3 border border-border">
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <span className="text-xs font-semibold text-muted-foreground">
            {dict.prompts.title}
          </span>
          <button
            type="button"
            onClick={handleShufflePrompts}
            className="text-xs text-primary-600 dark:text-primary-400 hover:underline font-semibold flex items-center gap-1 cursor-pointer transition-colors"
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
              className="text-xs bg-card hover:bg-muted text-foreground/90 border border-border rounded-md px-3 py-1.5 transition-colors text-start cursor-pointer leading-relaxed"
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
            className="w-full rounded-lg border border-input bg-background px-4 py-3 text-sm resize-none placeholder:text-muted-foreground focus:ring-2 focus:ring-ring focus:border-transparent transition-colors leading-relaxed"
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
            <svg
              className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
              <path d="M7 11V7a5 5 0 0 1 10 0v4" />
            </svg>
            <span className="hidden sm:inline">
              {dict.profile.anonymousEncrypted}
            </span>
          </div>

          <button
            type="submit"
            disabled={isPending || content.trim().length === 0}
            className="inline-flex items-center justify-center gap-2 rounded-md bg-primary-600 hover:bg-primary-700 px-5 py-2 text-sm font-semibold text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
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
