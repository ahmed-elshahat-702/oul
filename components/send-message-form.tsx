"use client";

import { useActionState, useState, useEffect, useRef } from "react";
import { sendMessage, type MessageState } from "@/actions/messages";
import type { Dictionary } from "@/i18n/get-dictionary";
import { toast } from "@/components/ui/toast";

const MAX_LENGTH = 1000;

export default function SendMessageForm({
  dict,
  recipientUsername,
}: {
  dict: Dictionary;
  recipientUsername: string;
}) {
  const [state, formAction, isPending] = useActionState<
    MessageState,
    FormData
  >(sendMessage, null);
  const [content, setContent] = useState("");
  const lastHandledStateRef = useRef<MessageState>(null);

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
    <div>
      {/* Success banner */}
      {state?.success && (
        <div className="rounded-lg bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 p-3 text-sm text-green-600 dark:text-green-400 mb-4">
          {dict.profile.messageSent}
        </div>
      )}

      {/* Error banner */}
      {state?.error && (
        <div className="rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 p-3 text-sm text-red-600 dark:text-red-400 mb-4">
          {dict.profile[state.error as keyof typeof dict.profile] ||
            dict.profile.messageError}
        </div>
      )}

      <form action={formAction}>
        <input
          type="hidden"
          name="recipientUsername"
          value={recipientUsername}
        />

        <textarea
          name="content"
          value={content}
          onChange={(e) => setContent(e.target.value)}
          maxLength={MAX_LENGTH}
          rows={4}
          required
          placeholder={dict.profile.messagePlaceholder}
          className="w-full rounded-xl border border-input bg-background px-4 py-3 text-sm resize-none placeholder:text-muted-foreground focus:ring-2 focus:ring-ring focus:border-transparent"
        />

        <div className="flex items-center justify-between mt-3">
          {/* Character counter */}
          <span
            className={`text-xs ${
              content.length > MAX_LENGTH * 0.9
                ? "text-red-500"
                : "text-muted-foreground"
            }`}
          >
            {content.length}/{MAX_LENGTH}
          </span>

          <button
            type="submit"
            disabled={isPending || content.trim().length === 0}
            className="rounded-xl bg-primary-600 px-6 py-2.5 text-sm font-medium text-white hover:bg-primary-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isPending ? dict.common.loading : dict.profile.sendButton}
          </button>
        </div>
      </form>
    </div>
  );
}
