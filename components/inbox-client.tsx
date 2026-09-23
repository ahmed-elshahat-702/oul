"use client";

import { useState } from "react";
import MessageCard, { type MessageData } from "@/components/message-card";
import InboxRefreshButton from "@/components/inbox-refresh-button";
import type { Dictionary } from "@/i18n/get-dictionary";

type InboxClientProps = {
  messages: MessageData[];
  trustScoreMap: Record<string, number>;
  dict: Dictionary;
  locale: string;
  username?: string;
  pinnedMessageId?: string;
};

type TabType = "all" | "starred" | "replied" | "reported";

export default function InboxClient({
  messages,
  trustScoreMap,
  dict,
  locale,
  username,
  pinnedMessageId,
}: InboxClientProps) {
  const [activeTab, setActiveTab] = useState<TabType>("all");

  // Calculate counts
  const allCount = messages.filter((m) => m.status !== "flagged").length;
  const starredCount = messages.filter((m) => m.status === "starred").length;
  const repliedCount = messages.filter((m) => Boolean(m.replyContent)).length;
  const reportedCount = messages.filter((m) => m.status === "flagged" || (m.reports && m.reports.length > 0)).length;

  // Filter messages based on tab
  const filteredMessages = messages.filter((m) => {
    if (activeTab === "all") {
      return m.status !== "flagged";
    }
    if (activeTab === "starred") {
      return m.status === "starred";
    }
    if (activeTab === "replied") {
      return Boolean(m.replyContent);
    }
    if (activeTab === "reported") {
      return m.status === "flagged" || (m.reports && m.reports.length > 0);
    }
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Header + tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{dict.inbox.title}</h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            {allCount} {dict.inbox.messagesCount}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <InboxRefreshButton
            refreshLabel={locale === "ar" ? "تحديث" : "Refresh"}
            refreshedLabel={locale === "ar" ? "تم تحديث الرسائل" : "Refreshed"}
          />
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-1.5 p-1 bg-muted/60 rounded-xl border border-border/80 overflow-x-auto">
        <button
          type="button"
          onClick={() => setActiveTab("all")}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
            activeTab === "all"
              ? "bg-card text-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <span>{dict.inbox.tabAll}</span>
          <span className="text-[10px] bg-muted px-1.5 py-0.5 rounded-full font-mono">
            {allCount}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("starred")}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
            activeTab === "starred"
              ? "bg-card text-amber-600 dark:text-amber-400 shadow-sm"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <span>⭐ {dict.inbox.tabStarred}</span>
          <span className="text-[10px] bg-muted px-1.5 py-0.5 rounded-full font-mono">
            {starredCount}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("replied")}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
            activeTab === "replied"
              ? "bg-card text-primary-600 dark:text-primary-400 shadow-sm"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <span>💬 {dict.inbox.tabReplied}</span>
          <span className="text-[10px] bg-muted px-1.5 py-0.5 rounded-full font-mono">
            {repliedCount}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("reported")}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
            activeTab === "reported"
              ? "bg-card text-red-600 dark:text-red-400 shadow-sm"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <span>⚠️ {dict.inbox.tabReported}</span>
          {reportedCount > 0 && (
            <span className="text-[10px] bg-red-100 text-red-700 dark:bg-red-900/50 dark:text-red-300 px-1.5 py-0.5 rounded-full font-mono">
              {reportedCount}
            </span>
          )}
        </button>
      </div>

      {/* Messages list */}
      {filteredMessages.length === 0 ? (
        <div className="text-center py-16 rounded-2xl border border-dashed border-border bg-card/40">
          <p className="text-base text-muted-foreground font-medium">
            {activeTab === "starred"
              ? dict.inbox.noStarredMessages
              : activeTab === "replied"
              ? dict.inbox.noRepliedMessages
              : activeTab === "reported"
              ? dict.inbox.noFlaggedMessages
              : dict.inbox.noMessages}
          </p>
          {activeTab === "all" && (
            <p className="mt-2 text-xs text-muted-foreground">
              {dict.inbox.noMessagesDescription}
            </p>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {filteredMessages.map((message) => (
            <MessageCard
              key={message.id}
              message={message}
              trustScore={trustScoreMap[message.id] ?? 50}
              dict={dict}
              locale={locale}
              username={username}
              isPinnedInitial={message.id === pinnedMessageId}
            />
          ))}
        </div>
      )}
    </div>
  );
}
