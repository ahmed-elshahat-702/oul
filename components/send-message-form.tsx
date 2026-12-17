"use client";

import { useActionState, useState, useEffect, useRef } from "react";
import { sendMessage, type MessageState } from "@/actions/messages";
import type { Dictionary } from "@/i18n/get-dictionary";
import { toast } from "@/components/ui/toast";
import { Button, Textarea } from "@/components/ui";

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
      <div className="anim-scale-in flex flex-col items-center gap-4 px-4 py-10 text-center">
        <div className="relative">
          <div
            className="absolute inset-0 rounded-full bg-success/20 blur-xl"
            aria-hidden="true"
          />
          <div className="relative flex h-16 w-16 items-center justify-center rounded-full border border-success/30 bg-success/10 text-success">
            <span className="absolute inset-0 rounded-full border border-success/40 animate-ping opacity-40" />
            <svg
              className="h-7 w-7"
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
        </div>
        <div className="max-w-sm space-y-1.5">
          <h3 className="text-lg font-semibold tracking-tight text-foreground">
            {dict.profile.messageSent}
          </h3>
          <p className="text-[12px] leading-relaxed text-muted-foreground">
            {dict.profile.anonymousEncrypted}
          </p>
        </div>
        <div className="pt-1">
          <Button type="button" size="lg" onClick={handleReset}>
            <span>{dict.profile.sendAnother}</span>
            <svg
              className="h-4 w-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M21 12a9 9 0 1 1-2.64-6.36" />
              <polyline points="21 3 21 9 15 9" />
            </svg>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Error banner if submission failed */}
      {state?.error && (
        <div className="flex items-center gap-2 rounded-xl border border-destructive/25 bg-destructive/10 p-3 text-[13px] font-medium text-destructive anim-slide-up">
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

      {/* Suggested prompt chips */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="flex items-center gap-1.5 text-[12px] font-medium text-primary-300">
            {dict.prompts.title}
          </span>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleShufflePrompts}
          >
            <span>{dict.prompts.shuffle}</span>
          </Button>
        </div>
        <div className="flex flex-wrap gap-2">
          {visiblePrompts.map((prompt, idx) => (
            <button
              key={`${promptOffset}-${idx}`}
              type="button"
              onClick={() => handleSelectPrompt(prompt)}
              className="group/chip max-w-full text-start text-[12px] leading-relaxed rounded-lg border border-border/70 bg-elevated/50 px-3 py-2.5 text-foreground/85 transition-all duration-300 ease-apple hover:-translate-y-0.5 hover:border-primary-500/40 hover:bg-elevated active:scale-[0.98] cursor-pointer"
            >
              &ldquo;{prompt}&rdquo;
            </button>
          ))}
        </div>
      </div>

      <form action={formAction} className="space-y-5">
        <input
          type="hidden"
          name="recipientUsername"
          value={recipientUsername}
        />
        {activePrompt && (
          <input type="hidden" name="customPrompt" value={activePrompt} />
        )}

        <div className="relative group">
          <Textarea
            ref={textareaRef}
            name="content"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            maxLength={MAX_LENGTH}
            rows={5}
            required
            placeholder={
              activePrompt
                ? `${dict.profile.messagePlaceholder}`
                : dict.profile.messagePlaceholder
            }
            className="min-h-37.5 rounded-xl border-border/70 bg-input/60 px-4 py-3.5 text-[15px] leading-relaxed"
          />

          {/* Quick Clear Button if text exists */}
          {content.length > 0 && !isPending && (
            <button
              type="button"
              onClick={() => setContent("")}
              className="absolute top-3.5 inset-e-3.5 p-1 rounded-full text-muted-foreground/60 hover:text-foreground hover:bg-muted transition-colors text-xs cursor-pointer"
              title={dict.common.clear}
            >
              ✕
            </button>
          )}
        </div>

        {/* Quick Emoji Toolbar */}
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-1 overflow-x-auto py-1 scrollbar-none max-w-full">
            <span className="text-[11px] font-medium text-muted-foreground me-1 hidden sm:inline">
              {dict.profile.quickEmojis}:
            </span>
            {QUICK_EMOJIS.map((emoji) => (
              <button
                key={emoji}
                type="button"
                onClick={() => handleAddEmoji(emoji)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-base transition-all duration-200 ease-spring hover:-translate-y-0.5 hover:bg-muted active:scale-125 cursor-pointer"
              >
                {emoji}
              </button>
            ))}
          </div>

          {/* Character counter */}
          <span
            className={`text-xs font-mono font-medium ${
              content.length > MAX_LENGTH * 0.95
                ? "text-destructive font-semibold"
                : content.length > MAX_LENGTH * 0.8
                  ? "text-warning"
                  : "text-muted-foreground"
            }`}
          >
            {content.length}/{MAX_LENGTH}
          </span>
        </div>

        {/* Action bar with trust note and bold CTA */}
        <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-4 border-t border-border/60">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground font-medium">
            <svg
              className="w-3.5 h-3.5 text-success shrink-0"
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

          <Button
            type="submit"
            size="lg"
            disabled={isPending || content.trim().length === 0}
            className="sheen w-full sm:w-auto"
          >
            {isPending ? (
              <>
                <svg
                  className="animate-spin h-4 w-4"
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
                <svg
                  className="h-4 w-4 rtl:rotate-180"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <line x1="5" y1="12" x2="19" y2="12" />
                  <polyline points="12 5 19 12 12 19" />
                </svg>
              </>
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}
