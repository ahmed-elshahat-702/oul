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
        queueMicrotask(() => {
          setUserReactions(JSON.parse(stored));
        });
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
    <div className="flex items-center flex-wrap gap-1.5 select-none">
      {ALLOWED_EMOJIS.map((emoji) => {
        const count = counts[emoji] || 0;
        const hasReacted = userReactions.includes(emoji);

        return (
          <button
            key={emoji}
            type="button"
            onClick={() => handleReact(emoji)}
            aria-label={`React ${emoji}`}
            className={`group inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-all duration-200 ease-apple hover:-translate-y-0.5 active:scale-[0.97] cursor-pointer ${
              hasReacted
                ? "bg-primary-500/15 border-primary-500/40 text-primary-400 shadow-oul-sm"
                : "bg-card hover:bg-muted border-border text-muted-foreground hover:text-foreground"
            }`}
          >
            <span className="text-sm leading-none transition-transform duration-200 ease-apple group-hover:scale-110">
              {emoji}
            </span>
            {count > 0 && (
              <span className="text-[11px] font-mono font-semibold">{count}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}
