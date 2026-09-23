"use client";

import { useState, useEffect } from "react";
import { addReactionAction, type ReactionCounts } from "@/actions/reactions";
import { ALLOWED_EMOJIS } from "@/lib/constants";

export default function EmojiReactions({
  messageId,
  initialCounts = {},
}: {
  messageId: string;
  initialCounts?: ReactionCounts;
}) {
  const [counts, setCounts] = useState<ReactionCounts>(initialCounts);
  const [userReactions, setUserReactions] = useState<string[]>([]);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(`oul_reactions_${messageId}`);
      if (stored) {
        setUserReactions(JSON.parse(stored));
      }
    } catch {}
  }, [messageId]);

  async function handleReact(emoji: string) {
    // Optimistic update
    setCounts((prev) => ({
      ...prev,
      [emoji]: (prev[emoji] || 0) + 1,
    }));

    if (!userReactions.includes(emoji)) {
      const next = [...userReactions, emoji];
      setUserReactions(next);
      try {
        localStorage.setItem(
          `oul_reactions_${messageId}`,
          JSON.stringify(next),
        );
      } catch {}
    }

    // Call server action
    try {
      const res = await addReactionAction(messageId, emoji);
      if (res.success && res.counts) {
        setCounts(res.counts);
      }
    } catch (err) {
      console.warn("Reaction failed:", err);
    }
  }

  return (
    <div className="flex items-center flex-wrap gap-1.5 pt-2">
      {ALLOWED_EMOJIS.map((emoji) => {
        const count = counts[emoji] || 0;
        const hasReacted = userReactions.includes(emoji);

        return (
          <button
            key={emoji}
            type="button"
            onClick={() => handleReact(emoji)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border transition-all active:scale-95 ${
              hasReacted
                ? "bg-primary-50 dark:bg-primary-950/40 border-primary-300 dark:border-primary-800 text-primary-700 dark:text-primary-300 shadow-sm"
                : "bg-background/80 hover:bg-muted border-border/80 text-foreground"
            }`}
          >
            <span className="text-sm leading-none">{emoji}</span>
            {count > 0 && (
              <span className="text-[11px] font-bold opacity-90">{count}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}
