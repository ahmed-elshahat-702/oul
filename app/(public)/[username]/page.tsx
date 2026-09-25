import SendMessageForm from "@/components/send-message-form";
import CustomPromptBanner from "@/components/custom-prompt-banner";
import EmojiReactions from "@/components/emoji-reactions";
import ProfileShareBar from "@/components/profile-share-bar";
import { getMultipleReactionsAction } from "@/actions/reactions";
import { getDictionary } from "@/i18n/get-dictionary";
import { recordProfileVisit } from "@/lib/analytics";
import { getLocale } from "@/lib/get-locale";
import { db } from "@/prisma/db";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { headers } from "next/headers";
import { notFound } from "next/navigation";

type Props = {
  params: Promise<{ username: string }>;
  searchParams?: Promise<{ prompt?: string }>;
};

type ThemeStyle = {
  avatarRing: string;
  accentBadge: string;
  quoteBorder: string;
  glowColor: string;
};

// These cover accents and themed highlights
const THEME_STYLES: Record<string, ThemeStyle> = {
  default: {
    avatarRing:
      "ring-primary-500/30 bg-primary-100 dark:bg-primary-900/30 text-primary-600 dark:text-primary-400",
    accentBadge:
      "bg-primary-500/10 text-primary-700 dark:text-primary-300 border border-primary-500/20",
    quoteBorder: "border-primary-500",
    glowColor: "from-primary-500/20 to-purple-600/10",
  },
  midnight: {
    avatarRing: "ring-emerald-400/40 bg-emerald-950/60 text-emerald-300",
    accentBadge:
      "bg-emerald-950/60 text-emerald-300 border border-emerald-700/60",
    quoteBorder: "border-emerald-400",
    glowColor: "from-emerald-500/20 to-teal-600/10",
  },
  sunset: {
    avatarRing: "ring-rose-400/40 bg-orange-950/60 text-rose-300",
    accentBadge: "bg-orange-950/60 text-rose-300 border border-orange-700/60",
    quoteBorder: "border-rose-400",
    glowColor: "from-rose-500/20 to-orange-600/10",
  },
  cyberpunk: {
    avatarRing: "ring-fuchsia-400/50 bg-fuchsia-950/60 text-cyan-300",
    accentBadge:
      "bg-fuchsia-950/60 text-fuchsia-300 border border-fuchsia-600/60",
    quoteBorder: "border-fuchsia-400",
    glowColor: "from-fuchsia-500/20 to-cyan-600/10",
  },
  minimal: {
    avatarRing: "ring-neutral-400/30 bg-muted text-foreground",
    accentBadge: "bg-muted text-foreground border border-border",
    quoteBorder: "border-foreground",
    glowColor: "from-neutral-500/10 to-transparent",
  },
};

function parsePromptAndContent(content: string) {
  const match = content.match(/^\[سؤال:\s*(.+?)\]\n\n([\s\S]*)$/);
  if (match) {
    return { prompt: match[1], body: match[2] };
  }
  return { prompt: null, body: content };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { username } = await params;
  const user = await db.orm.public.User.where({ username }).first();

  const title = `@${username} | أرسل لي رسالة صريحة ومجهولة - قول`;
  const description =
    user?.bio && user.bio.trim().length > 0
      ? user.bio
      : `أرسل رسالة صريحة وسرية لـ @${username} دون معرفة هويتك على منصة قول.`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "profile",
      username,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  };
}

export default async function PublicProfilePage({
  params,
  searchParams,
}: Props) {
  const { username } = await params;
  const resolvedSearchParams = searchParams ? await searchParams : undefined;
  const locale = await getLocale();
  const dict = await getDictionary(locale);

  // Look up the user by username
  const user = await db.orm.public.User.where({ username }).first();

  if (!user) {
    notFound();
  }
  await recordProfileVisit(user.id);

  // User settings, theme and active prompt
  const userSettings =
    (user.privacySettings as Record<string, unknown> | null) || {};
  const userTheme = (userSettings.theme as string) || "default";
  const themeStyle = THEME_STYLES[userTheme] || THEME_STYLES.default;

  const activePrompt =
    (resolvedSearchParams?.prompt as string | undefined)?.trim() ||
    (userSettings.activePrompt as string | undefined)?.trim();

  const pinnedMessageId = userSettings.pinnedMessageId as string | undefined;

  // Build the absolute profile link
  const headersList = await headers();
  const host = headersList.get("host") || "localhost:3000";
  const protocol = headersList.get("x-forwarded-proto") || "http";
  const profileUrl = `${protocol}://${host}/${user.username}`;

  // Get public messages and replies
  const publicReplies = await db.orm.public.Message.where({
    recipientId: user.id,
    isReplyPublic: true,
  })
    .orderBy((m) => m.createdAt.desc())
    .limit(30)
    .all();

  // Pin message ordering: bring pinned reply to the top
  const sortedReplies = [...publicReplies];
  if (pinnedMessageId) {
    const pinIdx = sortedReplies.findIndex((m) => m.id === pinnedMessageId);
    if (pinIdx > 0) {
      const [pinned] = sortedReplies.splice(pinIdx, 1);
      sortedReplies.unshift(pinned);
    }
  }

  // Fetch reactions for all visible replies
  const reactionMap = await getMultipleReactionsAction(
    sortedReplies.map((m) => m.id),
  );

  return (
    <div
      data-theme={userTheme !== "default" ? userTheme : undefined}
      className="w-full min-h-screen transition-colors bg-background text-foreground relative"
    >
      {/* Dynamic ambient header glow */}
      <div
        className={`pointer-events-none absolute top-0 inset-s-1/2 -translate-x-1/2 w-125 h-72 bg-linear-to-b ${themeStyle.glowColor} rounded-full blur-3xl -z-10`}
        aria-hidden="true"
      />

      <div className="max-w-2xl mx-auto px-4 py-8 sm:py-12 space-y-8">
        {/* ── 1. Profile Header ── */}
        <div className="text-center relative">
          {/* Avatar with animated aura ring */}
          <div className="relative inline-block mb-4">
            <div
              className="absolute -inset-1.5 rounded-full bg-linear-to-tr from-primary-500/30 to-purple-500/30 blur-md -z-10"
              aria-hidden="true"
            />
            <div
              className={`relative inline-flex items-center justify-center w-24 h-24 sm:w-28 sm:h-28 rounded-full text-3xl sm:text-4xl font-black ring-4 shadow-xl transition-transform hover:scale-105 ${themeStyle.avatarRing}`}
            >
              {user.avatarUrl ? (
                <Image
                  src={user.avatarUrl}
                  alt={user.username || ""}
                  width={112}
                  height={112}
                  className="w-full h-full rounded-full object-cover"
                  referrerPolicy="no-referrer"
                  unoptimized
                  priority
                />
              ) : (
                user.username?.[0]?.toUpperCase() || "?"
              )}
            </div>

            {/* Accepting messages pulse badge */}
            <span
              className="absolute bottom-1 inset-e-1 flex h-4 w-4"
              title={dict.profile.acceptingMessages}
            ></span>
          </div>

          {/* User Handle & Status */}
          <div className="space-y-1.5">
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight flex items-center justify-center gap-1.5">
              <span>@{user.username}</span>
            </h1>

            <div className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              <span>{dict.profile.acceptingMessages}</span>
            </div>
          </div>

          {/* User Bio */}
          {user.bio && user.bio.trim().length > 0 && (
            <p className="mt-3 max-w-md mx-auto leading-relaxed text-sm sm:text-base text-muted-foreground bg-card/60 backdrop-blur-xs p-3 rounded-2xl border border-border/60">
              {user.bio}
            </p>
          )}

          {/* Profile Quick Actions (Copy Link, Share, Story Card) */}
          <div className="mt-4">
            <ProfileShareBar
              profileUrl={profileUrl}
              username={user.username!}
              dict={dict}
              avatarUrl={user.avatarUrl}
            />
          </div>
        </div>

        {/* ── 2. Custom Prompt Banner (if active) ── */}
        {activePrompt && (
          <CustomPromptBanner
            promptText={activePrompt}
            username={user.username!}
            titleLabel={dict.profile.customQuestionFrom}
            subtitleLabel={dict.profile.customQuestionDesc}
          />
        )}

        {/* ── 3. Send Anonymous Message Form Card ── */}
        <div className="relative rounded-3xl p-6 sm:p-7 shadow-xl bg-card/90 backdrop-blur-xl border border-border/80 overflow-hidden">
          {/* Subtle top edge gradient bar */}
          <div
            className="absolute top-0 inset-x-0 h-1 bg-linear-to-r from-primary-600 via-purple-600 to-pink-600 opacity-90"
            aria-hidden="true"
          />

          <div className="flex items-center justify-between gap-3 mb-5">
            <h2 className="text-base sm:text-lg font-bold text-foreground flex items-center gap-2">
              <span>{dict.profile.sendAnonymousMessage}</span>
            </h2>
          </div>

          <SendMessageForm
            dict={dict}
            recipientUsername={user.username!}
            activePrompt={activePrompt}
          />
        </div>

        {/* ── 4. Public Replies Section ── */}
        <div className="space-y-4 pt-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 pb-1">
            <h2 className="text-lg font-bold flex items-center gap-2">
              <span>💬</span>
              <span>{dict.social.publicReplies}</span>
              <span
                className={`text-xs font-bold px-2 py-0.5 rounded-full ${themeStyle.accentBadge}`}
              >
                {sortedReplies.length}
              </span>
            </h2>
            <p className="text-xs text-muted-foreground">
              {dict.profile.publicRepliesSubtitle}
            </p>
          </div>

          {sortedReplies.length === 0 ? (
            <div className="text-center py-12 px-4 rounded-3xl border border-dashed border-border/80 bg-card/50 backdrop-blur-xs space-y-2">
              <div className="text-3xl">📭</div>
              <p className="text-foreground font-semibold text-sm">
                {dict.social.noPublicReplies}
              </p>
              <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                {locale === "ar"
                  ? "كن أول من يرسل رسالة مميزة لتتم مشاركتها في هذا الملف!"
                  : "Be the first to send a confession to be published here!"}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {sortedReplies.map((msg) => {
                const isPinned = msg.id === pinnedMessageId;
                const parsed = parsePromptAndContent(msg.content);
                const formattedDate = msg.createdAt
                  ? new Date(msg.createdAt.toString()).toLocaleDateString(
                      locale === "ar" ? "ar-EG" : "en-US",
                      { month: "short", day: "numeric" },
                    )
                  : "";

                return (
                  <div
                    key={msg.id}
                    className={`rounded-3xl p-5 sm:p-6 shadow-sm space-y-3.5 relative transition-all duration-300 bg-card border border-border/80 hover:shadow-md ${
                      isPinned
                        ? "ring-2 ring-amber-400/60 bg-linear-to-b from-amber-500/5 via-card to-card shadow-md"
                        : ""
                    }`}
                  >
                    {/* Header info bar */}
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        {isPinned && (
                          <div className="flex items-center gap-1.5 text-xs font-bold text-amber-500 bg-amber-500/15 border border-amber-500/30 px-2.5 py-0.5 rounded-full">
                            <span>📌</span>
                            <span>{dict.inbox?.pinned || "مثبتة"}</span>
                          </div>
                        )}
                        <span className="text-[11px] text-muted-foreground font-mono">
                          {formattedDate}
                        </span>
                      </div>
                    </div>

                    {/* Original anonymous message bubble */}
                    <div
                      className={`bg-muted/40 rounded-2xl p-4 border-s-4 shadow-2xs ${themeStyle.quoteBorder}`}
                    >
                      {parsed.prompt && (
                        <div
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-[11px] font-bold mb-2 ${themeStyle.accentBadge}`}
                        >
                          <span>🎯</span>
                          <span>{parsed.prompt}</span>
                        </div>
                      )}
                      <div className="flex items-center gap-1.5 text-xs font-bold text-muted-foreground mb-1.5">
                        <span>🕵️‍♂️</span>
                        <span>{dict.inbox.anonymous}</span>
                      </div>
                      <p className="text-sm sm:text-base text-foreground whitespace-pre-wrap leading-relaxed font-medium">
                        &ldquo;{parsed.body}&rdquo;
                      </p>
                    </div>

                    {/* Recipient's public reply bubble */}
                    {msg.replyContent && (
                      <div className="ps-2 sm:ps-3 space-y-2 pt-1 border-t border-border/50">
                        <div className="flex items-center gap-2">
                          <div className="w-5 h-5 rounded-full bg-primary-500/20 text-primary-600 dark:text-primary-400 flex items-center justify-center text-[10px] font-bold">
                            {user.username?.[0]?.toUpperCase()}
                          </div>
                          <span className="text-xs font-bold text-primary-600 dark:text-primary-400">
                            @{user.username}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            •
                          </span>
                          <span className="text-[11px] text-muted-foreground font-medium">
                            {dict.inbox.replied}
                          </span>
                        </div>
                        <p className="text-foreground/90 text-sm sm:text-base whitespace-pre-wrap leading-relaxed font-normal bg-primary-500/5 dark:bg-primary-500/10 p-3.5 rounded-2xl border border-primary-500/15">
                          {msg.replyContent}
                        </p>

                        {/* Audio / Video attachment if present */}
                        {msg.replyMediaUrl && (
                          <div className="pt-2">
                            {msg.replyMediaType?.startsWith("video/") ? (
                              <video
                                controls
                                src={msg.replyMediaUrl}
                                className="max-h-80 w-full rounded-2xl border border-border shadow-sm"
                              >
                                <track kind="captions" />
                              </video>
                            ) : (
                              <audio
                                controls
                                src={msg.replyMediaUrl}
                                className="w-full h-10 rounded-xl"
                              />
                            )}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Interactive Emoji Reactions */}
                    <div className="pt-1 flex items-center justify-between flex-wrap gap-2">
                      <EmojiReactions
                        messageId={msg.id}
                        initialCounts={reactionMap[msg.id]}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* ── 5. Viral Bottom Invitation Card ── */}
        <div className="relative rounded-3xl bg-linear-to-r from-primary-600/10 via-purple-600/10 to-pink-600/10 border border-primary-500/20 p-6 sm:p-8 text-center space-y-3.5 backdrop-blur-xs shadow-sm">
          <h3 className="text-lg sm:text-xl font-extrabold text-foreground">
            {dict.profile.getYourLinkBannerTitle}
          </h3>
          <p className="text-xs sm:text-sm text-muted-foreground max-w-md mx-auto leading-relaxed">
            {dict.profile.getYourLinkBannerDesc}
          </p>
          <div className="pt-2">
            <Link
              href="/register"
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-linear-to-r from-primary-600 via-purple-600 to-pink-600 hover:from-primary-700 hover:via-purple-700 hover:to-pink-700 text-white font-bold px-7 py-3 text-sm shadow-md hover:shadow-lg shadow-primary-600/25 active:scale-95 transition-all duration-200"
            >
              <span>{dict.profile.getYourLinkBtn}</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
