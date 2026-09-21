"use client";

import { deleteMessage } from "@/actions/messages";
import { useState } from "react";
import type { Dictionary } from "@/i18n/get-dictionary";

type MessageCardProps = {
  message: {
    id: string;
    content: string;
    createdAt: Date | string;
    status: string;
  };
  dict: Dictionary;
  locale: string;
};

export default function MessageCard({
  message,
  dict,
  locale,
}: MessageCardProps) {
  const [isDeleting, setIsDeleting] = useState(false);
  const [isDeleted, setIsDeleted] = useState(false);

  async function handleDelete() {
    if (!confirm(dict.inbox.deleteConfirm)) return;

    setIsDeleting(true);
    const result = await deleteMessage(message.id);
    if (result?.success) {
      setIsDeleted(true);
    }
    setIsDeleting(false);
  }

  if (isDeleted) return null;

  const formattedDate = new Intl.DateTimeFormat(locale === "ar" ? "ar-EG" : "en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(message.createdAt));

  return (
    <div className="bg-card border border-border rounded-xl p-5 transition-all hover:shadow-sm">
      {/* Message content */}
      <p className="text-foreground whitespace-pre-wrap leading-relaxed">
        {message.content}
      </p>

      {/* Footer: date + actions */}
      <div className="flex items-center justify-between mt-4 pt-3 border-t border-border">
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground">{formattedDate}</span>
          {message.status === "pending" && (
            <span className="inline-flex items-center rounded-full bg-yellow-100 dark:bg-yellow-900/30 px-2 py-0.5 text-xs text-yellow-700 dark:text-yellow-400">
              ⏳
            </span>
          )}
        </div>

        <button
          onClick={handleDelete}
          disabled={isDeleting}
          className="text-xs text-muted-foreground hover:text-red-500 transition-colors disabled:opacity-50"
          aria-label={dict.common.delete}
        >
          {isDeleting ? dict.common.loading : dict.common.delete}
        </button>
      </div>
    </div>
  );
}
