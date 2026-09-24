import SendMessageForm from "@/components/send-message-form";
import CustomPromptBanner from "@/components/custom-prompt-banner";
import EmojiReactions from "@/components/emoji-reactions";
import { getMultipleReactionsAction } from "@/actions/reactions";
import { getDictionary } from "@/i18n/get-dictionary";
import { recordProfileVisit } from "@/lib/analytics";
import { getLocale } from "@/lib/get-locale";
import { db } from "@/prisma/db";
import type { Metadata } from "next";
import Image from "next/image";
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
};

// These now only cover things globals.css tokens can't express
// (gradient-ish ring, badge accent, quote accent border).
// Backgrounds/cards/muted/borders all come from [data-theme] in globals.css.
const THEME_STYLES: Record<string, ThemeStyle> = {
  default: {
    avatarRing:
      "ring-primary-500/20 bg-primary-100 dark:bg-primary-900/30 text-primary-600 dark:text-primary-400",
    accentBadge:
      "bg-primary-100 dark:bg-primary-900/40 text-primary-700 dark:text-primary-300",
    quoteBorder: "border-primary-500",
  },
  midnight: {
    avatarRing: "ring-emerald-400/40 bg-emerald-950/60 text-emerald-300",
    accentBadge:
      "bg-emerald-950/60 text-emerald-300 border border-emerald-700/60",
    quoteBorder: "border-emerald-400",
  },
  sunset: {
    avatarRing: "ring-rose-400/40 bg-orange-950/60 text-rose-300",
    accentBadge: "bg-orange-950/60 text-rose-300 border border-orange-700/60",
    quoteBorder: "border-rose-400",
  },
  cyberpunk: {
    avatarRing: "ring-fuchsia-400/50 bg-fuchsia-950/60 text-cyan-300",
    accentBadge:
      "bg-fuchsia-950/60 text-fuchsia-300 border border-fuchsia-600/60",
    quoteBorder: "border-fuchsia-400",
  },
  minimal: {
    avatarRing: "ring-neutral-400/30 bg-muted text-foreground",
    accentBadge: "bg-muted text-foreground border border-border",
    quoteBorder: "border-foreground",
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
      className="w-full min-h-screen transition-colors bg-background text-foreground"
    >
      <div className="max-w-2xl mx-auto px-4 py-8 space-y-8">
        {/* Profile header */}
        <div className="text-center">
          {/* Avatar */}
          <div
            className={`inline-flex items-center justify-center w-24 h-24 rounded-full text-3xl font-bold mb-4 ring-4 shadow-md transition-all ${themeStyle.avatarRing}`}
          >
            {user.avatarUrl ? (
              <Image
                src={user.avatarUrl}
                alt={user.username || ""}
                width={96}
                height={96}
                className="w-24 h-24 rounded-full object-cover"
                referrerPolicy="no-referrer"
              />
            ) : (
              user.username?.[0]?.toUpperCase() || "?"
            )}
          </div>

          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
            @{user.username}
          </h1>
          {user.bio && (
            <p className="mt-2.5 max-w-md mx-auto leading-relaxed text-muted-foreground">
              {user.bio}
            </p>
          )}
        </div>

        {/* Custom Prompt Banner (if user has active prompt or link includes ?prompt=) */}
        {activePrompt && (
          <CustomPromptBanner
            promptText={activePrompt}
            username={user.username!}
          />
        )}

        {/* Send message form */}
        <div className="border rounded-2xl p-6 shadow-sm bg-card border-border">
          <h2 className="text-lg font-semibold mb-4 text-foreground flex items-center gap-2">
            <span>✉️</span>
            <span>{dict.profile.sendAnonymousMessage}</span>
          </h2>
          <SendMessageForm
            dict={dict}
            recipientUsername={user.username!}
            activePrompt={activePrompt}
          />
        </div>

        {/* Public replies section */}
        <div className="space-y-4 pt-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold flex items-center gap-2">
              <span>💬</span>
              <span>{dict.social.publicReplies}</span>
              <span
                className={`text-xs font-semibold px-2 py-0.5 rounded-full ${themeStyle.accentBadge}`}
              >
                {sortedReplies.length}
              </span>
            </h2>
          </div>

          {sortedReplies.length === 0 ? (
            <div className="text-center py-10 rounded-2xl border border-dashed border-border bg-card/50">
              <p className="text-muted-foreground text-sm">
                {dict.social.noPublicReplies}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {sortedReplies.map((msg) => {
                const isPinned = msg.id === pinnedMessageId;
                const parsed = parsePromptAndContent(msg.content);

                return (
                  <div
                    key={msg.id}
                    className={`border rounded-2xl p-5 shadow-sm space-y-3 relative transition-all bg-card border-border ${
                      isPinned ? "ring-2 ring-amber-400/50" : ""
                    }`}
                  >
                    {/* Pinned message badge */}
                    {isPinned && (
                      <div className="flex items-center gap-1.5 text-xs font-bold text-amber-500 bg-amber-500/15 border border-amber-500/30 px-2.5 py-0.5 rounded-full w-fit">
                        <span>📌</span>
                        <span>{dict.inbox?.pinned || "مثبتة في الأعلى"}</span>
                      </div>
                    )}

                    {/* Original anonymous message */}
                    <div
                      className={`bg-muted/40 rounded-xl p-3.5 border-s-4 ${themeStyle.quoteBorder}`}
                    >
                      {parsed.prompt && (
                        <div
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[11px] font-semibold mb-1.5 ${themeStyle.accentBadge}`}
                        >
                          <span>🎯</span>
                          <span>{parsed.prompt}</span>
                        </div>
                      )}
                      <span className="text-xs block mb-1 font-medium text-muted-foreground">
                        {dict.inbox.anonymous}:
                      </span>
                      <p className="text-sm text-foreground whitespace-pre-wrap leading-relaxed">
                        &ldquo;{parsed.body}&rdquo;
                      </p>
                    </div>

                    {/* Recipient's public reply (if replied) or direct reactions */}
                    {msg.replyContent ? (
                      <div className="ps-2 space-y-2">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-semibold text-primary-600 dark:text-primary-400">
                            @{user.username}
                          </span>
                          <span className="text-xs text-muted-foreground">•</span>
                          <span className="text-xs text-muted-foreground">
                            {dict.inbox.replied}
                          </span>
                        </div>
                        <p className="text-foreground text-sm whitespace-pre-wrap leading-relaxed font-medium">
                          {msg.replyContent}
                        </p>

                        {/* Audio / Video attachment if present */}
                        {msg.replyMediaUrl && (
                          <div className="pt-2">
                            {msg.replyMediaType?.startsWith("video/") ? (
                              <video
                                controls
                                src={msg.replyMediaUrl}
                                className="max-h-80 w-full rounded-xl border border-border"
                              >
                                <track kind="captions" />
                              </video>
                            ) : (
                              <audio
                                controls
                                src={msg.replyMediaUrl}
                                className="w-full h-10"
                              />
                            )}
                          </div>
                        )}

                        {/* Interactive Emoji Reactions */}
                        <div className="pt-1">
                          <EmojiReactions
                            messageId={msg.id}
                            initialCounts={reactionMap[msg.id]}
                          />
                        </div>
                      </div>
                    ) : (
                      <div className="ps-2 pt-1">
                        {/* Interactive Emoji Reactions for public message */}
                        <EmojiReactions
                          messageId={msg.id}
                          initialCounts={reactionMap[msg.id]}
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
