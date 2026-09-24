import { db } from "@/prisma/db";
import { requireCompleteProfile } from "@/lib/auth-helpers";
import { getLocale } from "@/lib/get-locale";
import { getDictionary } from "@/i18n/get-dictionary";
import { getSenderTrustScore } from "@/lib/trust-score";
import ShareProfile from "@/components/share-profile";
import InboxClient, { type SortOption, type TabType } from "@/components/inbox-client";
import { headers } from "next/headers";
import type { MessageData } from "@/components/message-card";
import { fetchSentMessagesAction } from "@/actions/messages";

type InboxPageProps = {
  searchParams?: Promise<{
    q?: string;
    sort?: string;
    tab?: string;
  }>;
};

export default async function InboxPage({ searchParams }: InboxPageProps) {
  const session = await requireCompleteProfile();
  const locale = await getLocale();
  const dict = await getDictionary(locale);

  const resolvedParams = searchParams ? await searchParams : undefined;
  const initialSearch = (resolvedParams?.q || "").trim();
  const initialSort = (resolvedParams?.sort || "newest") as SortOption;
  const initialTab = (resolvedParams?.tab || "all") as TabType;

  const username = (session.user as { username?: string | null }).username!;

  // Fetch all messages for the current user, ordered newest first (excluding soft-deleted)
  const rawMessages = await db.orm.public.Message.where({
    recipientId: session.user.id,
    recipientDeleted: false,
  })
    .orderBy((m) => m.createdAt.desc())
    .all();

  // Fetch all reports on user's messages
  const messageIds = rawMessages.map((m) => m.id);
  const reports =
    messageIds.length > 0
      ? await db.orm.public.Report.where((r) => r.messageId.in(messageIds)).all()
      : [];

  const reportsByMessageId = new Map<string, Array<{ id: string; reason: string; status: string }>>();
  for (const r of reports) {
    const list = reportsByMessageId.get(r.messageId) || [];
    list.push({ id: r.id, reason: r.reason, status: r.status });
    reportsByMessageId.set(r.messageId, list);
  }

  // Calculate trust scores for unique fingerprints
  const uniqueFingerprints = [...new Set(rawMessages.map((m) => m.senderFingerprint))];
  const fingerprintTrustScores = new Map<string, number>();

  await Promise.all(
    uniqueFingerprints.map(async (fp) => {
      const score = await getSenderTrustScore(session.user.id, fp);
      fingerprintTrustScores.set(fp, score);
    })
  );

  const trustScoreMap: Record<string, number> = {};
  const messages: MessageData[] = rawMessages.map((m) => {
    const score = fingerprintTrustScores.get(m.senderFingerprint) ?? 50;
    trustScoreMap[m.id] = score;

    return {
      id: m.id,
      content: m.content,
      createdAt: m.createdAt ? new Date(m.createdAt.toString()) : new Date(),
      status: m.status,
      replyContent: m.replyContent,
      isReplyPublic: m.isReplyPublic,
      replyMediaUrl: m.replyMediaUrl,
      replyMediaType: m.replyMediaType,
      reports: reportsByMessageId.get(m.id) || [],
    };
  });

  // Build the profile link
  const headersList = await headers();
  const host = headersList.get("host") || "localhost:3000";
  const protocol = headersList.get("x-forwarded-proto") || "http";
  const profileUrl = `${protocol}://${host}/${username}`;

  // Fetch user's pinned message id
  const currentUser = await db.orm.public.User.where({ id: session.user.id }).first();
  const privacySettings =
    (currentUser?.privacySettings as Record<string, unknown> | null) || {};
  const pinnedMessageId = privacySettings.pinnedMessageId as string | undefined;

  // Fetch sent messages for outbox
  const sentMessages = await fetchSentMessagesAction();

  return (
    <div className="space-y-6">
      {/* Share link banner with multi-platform buttons */}
      <ShareProfile
        profileUrl={profileUrl}
        username={username}
        dict={dict}
      />

      {/* Inbox with status filtering tabs, search, and sorting */}
      <InboxClient
        messages={messages}
        trustScoreMap={trustScoreMap}
        sentMessages={sentMessages}
        dict={dict}
        locale={locale}
        username={username}
        pinnedMessageId={pinnedMessageId}
        initialSearch={initialSearch}
        initialSort={initialSort}
        initialTab={initialTab}
      />
    </div>
  );
}
