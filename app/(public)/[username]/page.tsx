import SendMessageForm from "@/components/send-message-form";
import CustomPromptBanner from "@/components/custom-prompt-banner";
import EmojiReactions from "@/components/emoji-reactions";
import ProfileShareBar from "@/components/profile-share-bar";
import ProfileNotFound from "@/components/profile-not-found";
import Reveal from "@/components/motion/reveal";
import { getMultipleReactionsAction } from "@/actions/reactions";
import { getDictionary } from "@/i18n/get-dictionary";
import { recordProfileVisit } from "@/lib/analytics";
import { getLocale } from "@/lib/get-locale";
import { getOptionalSession } from "@/lib/auth-helpers";
import { getUserByUsername } from "@/lib/get-user";
import { db } from "@/prisma/db";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { headers } from "next/headers";
import { Badge, EmptyState } from "@/components/ui";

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
      "bg-primary-500/10 text-primary-300 border border-primary-500/20",
    quoteBorder: "border-primary-500",
    glowColor: "from-primary-500/25 to-accent-400/10",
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
  const user = await getUserByUsername(username);
  const dict = await getDictionary(await getLocale());

  const title = dict.profile.metadataTitle.replace("{username}", username);
  const description =
    user?.bio && user.bio.trim().length > 0
      ? user.bio
      : dict.profile.metadataDescription.replace("{username}", username);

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
  const isAr = locale === "ar";

  // Look up the user by username
  const user = await getUserByUsername(username);

  if (!user) {
    return <ProfileNotFound />;
  }

  // Check if visitor is the profile owner
  const session = await getOptionalSession();
  const isOwner = Boolean(
    session?.user &&
    (session.user.id === user.id ||
      (user.username &&
        session.user.username?.toLowerCase() === user.username.toLowerCase())),
  );

  // Record profile visit only for external visitors, not the owner
  if (!isOwner) {
    await recordProfileVisit(user.id);
  }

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

  const memberSince = user.createdAt
    ? new Date(user.createdAt.toString()).toLocaleDateString(
        isAr ? "ar-EG" : "en-US",
        { month: "long", year: "numeric" },
      )
    : null;

  return (
    <div
      data-theme={userTheme !== "default" ? userTheme : undefined}
      className="relative min-h-screen w-full overflow-x-clip bg-background text-foreground transition-colors"
    >
      {/* Themed atmosphere */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-152 overflow-hidden"
        aria-hidden="true"
      >
        <div
          className={`absolute -top-44 inset-s-1/2 h-144 w-xl -translate-x-1/2 rounded-full bg-linear-to-b ${themeStyle.glowColor} opacity-40 blur-[120px]`}
        />
        <div className="absolute inset-0 oul-grid opacity-25" />
      </div>

      <main className="relative mx-auto w-full max-w-2xl px-4 py-10 sm:px-6 sm:py-16">
        {/* ── 1. Profile header ── */}
        <header className="stagger flex flex-col items-center text-center">
          {/* Avatar */}
          <div className="relative mb-5 inline-flex">
            <div
              className={`absolute -inset-5 rounded-full bg-linear-to-b ${themeStyle.glowColor} opacity-50 blur-2xl`}
              aria-hidden="true"
            />
            <div className="relative rounded-full bg-linear-to-tr from-primary-400/50 via-transparent to-accent-300/50 p-[1.5px]">
              <div className="rounded-full bg-background p-1.5">
                <div
                  className={`relative flex h-24 w-24 items-center justify-center overflow-hidden rounded-full text-3xl font-semibold ring-2 ring-border sm:h-28 sm:w-28 sm:text-4xl ${themeStyle.avatarRing}`}
                >
                  {user.avatarUrl ? (
                    <Image
                      src={user.avatarUrl}
                      alt={user.username || ""}
                      width={112}
                      height={112}
                      className="h-full w-full rounded-full object-cover"
                      referrerPolicy="no-referrer"
                      unoptimized
                      priority
                    />
                  ) : (
                    user.username?.[0]?.toUpperCase() || "?"
                  )}
                </div>
              </div>
            </div>

            {/* Presence */}
            <span
              className="absolute bottom-1.5 inset-e-1.5 flex h-6 w-6 items-center justify-center rounded-full border-2 border-background bg-success text-background"
              aria-hidden="true"
            >
              <svg
                className="h-3 w-3"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <polyline points="20 6 9 17 4 12" />
              </svg>
            </span>
          </div>

          {/* Handle */}
          <p className="text-[11px] font-medium tracking-[0.14em] text-subtle-foreground uppercase">
            {isAr ? "ملف شخصي" : "Public profile"}
          </p>
          <h1
            className="mt-2 text-[2rem] font-bold leading-tight tracking-[-0.02em] sm:text-[2.5rem]"
            dir="ltr"
          >
            @{user.username}
          </h1>

          {/* Bio */}
          {user.bio && user.bio.trim().length > 0 ? (
            <p className="mx-auto mt-3 max-w-md text-pretty text-[13px] leading-relaxed text-muted-foreground sm:text-sm">
              {user.bio}
            </p>
          ) : (
            <p className="mt-3 text-[13px] text-muted-foreground">
              {isAr
                ? "هذه مساحتي للرسائل الصريحة — اسألني أي شيء."
                : "This is my space for honest messages — ask me anything."}
            </p>
          )}

          {/* Meta row */}
          <div className="mt-4 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-[11px] text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <span className="live-dot" aria-hidden="true" />
              {dict.profile.acceptingMessages}
            </span>
            {memberSince && (
              <span className="inline-flex items-center gap-1.5">
                <span className="h-1 w-1 rounded-full bg-border-strong" />
                {isAr
                  ? `عضو منذ ${memberSince}`
                  : `Member since ${memberSince}`}
              </span>
            )}
            <span className="inline-flex items-center gap-1.5">
              <span className="h-1 w-1 rounded-full bg-border-strong" />
              {sortedReplies.length} {dict.social.publicReplies}
            </span>
          </div>

          {/* Quick actions */}
          <div className="mt-5">
            <ProfileShareBar
              profileUrl={profileUrl}
              username={user.username!}
              dict={dict}
              avatarUrl={user.avatarUrl}
            />
          </div>
        </header>

        {/* ── 2. Pinned prompt ── */}
        {activePrompt && (
          <Reveal delay={80} className="mt-8">
            <CustomPromptBanner
              promptText={activePrompt}
              titleLabel={dict.profile.customQuestionFrom}
              subtitleLabel={dict.profile.customQuestionDesc}
            />
          </Reveal>
        )}

        {/* ── 3. Composer / owner notice ── */}
        <Reveal delay={120} className="mt-8">
          {isOwner ? (
            <div className="oul-panel relative overflow-hidden p-5 sm:p-6">
              <div className="oul-noise" aria-hidden="true" />
              <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3.5">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-primary-500/25 bg-primary-500/10 text-primary-300">
                    <svg
                      className="h-5 w-5"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" />
                      <path d="M9 12l2 2 4-4" />
                    </svg>
                  </span>
                  <div className="space-y-1">
                    <h2 className="text-base font-semibold tracking-tight text-foreground">
                      {dict.profile.yourOwnProfileTitle}
                    </h2>
                    <p className="max-w-md text-[12px] leading-relaxed text-muted-foreground">
                      {dict.profile.yourOwnProfileDesc}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Link
                    href="/inbox"
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-primary-600 px-4 py-2.5 text-xs font-semibold text-white transition-all duration-200 ease-apple hover:bg-primary-500 active:scale-[0.97]"
                  >
                    <svg
                      className="h-3.5 w-3.5"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <rect width="20" height="16" x="2" y="4" rx="2" />
                      <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                    </svg>
                    <span>{dict.profile.goToInbox}</span>
                  </Link>
                  <Link
                    href="/settings"
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-border bg-card/60 px-4 py-2.5 text-xs font-medium text-foreground transition-colors hover:bg-muted/60"
                  >
                    {dict.profile.editProfile}
                  </Link>
                </div>
              </div>
            </div>
          ) : (
            <div
              id="composer"
              className="oul-panel relative overflow-hidden p-5 sm:p-6"
            >
              <div className="oul-noise" aria-hidden="true" />
              <div className="relative">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-primary-500/25 bg-primary-500/10 text-primary-300">
                      <svg
                        className="h-5 w-5"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <rect width="20" height="16" x="2" y="4" rx="2.5" />
                        <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                      </svg>
                    </span>
                    <div>
                      <p className="text-[11px] font-medium text-primary-300">
                        {dict.inbox.anonymous}
                      </p>
                      <h2 className="text-sm font-semibold tracking-tight text-foreground sm:text-base">
                        {dict.profile.sendAnonymousMessage}
                      </h2>
                    </div>
                  </div>
                  <Badge variant="success" className="shrink-0">
                    {dict.profile.anonymousEncrypted}
                  </Badge>
                </div>

                <div className="mt-5">
                  <SendMessageForm
                    dict={dict}
                    recipientUsername={user.username!}
                    activePrompt={activePrompt}
                  />
                </div>
              </div>
            </div>
          )}
        </Reveal>

        {/* ── 4. Public replies ── */}
        <section className="mt-12">
          <Reveal className="flex flex-col gap-2 border-b border-border/60 pb-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-[11px] font-medium text-primary-300">
                {dict.profile.publicRepliesSubtitle}
              </p>
              <h2 className="mt-1 flex items-center gap-2 text-lg font-semibold tracking-tight">
                {dict.social.publicReplies}
                <span
                  className={`rounded-md px-1.5 py-0.5 font-mono text-[10px] ${themeStyle.accentBadge}`}
                >
                  {sortedReplies.length}
                </span>
              </h2>
            </div>
            <p className="text-[11px] text-muted-foreground">
              {isAr
                ? "ردود شاركها صاحب الملف باختياره"
                : "Replies shared by choice"}
            </p>
          </Reveal>

          {sortedReplies.length === 0 ? (
            <Reveal delay={80} className="mt-5">
              <EmptyState
                icon={
                  <svg
                    className="h-5 w-5"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                  </svg>
                }
                title={dict.social.noPublicReplies}
                description={
                  isAr
                    ? "كن أول من يرسل رسالة مميزة لتتم مشاركتها في هذا الملف!"
                    : "Be the first to send a confession to be published here!"
                }
                action={
                  !isOwner ? (
                    <a
                      href="#composer"
                      className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-primary-300 hover:text-primary-200"
                    >
                      {dict.profile.sendAnonymousMessage}
                      <span className="rtl:rotate-180">→</span>
                    </a>
                  ) : undefined
                }
              />
            </Reveal>
          ) : (
            <div className="mt-5 space-y-4">
              {sortedReplies.map((msg, replyIndex) => {
                const isPinned = msg.id === pinnedMessageId;
                const parsed = parsePromptAndContent(msg.content);
                const formattedDate = msg.createdAt
                  ? new Date(msg.createdAt.toString()).toLocaleDateString(
                      isAr ? "ar-EG" : "en-US",
                      { month: "short", day: "numeric" },
                    )
                  : "";

                return (
                  <Reveal key={msg.id} delay={Math.min(replyIndex * 60, 300)}>
                    <article
                      className={`group relative overflow-hidden rounded-2xl border bg-card/80 backdrop-blur-sm transition-all duration-500 ease-apple hover:-translate-y-0.5 hover:shadow-oul ${
                        isPinned
                          ? "border-accent-400/35 shadow-oul"
                          : "border-border/70 hover:border-primary-500/25"
                      }`}
                    >
                      {isPinned && (
                        <span
                          className="absolute inset-y-0 inset-s-0 w-0.75 bg-linear-to-b from-accent-300 to-accent-500"
                          aria-hidden="true"
                        />
                      )}
                      <div
                        className="oul-hairline absolute inset-x-0 top-0 h-px"
                        aria-hidden="true"
                      />

                      <div className="space-y-4 p-4 sm:p-5">
                        {/* Meta */}
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            {isPinned && (
                              <Badge variant="accent" className="gap-1">
                                <svg
                                  className="h-2.5 w-2.5"
                                  viewBox="0 0 24 24"
                                  fill="none"
                                  stroke="currentColor"
                                  strokeWidth="2.2"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  aria-hidden="true"
                                >
                                  <line x1="12" y1="17" x2="12" y2="22" />
                                  <path d="M5 17h14l-1.5-4.5A2 2 0 0 1 17 10.6V6a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v4.6a2 2 0 0 1-.5 1.9L5 17Z" />
                                </svg>
                                {dict.inbox.pinned}
                              </Badge>
                            )}
                            {parsed.prompt && (
                              <span
                                className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-medium ${themeStyle.accentBadge}`}
                              >
                                {parsed.prompt}
                              </span>
                            )}
                          </div>
                          <span className="shrink-0 font-mono text-[10px] text-subtle-foreground">
                            {formattedDate}
                          </span>
                        </div>

                        {/* Anonymous quote */}
                        <div className="relative border-s-2 border-primary-500/50 ps-4">
                          <p className="text-[15px] font-medium leading-relaxed text-foreground sm:text-base">
                            {parsed.body}
                          </p>
                          <p className="mt-2.5 flex items-center gap-1.5 text-[10px] text-subtle-foreground">
                            <svg
                              className="h-3 w-3"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="1.8"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              aria-hidden="true"
                            >
                              <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
                              <circle cx="12" cy="12" r="3" />
                            </svg>
                            {dict.inbox.anonymous}
                          </p>
                        </div>

                        {/* Owner reply */}
                        {msg.replyContent && (
                          <div className="space-y-2">
                            <div className="flex items-center gap-2">
                              <span className="flex h-6 w-6 items-center justify-center rounded-full border border-primary-500/25 bg-primary-500/12 text-[9px] font-semibold text-primary-300">
                                {user.username?.[0]?.toUpperCase()}
                              </span>
                              <span
                                className="text-[11px] font-semibold text-primary-300"
                                dir="ltr"
                              >
                                @{user.username}
                              </span>
                              <span className="text-[10px] text-subtle-foreground">
                                · {dict.inbox.replied}
                              </span>
                            </div>

                            <div className="rounded-xl border border-border/60 bg-primary-500/6 p-3.5">
                              <p className="whitespace-pre-wrap text-[13px] leading-relaxed text-foreground/90">
                                {msg.replyContent}
                              </p>
                            </div>

                            {msg.replyMediaUrl && (
                              <div>
                                {msg.replyMediaType?.startsWith("video/") ? (
                                  <video
                                    controls
                                    src={msg.replyMediaUrl}
                                    className="max-h-80 w-full rounded-xl border border-border shadow-oul-sm"
                                  >
                                    <track kind="captions" />
                                  </video>
                                ) : (
                                  <audio
                                    controls
                                    src={msg.replyMediaUrl}
                                    className="h-10 w-full rounded-lg"
                                  />
                                )}
                              </div>
                            )}
                          </div>
                        )}

                        {/* Reactions */}
                        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/50 pt-3">
                          <EmojiReactions
                            messageId={msg.id}
                            initialCounts={reactionMap[msg.id]}
                          />
                        </div>
                      </div>
                    </article>
                  </Reveal>
                );
              })}
            </div>
          )}
        </section>

        {/* ── 5. Viral invitation ── */}
        {!isOwner && (
          <Reveal className="mt-12">
            <section className="oul-panel relative overflow-hidden px-6 py-10 text-center sm:px-10">
              <div className="oul-noise" aria-hidden="true" />
              <div
                className="pointer-events-none absolute -top-24 inset-s-1/2 h-48 w-48 -translate-x-1/2 rounded-full bg-primary-500/15 blur-2xl"
                aria-hidden="true"
              />
              <div className="relative mx-auto max-w-md">
                <span className="inline-flex items-center gap-2 rounded-full border border-border/70 bg-card/50 px-3 py-1 font-mono text-[10px] text-muted-foreground">
                  @{user.username}
                  <span className="h-1 w-1 rounded-full bg-border-strong" />
                  {isAr ? "قول" : "Oul"}
                </span>
                <h3 className="mt-4 text-balance text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                  {dict.profile.getYourLinkBannerTitle}
                </h3>
                <p className="mx-auto mt-2 max-w-sm text-pretty text-[12px] leading-relaxed text-muted-foreground">
                  {dict.profile.getYourLinkBannerDesc}
                </p>
                <div className="mt-6">
                  <Link
                    href="/register"
                    className="sheen inline-flex items-center justify-center gap-2 rounded-xl bg-primary-600 px-6 py-3 text-sm font-semibold text-white shadow-[0_16px_40px_-20px_rgba(124,58,237,0.8)] transition-all duration-200 ease-apple hover:bg-primary-500 active:scale-[0.98]"
                  >
                    {dict.profile.getYourLinkBtn}
                    <svg
                      className="h-4 w-4 rtl:rotate-180"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <line x1="5" y1="12" x2="19" y2="12" />
                      <polyline points="12 5 19 12 12 19" />
                    </svg>
                  </Link>
                </div>
              </div>
            </section>
          </Reveal>
        )}
      </main>
    </div>
  );
}
