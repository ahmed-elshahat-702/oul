"use client";

import { useState, useMemo, useEffect } from "react";
import MessageCard, { type MessageData } from "@/components/message-card";
import SentMessageCard from "@/components/sent-message-card";
import type { SentMessageData } from "@/actions/messages";
import InboxRefreshButton from "@/components/inbox-refresh-button";
import type { Dictionary } from "@/i18n/get-dictionary";

export type SortOption =
  | "newest"
  | "oldest"
  | "highest-trust"
  | "lowest-trust"
  | "longest"
  | "shortest";

export type TabType =
  | "all"
  | "starred"
  | "public"
  | "replied"
  | "reported"
  | "sent";

type InboxClientProps = {
  messages: MessageData[];
  trustScoreMap: Record<string, number>;
  sentMessages?: SentMessageData[];
  dict: Dictionary;
  locale: string;
  username?: string;
  pinnedMessageId?: string;
  initialSearch?: string;
  initialSort?: SortOption;
  initialTab?: TabType;
};

function normalizeSearchText(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u064B-\u065F\u0670]/g, "") // remove Arabic tashkeel / harakat
    .replace(/[أإآٱ]/g, "ا")
    .replace(/[ة]/g, "ه")
    .replace(/[ى]/g, "ي");
}

export default function InboxClient({
  messages,
  trustScoreMap,
  sentMessages = [],
  dict,
  locale,
  username,
  pinnedMessageId,
  initialSearch = "",
  initialSort = "newest",
  initialTab = "all",
}: InboxClientProps) {
  const [activeTab, setActiveTab] = useState<TabType>(initialTab);
  const [searchQuery, setSearchQuery] = useState(initialSearch);
  const [sortBy, setSortBy] = useState<SortOption>(initialSort);
  const [sentList, setSentList] = useState<SentMessageData[]>(sentMessages);
  const [messageList, setMessageList] = useState<MessageData[]>(messages);

  useEffect(() => {
    setSentList(sentMessages);
  }, [sentMessages]);

  useEffect(() => {
    setMessageList(messages);
  }, [messages]);

  // Sync URL search parameters smoothly on client
  useEffect(() => {
    if (typeof window === "undefined") return;
    const url = new URL(window.location.href);

    if (searchQuery.trim()) {
      url.searchParams.set("q", searchQuery.trim());
    } else {
      url.searchParams.delete("q");
    }

    if (sortBy !== "newest") {
      url.searchParams.set("sort", sortBy);
    } else {
      url.searchParams.delete("sort");
    }

    if (activeTab !== "all") {
      url.searchParams.set("tab", activeTab);
    } else {
      url.searchParams.delete("tab");
    }

    window.history.replaceState(null, "", url.toString());
  }, [searchQuery, sortBy, activeTab]);

  // Handlers for immediate optimistic updates
  function handleReplyDeleted(messageId: string) {
    setMessageList((prev) =>
      prev.map((m) =>
        m.id === messageId
          ? {
              ...m,
              replyContent: null,
              isReplyPublic: false,
              replyMediaUrl: null,
              replyMediaType: null,
            }
          : m,
      ),
    );
  }

  function handleReplySaved(
    messageId: string,
    replyContent: string,
    isReplyPublic: boolean,
    replyMediaUrl?: string | null,
    replyMediaType?: string | null,
  ) {
    setMessageList((prev) =>
      prev.map((m) =>
        m.id === messageId
          ? {
              ...m,
              replyContent,
              isReplyPublic,
              replyMediaUrl,
              replyMediaType,
            }
          : m,
      ),
    );
  }

  function handleMessageDeleted(messageId: string) {
    setMessageList((prev) => prev.filter((m) => m.id !== messageId));
  }

  // Calculate counts for tabs
  const allCount = messageList.filter((m) => m.status !== "flagged").length;
  const starredCount = messageList.filter((m) => m.status === "starred").length;
  const publicCount = messageList.filter(
    (m) => Boolean(m.isReplyPublic) && m.status !== "flagged",
  ).length;
  const repliedCount = messageList.filter((m) => Boolean(m.replyContent)).length;
  const reportedCount = messageList.filter(
    (m) => m.status === "flagged" || (m.reports && m.reports.length > 0),
  ).length;
  const sentCount = sentList.length;

  // Filter and sort sent messages
  const sortedAndFilteredSentMessages = useMemo(() => {
    if (activeTab !== "sent") return [];

    const trimmedQuery = searchQuery.trim();
    const filtered = trimmedQuery
      ? sentList.filter((m) => {
          const normContent = normalizeSearchText(m.content);
          const normReply = m.replyContent
            ? normalizeSearchText(m.replyContent)
            : "";
          const normRecipient = normalizeSearchText(m.recipientUsername);
          const normQuery = normalizeSearchText(trimmedQuery);
          return (
            normContent.includes(normQuery) ||
            normReply.includes(normQuery) ||
            normRecipient.includes(normQuery)
          );
        })
      : sentList;

    return [...filtered].sort((a, b) => {
      if (sortBy === "newest") {
        return (
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
      }
      if (sortBy === "oldest") {
        return (
          new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
        );
      }
      if (sortBy === "longest") {
        if (b.content.length !== a.content.length) {
          return b.content.length - a.content.length;
        }
        return (
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
      }
      if (sortBy === "shortest") {
        if (a.content.length !== b.content.length) {
          return a.content.length - b.content.length;
        }
        return (
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
      }
      return (
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
    });
  }, [sentList, activeTab, searchQuery, sortBy]);

  // Filter and sort messages
  const sortedAndFilteredMessages = useMemo(() => {
    // 1. Filter by tab
    const byTab = messageList.filter((m) => {
      if (activeTab === "all") return m.status !== "flagged";
      if (activeTab === "starred") return m.status === "starred";
      if (activeTab === "public")
        return Boolean(m.isReplyPublic) && m.status !== "flagged";
      if (activeTab === "replied") return Boolean(m.replyContent);
      if (activeTab === "reported")
        return m.status === "flagged" || (m.reports && m.reports.length > 0);
      return true;
    });

    // 2. Filter by search query (message content + reply)
    const trimmedQuery = searchQuery.trim();
    const filtered = trimmedQuery
      ? byTab.filter((m) => {
          const normContent = normalizeSearchText(m.content);
          const normReply = m.replyContent
            ? normalizeSearchText(m.replyContent)
            : "";
          const normQuery = normalizeSearchText(trimmedQuery);
          return (
            normContent.includes(normQuery) || normReply.includes(normQuery)
          );
        })
      : byTab;

    // 3. Sort messages
    return [...filtered].sort((a, b) => {
      // If default "newest" sorting, keep pinned message at the top when not searching
      if (sortBy === "newest" && pinnedMessageId && !trimmedQuery) {
        if (a.id === pinnedMessageId) return -1;
        if (b.id === pinnedMessageId) return 1;
      }

      if (sortBy === "newest") {
        return (
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
      }
      if (sortBy === "oldest") {
        return (
          new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
        );
      }
      if (sortBy === "highest-trust") {
        const scoreA = trustScoreMap[a.id] ?? 50;
        const scoreB = trustScoreMap[b.id] ?? 50;
        if (scoreB !== scoreA) return scoreB - scoreA;
        return (
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
      }
      if (sortBy === "lowest-trust") {
        const scoreA = trustScoreMap[a.id] ?? 50;
        const scoreB = trustScoreMap[b.id] ?? 50;
        if (scoreA !== scoreB) return scoreA - scoreB;
        return (
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
      }
      if (sortBy === "longest") {
        if (b.content.length !== a.content.length) {
          return b.content.length - a.content.length;
        }
        return (
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
      }
      if (sortBy === "shortest") {
        if (a.content.length !== b.content.length) {
          return a.content.length - b.content.length;
        }
        return (
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
      }
      return 0;
    });
  }, [
    messageList,
    activeTab,
    searchQuery,
    sortBy,
    pinnedMessageId,
    trustScoreMap,
  ]);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            {dict.inbox.title}
          </h1>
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
      <div className="flex items-center gap-1.5 p-1 bg-muted/60 rounded-xl border border-border/80 overflow-x-auto scrollbar-none">
        <button
          type="button"
          onClick={() => setActiveTab("all")}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
            activeTab === "all"
              ? "bg-card text-foreground shadow-xs"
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
              ? "bg-card text-amber-600 dark:text-amber-400 shadow-xs"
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
          onClick={() => setActiveTab("public")}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
            activeTab === "public"
              ? "bg-card text-emerald-600 dark:text-emerald-400 shadow-xs"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <span>🌐 {dict.inbox.tabPublic || "معروضة في الملف"}</span>
          <span className="text-[10px] bg-muted px-1.5 py-0.5 rounded-full font-mono">
            {publicCount}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("replied")}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
            activeTab === "replied"
              ? "bg-card text-primary-600 dark:text-primary-400 shadow-xs"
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
              ? "bg-card text-red-600 dark:text-red-400 shadow-xs"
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

        <button
          type="button"
          onClick={() => setActiveTab("sent")}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
            activeTab === "sent"
              ? "bg-card text-blue-600 dark:text-blue-400 shadow-xs"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <span>✉️ {dict.inbox.tabSent || (locale === "ar" ? "رسائلي المرسلة" : "Sent")}</span>
          <span className="text-[10px] bg-muted px-1.5 py-0.5 rounded-full font-mono">
            {sentCount}
          </span>
        </button>
      </div>

      {/* Search and Sort Toolbar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
        {/* Search in messages */}
        <div className="relative flex-1" role="search">
          <div className="absolute inset-y-0 inset-s-3 z-10 flex items-center pointer-events-none text-muted-foreground">
            <svg
              className="w-4 h-4"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth="2"
              stroke="currentColor"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z"
              />
            </svg>
          </div>

          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                setSearchQuery("");
              }
            }}
            placeholder={
              dict.inbox.searchPlaceholder || "Search in messages..."
            }
            aria-label={dict.inbox.searchAriaLabel || "Search messages"}
            className="w-full rounded-xl border border-input bg-card/60 backdrop-blur-xs ps-9 pe-9 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary-500/25 focus:border-primary-500 transition-colors shadow-2xs [&::-webkit-search-cancel-button]:appearance-none [&::-webkit-search-decoration]:appearance-none"
          />

          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="absolute inset-y-0 inset-e-2.5 z-10 my-auto h-5 w-5 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
              title={dict.inbox.clearSearch || "Clear search"}
              aria-label={dict.inbox.clearSearch || "Clear search"}
            >
              <svg
                className="w-3.5 h-3.5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          )}
        </div>

        {/* Sort Select */}
        <div className="relative shrink-0">
          <div className="absolute inset-y-0 inset-s-3 z-10 flex items-center pointer-events-none text-muted-foreground">
            <svg
              className="w-3.5 h-3.5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="m3 16 4 4 4-4" />
              <path d="M7 20V4" />
              <path d="m21 8-4-4-4 4" />
              <path d="M17 4v16" />
            </svg>
          </div>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            aria-label={dict.inbox.sortBy || "Sort by"}
            className="w-full sm:w-auto appearance-none rounded-xl border border-input bg-card/60 backdrop-blur-xs ps-8.5 pe-8 py-2 text-xs sm:text-sm font-medium text-foreground focus:outline-none focus:ring-2 focus:ring-primary-500/25 focus:border-primary-500 transition-colors cursor-pointer shadow-2xs"
          >
            <option value="newest">{dict.inbox.sortNewest}</option>
            <option value="oldest">{dict.inbox.sortOldest}</option>
            <option value="highest-trust">{dict.inbox.sortHighestTrust}</option>
            <option value="lowest-trust">{dict.inbox.sortLowestTrust}</option>
            <option value="longest">{dict.inbox.sortLongest}</option>
            <option value="shortest">{dict.inbox.sortShortest}</option>
          </select>

          <div className="absolute inset-y-0 inset-e-2.5 z-10 flex items-center pointer-events-none text-muted-foreground">
            <svg
              className="w-3.5 h-3.5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="m6 9 6 6 6-6" />
            </svg>
          </div>
        </div>
      </div>

      {/* Active search filter feedback badge */}
      {searchQuery.trim() && (
        <div className="flex items-center justify-between text-xs text-muted-foreground px-1 -mt-2">
          <span>
            {(activeTab === "sent"
              ? sortedAndFilteredSentMessages.length
              : sortedAndFilteredMessages.length) === 1
              ? dict.inbox.searchResultsSingular || "1 message found"
              : (dict.inbox.searchResults || "{count} messages found").replace(
                  "{count}",
                  String(
                    activeTab === "sent"
                      ? sortedAndFilteredSentMessages.length
                      : sortedAndFilteredMessages.length,
                  ),
                )}
          </span>
          <button
            type="button"
            onClick={() => setSearchQuery("")}
            className="text-primary-600 hover:text-primary-700 dark:text-primary-400 font-medium underline-offset-2 hover:underline cursor-pointer"
          >
            {dict.inbox.clearSearch || "Clear search"}
          </button>
        </div>
      )}

      {/* Messages list or Empty states */}
      {activeTab === "sent" ? (
        sortedAndFilteredSentMessages.length === 0 ? (
          searchQuery.trim() ? (
            /* Empty Search Results */
            <div className="text-center py-14 px-4 rounded-2xl border border-dashed border-border bg-card/40 space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-muted/80 flex items-center justify-center mx-auto text-muted-foreground">
                <svg
                  className="w-6 h-6"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  strokeWidth="1.5"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z"
                  />
                </svg>
              </div>
              <div>
                <p className="text-base font-semibold text-foreground">
                  {(
                    dict.inbox.noSearchResults ||
                    'No messages found matching "{query}"'
                  ).replace("{query}", searchQuery.trim())}
                </p>
                <p className="mt-1 text-xs text-muted-foreground max-w-sm mx-auto">
                  {dict.inbox.noSearchResultsDesc ||
                    "Try different keywords or clear your search query."}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium bg-primary-600 text-white hover:bg-primary-700 transition-colors shadow-xs cursor-pointer"
              >
                {dict.inbox.clearSearch || "Clear search"}
              </button>
            </div>
          ) : (
            /* Empty Sent Tab */
            <div className="text-center py-16 rounded-2xl border border-dashed border-border bg-card/40 space-y-2">
              <div className="w-12 h-12 rounded-2xl bg-muted/80 flex items-center justify-center mx-auto text-muted-foreground">
                <svg
                  className="w-6 h-6"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  strokeWidth="1.5"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M21.75 6.75v10.5a2.25 2.25 0 0 1-2.25 2.25h-15a2.25 2.25 0 0 1-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0 0 19.5 4.5h-15a2.25 2.25 0 0 0-2.25 2.25m19.5 0v.243a2.25 2.25 0 0 1-1.07 1.916l-7.5 4.615a2.25 2.25 0 0 1-2.36 0L3.32 8.91a2.25 2.25 0 0 1-1.07-1.916V6.75"
                  />
                </svg>
              </div>
              <p className="text-base text-muted-foreground font-medium">
                {dict.inbox.noSentMessages ||
                  (locale === "ar"
                    ? "لم ترسل أي رسائل مجهولة بعد ✉️"
                    : "No sent messages yet ✉️")}
              </p>
              <p className="mt-1 text-xs text-muted-foreground max-w-sm mx-auto">
                {dict.inbox.noSentMessagesDesc ||
                  (locale === "ar"
                    ? "حين ترسل رسالة مجهولة لمستخدم آخر وأنت مسجّل الدخول، ستظهر هنا."
                    : "Messages you send while signed in will appear here.")}
              </p>
            </div>
          )
        ) : (
          <div className="space-y-4">
            {sortedAndFilteredSentMessages.map((sentMsg) => (
              <SentMessageCard
                key={sentMsg.id}
                message={sentMsg}
                dict={dict}
                locale={locale}
                searchQuery={searchQuery.trim()}
                onDeleted={(id) =>
                  setSentList((prev) => prev.filter((m) => m.id !== id))
                }
              />
            ))}
          </div>
        )
      ) : sortedAndFilteredMessages.length === 0 ? (
        searchQuery.trim() ? (
          /* Empty Search Results */
          <div className="text-center py-14 px-4 rounded-2xl border border-dashed border-border bg-card/40 space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-muted/80 flex items-center justify-center mx-auto text-muted-foreground">
              <svg
                className="w-6 h-6"
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth="1.5"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z"
                />
              </svg>
            </div>
            <div>
              <p className="text-base font-semibold text-foreground">
                {(
                  dict.inbox.noSearchResults ||
                  'No messages found matching "{query}"'
                ).replace("{query}", searchQuery.trim())}
              </p>
              <p className="mt-1 text-xs text-muted-foreground max-w-sm mx-auto">
                {dict.inbox.noSearchResultsDesc ||
                  "Try different keywords or clear your search query."}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium bg-primary-600 text-white hover:bg-primary-700 transition-colors shadow-xs cursor-pointer"
            >
              {dict.inbox.clearSearch || "Clear search"}
            </button>
          </div>
        ) : (
          /* Empty Tab */
          <div className="text-center py-16 rounded-2xl border border-dashed border-border bg-card/40">
            <p className="text-base text-muted-foreground font-medium">
              {activeTab === "starred"
                ? dict.inbox.noStarredMessages
                : activeTab === "public"
                  ? dict.inbox.noPublicMessages ||
                    "لا توجد رسائل معروضة في ملفك الشخصي بعد"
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
        )
      ) : (
        <div className="space-y-4">
          {sortedAndFilteredMessages.map((message) => (
            <MessageCard
              key={message.id}
              message={message}
              trustScore={trustScoreMap[message.id] ?? 50}
              dict={dict}
              locale={locale}
              username={username}
              isPinnedInitial={message.id === pinnedMessageId}
              searchQuery={searchQuery.trim()}
              onReplyDeleted={handleReplyDeleted}
              onReplySaved={handleReplySaved}
              onMessageDeleted={handleMessageDeleted}
            />
          ))}
        </div>
      )}
    </div>
  );
}
