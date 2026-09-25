"use client";

import { useState, useMemo, useEffect, useRef, useCallback } from "react";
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
  const [prevMessages, setPrevMessages] = useState(messages);
  const [messageList, setMessageList] = useState<MessageData[]>(messages);
  if (messages !== prevMessages) {
    setPrevMessages(messages);
    setMessageList(messages);
  }

  const [prevSentMessages, setPrevSentMessages] = useState(sentMessages);
  const [sentList, setSentList] = useState<SentMessageData[]>(sentMessages);
  if (sentMessages !== prevSentMessages) {
    setPrevSentMessages(sentMessages);
    setSentList(sentMessages);
  }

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
  const repliedCount = messageList.filter((m) =>
    Boolean(m.replyContent),
  ).length;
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
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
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

  const tabs = useMemo(
    () => [
      {
        id: "all" as const,
        label: dict.inbox.tabAll,
        count: allCount,
        activeColor: "text-foreground",
        activeBadge:
          "bg-primary-500/10 text-primary-700 dark:text-primary-300 border-primary-500/20",
        icon: (isActive: boolean) => (
          <svg
            className={`w-4 h-4 shrink-0 transition-transform duration-200 ${
              isActive
                ? "scale-105 text-primary-600 dark:text-primary-400"
                : "text-muted-foreground group-hover:text-foreground"
            }`}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={isActive ? "2.2" : "1.8"}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <polyline points="22 12 16 12 14 15 10 15 8 12 2 12" />
            <path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z" />
          </svg>
        ),
      },
      {
        id: "sent" as const,
        label:
          dict.inbox.tabSent || (locale === "ar" ? "رسائلي المرسلة" : "Sent"),
        count: sentCount,
        activeColor: "text-sky-600 dark:text-sky-400",
        activeBadge:
          "bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/25",
        icon: (isActive: boolean) => (
          <svg
            className={`w-4 h-4 shrink-0 transition-transform duration-200 ${
              locale === "ar" ? "-scale-x-100" : ""
            } ${
              isActive
                ? "scale-105 text-sky-600 dark:text-sky-400"
                : "text-muted-foreground group-hover:text-sky-500"
            }`}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={isActive ? "2.2" : "1.8"}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M14.536 21.686a.5.5 0 0 0 .937-.024l6.5-19a.496.496 0 0 0-.635-.635l-19 6.5a.5.5 0 0 0-.024.937l7.93 3.18 3.18 7.932a.5.5 0 0 0 .112.11z" />
            <path d="m21.854 2.146-10.74 10.74" />
          </svg>
        ),
      },
      {
        id: "starred" as const,
        label: dict.inbox.tabStarred,
        count: starredCount,
        activeColor: "text-amber-600 dark:text-amber-400",
        activeBadge:
          "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/25",
        icon: (isActive: boolean) => (
          <svg
            className={`w-4 h-4 shrink-0 transition-all duration-200 ${
              isActive
                ? "scale-110 text-amber-500 fill-amber-500 drop-shadow-[0_1px_3px_rgba(245,158,11,0.3)]"
                : "text-muted-foreground group-hover:text-amber-500"
            }`}
            viewBox="0 0 24 24"
            fill={isActive ? "currentColor" : "none"}
            stroke="currentColor"
            strokeWidth={isActive ? "1.8" : "1.8"}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
          </svg>
        ),
      },
      {
        id: "public" as const,
        label:
          dict.inbox.tabPublic ||
          (locale === "ar" ? "معروضة في الملف" : "Public"),
        count: publicCount,
        activeColor: "text-emerald-600 dark:text-emerald-400",
        activeBadge:
          "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/25",
        icon: (isActive: boolean) => (
          <svg
            className={`w-4 h-4 shrink-0 transition-transform duration-200 ${
              isActive
                ? "scale-105 text-emerald-600 dark:text-emerald-400"
                : "text-muted-foreground group-hover:text-emerald-500"
            }`}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={isActive ? "2.2" : "1.8"}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <circle cx="12" cy="12" r="10" />
            <path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20" />
            <path d="M2 12h20" />
          </svg>
        ),
      },
      {
        id: "replied" as const,
        label: dict.inbox.tabReplied,
        count: repliedCount,
        activeColor: "text-primary-600 dark:text-primary-400",
        activeBadge:
          "bg-primary-500/15 text-primary-700 dark:text-primary-300 border-primary-500/25",
        icon: (isActive: boolean) => (
          <svg
            className={`w-4 h-4 shrink-0 transition-transform duration-200 ${
              isActive
                ? "scale-105 text-primary-600 dark:text-primary-400"
                : "text-muted-foreground group-hover:text-primary-500"
            }`}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={isActive ? "2.2" : "1.8"}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z" />
            <path d="m9 11 2 2 4-4" />
          </svg>
        ),
      },
      {
        id: "reported" as const,
        label: dict.inbox.tabReported,
        count: reportedCount,
        activeColor: "text-rose-600 dark:text-rose-400",
        activeBadge:
          "bg-rose-500/20 text-rose-700 dark:text-rose-300 border-rose-500/30",
        icon: (isActive: boolean) => (
          <span className="relative inline-flex items-center justify-center shrink-0">
            <svg
              className={`w-4 h-4 shrink-0 transition-transform duration-200 ${
                isActive
                  ? "scale-105 text-rose-600 dark:text-rose-400"
                  : reportedCount > 0
                    ? "text-rose-500"
                    : "text-muted-foreground group-hover:text-rose-500"
              }`}
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={isActive ? "2.2" : "1.8"}
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
              <line x1="12" y1="9" x2="12" y2="13" />
              <line x1="12" y1="17" x2="12.01" y2="17" />
            </svg>
            {reportedCount > 0 && !isActive && (
              <span className="absolute -top-1 -inset-e-1 w-2 h-2 rounded-full bg-rose-500 ring-2 ring-background animate-pulse" />
            )}
          </span>
        ),
      },
    ],
    [
      dict.inbox.tabAll,
      dict.inbox.tabStarred,
      dict.inbox.tabPublic,
      dict.inbox.tabReplied,
      dict.inbox.tabReported,
      dict.inbox.tabSent,
      locale,
      allCount,
      starredCount,
      publicCount,
      repliedCount,
      reportedCount,
      sentCount,
    ],
  );

  // Tablist desktop swipe / drag-to-scroll & wheel support
  const tabListRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [canScrollStart, setCanScrollStart] = useState(false);
  const [canScrollEnd, setCanScrollEnd] = useState(false);

  const dragInfo = useRef({
    isDown: false,
    startX: 0,
    scrollLeft: 0,
    hasDragged: false,
  });

  const updateScrollButtons = useCallback(() => {
    const container = tabListRef.current;
    if (!container) return;

    const { scrollWidth, clientWidth, scrollLeft } = container;
    const maxScroll = scrollWidth - clientWidth;
    if (maxScroll <= 2) {
      setCanScrollStart(false);
      setCanScrollEnd(false);
      return;
    }

    const absScroll = Math.abs(scrollLeft);
    setCanScrollStart(absScroll > 4);
    setCanScrollEnd(absScroll < maxScroll - 4);
  }, []);

  // Check scroll boundaries on mount, resize, tabs change
  useEffect(() => {
    const container = tabListRef.current;
    if (!container) return;

    updateScrollButtons();
    container.addEventListener("scroll", updateScrollButtons, { passive: true });
    window.addEventListener("resize", updateScrollButtons);

    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      observer = new ResizeObserver(() => updateScrollButtons());
      observer.observe(container);
    }

    return () => {
      container.removeEventListener("scroll", updateScrollButtons);
      window.removeEventListener("resize", updateScrollButtons);
      observer?.disconnect();
    };
  }, [updateScrollButtons, tabs]);

  // Mouse wheel horizontal scrolling on PC
  useEffect(() => {
    const container = tabListRef.current;
    if (!container) return;

    const handleWheel = (e: WheelEvent) => {
      if (
        container.scrollWidth > container.clientWidth &&
        Math.abs(e.deltaY) > Math.abs(e.deltaX)
      ) {
        e.preventDefault();
        const direction = locale === "ar" ? -1 : 1;
        container.scrollBy({
          left: e.deltaY * direction * 1.1,
          behavior: "auto",
        });
      }
    };

    container.addEventListener("wheel", handleWheel, { passive: false });
    return () => container.removeEventListener("wheel", handleWheel);
  }, [locale]);

  // Global mousemove and mouseup listeners for drag-to-scroll
  useEffect(() => {
    const container = tabListRef.current;
    if (!container) return;

    const handleMouseMove = (e: MouseEvent) => {
      if (!dragInfo.current.isDown) return;
      const deltaX = e.pageX - dragInfo.current.startX;
      if (Math.abs(deltaX) > 4) {
        dragInfo.current.hasDragged = true;
      }
      if (dragInfo.current.hasDragged) {
        e.preventDefault();
      }
      container.scrollLeft = dragInfo.current.scrollLeft - deltaX;
    };

    const handleMouseUp = () => {
      if (!dragInfo.current.isDown) return;
      dragInfo.current.isDown = false;
      setIsDragging(false);
      setTimeout(() => {
        dragInfo.current.hasDragged = false;
      }, 60);
    };

    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);

    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };
  }, []);

  const handleMouseDown = (e: React.MouseEvent) => {
    if (e.button !== 0) return;
    const container = tabListRef.current;
    if (!container) return;

    dragInfo.current.isDown = true;
    dragInfo.current.startX = e.pageX;
    dragInfo.current.scrollLeft = container.scrollLeft;
    dragInfo.current.hasDragged = false;
    setIsDragging(true);
  };

  const scrollTabs = (direction: "start" | "end") => {
    const container = tabListRef.current;
    if (!container) return;

    const isRtl = locale === "ar";
    const distance = 240;
    const delta =
      direction === "end"
        ? isRtl
          ? -distance
          : distance
        : isRtl
          ? distance
          : -distance;

    container.scrollBy({ left: delta, behavior: "smooth" });
  };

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
      <div className="relative group/tabs">
        {/* Start Scroll Button (Desktop) */}
        {canScrollStart && (
          <button
            type="button"
            onClick={() => scrollTabs("start")}
            aria-label={locale === "ar" ? "التمرير للبداية" : "Scroll to start"}
            className="absolute inset-y-1.5 inset-s-1.5 z-20 hidden sm:flex items-center justify-center w-8 h-[calc(100%-12px)] my-auto rounded-xl bg-card/95 hover:bg-card text-foreground shadow-sm hover:shadow-md border border-border/80 backdrop-blur-md transition-all active:scale-95 cursor-pointer"
          >
            <svg
              className="w-4 h-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              {locale === "ar" ? (
                <polyline points="9 18 15 12 9 6" />
              ) : (
                <polyline points="15 18 9 12 15 6" />
              )}
            </svg>
          </button>
        )}

        <div
          ref={tabListRef}
          role="tablist"
          aria-label={dict.inbox.title || "Filter messages"}
          onMouseDown={handleMouseDown}
          className={`flex items-center gap-1.5 p-1.5 bg-muted/60 dark:bg-muted/40 backdrop-blur-md rounded-2xl border border-border/80 shadow-2xs overflow-x-auto scrollbar-none select-none ${
            isDragging
              ? "cursor-grabbing scroll-auto"
              : "cursor-grab sm:cursor-default scroll-smooth"
          }`}
        >
          {tabs.map((tab, index) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                id={`tab-btn-${tab.id}`}
                role="tab"
                type="button"
                aria-selected={isActive}
                aria-controls="inbox-messages-panel"
                tabIndex={isActive ? 0 : -1}
                onClick={(e) => {
                  if (dragInfo.current.hasDragged) {
                    e.preventDefault();
                    e.stopPropagation();
                    return;
                  }
                  setActiveTab(tab.id);
                  e.currentTarget.scrollIntoView({
                    behavior: "smooth",
                    block: "nearest",
                    inline: "center",
                  });
                }}
                onKeyDown={(e) => {
                  const isRtl = locale === "ar";
                  let targetIndex = index;
                  if (
                    (!isRtl && e.key === "ArrowRight") ||
                    (isRtl && e.key === "ArrowLeft")
                  ) {
                    e.preventDefault();
                    targetIndex = (index + 1) % tabs.length;
                  } else if (
                    (!isRtl && e.key === "ArrowLeft") ||
                    (isRtl && e.key === "ArrowRight")
                  ) {
                    e.preventDefault();
                    targetIndex = (index - 1 + tabs.length) % tabs.length;
                  } else if (e.key === "Home") {
                    e.preventDefault();
                    targetIndex = 0;
                  } else if (e.key === "End") {
                    e.preventDefault();
                    targetIndex = tabs.length - 1;
                  } else {
                    return;
                  }
                  const targetTab = tabs[targetIndex];
                  setActiveTab(targetTab.id);
                  const targetBtn = document.getElementById(
                    `tab-btn-${targetTab.id}`,
                  );
                  if (targetBtn) {
                    targetBtn.focus();
                    targetBtn.scrollIntoView({
                      behavior: "smooth",
                      block: "nearest",
                      inline: "center",
                    });
                  }
                }}
                className={`group relative flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs sm:text-[13px] font-semibold whitespace-nowrap transition-all duration-200 select-none cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-primary-500/50 focus-visible:ring-offset-1 focus-visible:ring-offset-background active:scale-[0.98] ${
                  isActive
                    ? `bg-card ${tab.activeColor} shadow-xs border border-border/80 dark:border-border/60 font-bold`
                    : "text-muted-foreground hover:text-foreground hover:bg-card/40 border border-transparent"
                }`}
              >
                {tab.icon(isActive)}
                <span>{tab.label}</span>
                <span
                  className={`inline-flex items-center justify-center text-[10px] sm:text-[11px] font-mono tabular-nums px-2 py-0.5 rounded-full transition-colors min-w-5 ${
                    isActive
                      ? `border ${tab.activeBadge}`
                      : tab.id === "reported" && reportedCount > 0
                        ? "bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/30 font-bold"
                        : "bg-background/80 dark:bg-card/80 text-muted-foreground group-hover:text-foreground border border-border/50"
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* End Scroll Button (Desktop) */}
        {canScrollEnd && (
          <button
            type="button"
            onClick={() => scrollTabs("end")}
            aria-label={locale === "ar" ? "التمرير للنهاية" : "Scroll to end"}
            className="absolute inset-y-1.5 inset-e-1.5 z-20 hidden sm:flex items-center justify-center w-8 h-[calc(100%-12px)] my-auto rounded-xl bg-card/95 hover:bg-card text-foreground shadow-sm hover:shadow-md border border-border/80 backdrop-blur-md transition-all active:scale-95 cursor-pointer"
          >
            <svg
              className="w-4 h-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              {locale === "ar" ? (
                <polyline points="15 18 9 12 15 6" />
              ) : (
                <polyline points="9 18 15 12 9 6" />
              )}
            </svg>
          </button>
        )}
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
      <div
        id="inbox-messages-panel"
        role="tabpanel"
        aria-labelledby={`tab-btn-${activeTab}`}
      >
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
    </div>
  );
}
