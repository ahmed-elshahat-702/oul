"use client";

import { useActionState, useState, useEffect, useRef } from "react";
import { sendMessage, type MessageState } from "@/actions/messages";
import type { Dictionary } from "@/i18n/get-dictionary";
import { toast } from "@/components/ui/toast";

const MAX_LENGTH = 1000;

export default function SendMessageForm({
  dict,
  recipientUsername,
  activePrompt,
}: {
  dict: Dictionary;
  recipientUsername: string;
  activePrompt?: string;
}) {
  const [state, formAction, isPending] = useActionState<
    MessageState,
    FormData
  >(sendMessage, null);
  const [content, setContent] = useState("");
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
  }

  // Clear content and show toast only when state actually changes
  useEffect(() => {
    if (!state || state === lastHandledStateRef.current) return;
    lastHandledStateRef.current = state;

    if (state.success) {
      setContent("");
      toast.success(dict.profile.messageSent);
    } else if (state.error) {
      const msg =
        dict.profile[state.error as keyof typeof dict.profile] ||
        dict.profile.messageError;
      toast.error(msg);
    }
  }, [state, dict]);

  return (
    <div className="space-y-4">
      {/* Success banner */}
      {state?.success && (
        <div className="rounded-xl bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 p-4 text-sm text-green-700 dark:text-green-300">
          {dict.profile.messageSent}
        </div>
      )}

      {/* Error banner */}
      {state?.error && (
        <div className="rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 p-4 text-sm text-red-600 dark:text-red-400">
          {dict.profile[state.error as keyof typeof dict.profile] ||
            dict.profile.messageError}
        </div>
      )}

      {/* Suggested prompts section */}
      <div className="bg-muted/40 rounded-xl p-3.5 border border-border/70">
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <span className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
            <span>💡</span>
            <span>{dict.prompts.title}</span>
          </span>
          <button
            type="button"
            onClick={handleShufflePrompts}
            className="text-xs text-primary-600 dark:text-primary-400 hover:underline font-medium cursor-pointer"
          >
            {dict.prompts.shuffle}
          </button>
        </div>
        <div className="flex flex-wrap gap-2">
          {visiblePrompts.map((prompt, idx) => (
            <button
              key={`${promptOffset}-${idx}`}
              type="button"
              onClick={() => handleSelectPrompt(prompt)}
              className="text-xs bg-background hover:bg-primary-50 dark:hover:bg-primary-950/40 text-foreground hover:text-primary-600 dark:hover:text-primary-300 border border-border hover:border-primary-300 dark:hover:border-primary-800 rounded-full px-3 py-1.5 transition-all text-start"
            >
              &ldquo;{prompt}&rdquo;
            </button>
          ))}
        </div>
      </div>

      <form action={formAction} className="space-y-3">
        <input
          type="hidden"
          name="recipientUsername"
          value={recipientUsername}
        />
        {activePrompt && (
          <input type="hidden" name="customPrompt" value={activePrompt} />
        )}

        <textarea
          name="content"
          value={content}
          onChange={(e) => setContent(e.target.value)}
          maxLength={MAX_LENGTH}
          rows={4}
          required
          placeholder={
            activePrompt
              ? "اكتب إجابتك الصريحة على هذا السؤال بسرية تامة..."
              : dict.profile.messagePlaceholder
          }
          className="w-full rounded-xl border border-input bg-background px-4 py-3 text-sm resize-none placeholder:text-muted-foreground focus:ring-2 focus:ring-ring focus:border-transparent leading-relaxed"
        />

        <div className="flex items-center justify-between pt-1">
          {/* Character counter */}
          <span
            className={`text-xs ${
              content.length > MAX_LENGTH * 0.9
                ? "text-red-500 font-medium"
                : "text-muted-foreground"
            }`}
          >
            {content.length}/{MAX_LENGTH}
          </span>

          <button
            type="submit"
            disabled={isPending || content.trim().length === 0}
            className="rounded-xl bg-primary-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-primary-700 active:scale-95 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-md shadow-primary-600/20"
          >
            {isPending ? dict.common.loading : dict.profile.sendButton}
          </button>
        </div>
      </form>
    </div>
  );
}
