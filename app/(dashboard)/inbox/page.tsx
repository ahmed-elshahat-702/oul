import { db } from "@/prisma/db";
import { requireCompleteProfile } from "@/lib/auth-helpers";
import { getLocale } from "@/lib/get-locale";
import { getDictionary } from "@/i18n/get-dictionary";
import MessageCard from "@/components/message-card";
import { CopyButtonClient } from "@/components/copy-button";
import InboxRefreshButton from "@/components/inbox-refresh-button";
import { headers } from "next/headers";

export default async function InboxPage() {
  const session = await requireCompleteProfile();
  const locale = await getLocale();
  const dict = await getDictionary(locale);

  const username = (session.user as { username?: string | null }).username;

  // Fetch messages for the current user, excluding flagged messages
  // Ordered by newest first
  const rawMessages = await db.orm.public.Message.where({
    recipientId: session.user.id,
  })
    .where((m) => m.status.neq("flagged"))
    .orderBy((m) => m.createdAt.desc())
    .all();

  const messages = rawMessages.map((m) => ({
    id: m.id,
    content: m.content,
    createdAt: m.createdAt ? new Date(m.createdAt.toString()) : new Date(),
    status: m.status,
  }));

  // Build the profile link
  const headersList = await headers();
  const host = headersList.get("host") || "localhost:3000";
  const protocol = headersList.get("x-forwarded-proto") || "http";
  const profileLink = `${protocol}://${host}/${username}`;

  return (
    <div className="space-y-6">
      {/* Share link banner */}
      <div className="bg-primary-50 dark:bg-primary-950/30 border border-primary-200 dark:border-primary-800 rounded-xl p-4">
        <p className="text-sm font-medium text-primary-700 dark:text-primary-300 mb-2">
          {dict.inbox.shareYourLink}
        </p>
        <div className="flex items-center gap-2">
          <code
            dir="ltr"
            className="flex-1 bg-white dark:bg-zinc-900 rounded-lg px-3 py-2 text-sm border border-primary-200 dark:border-primary-800 truncate"
          >
            {profileLink}
          </code>
          <CopyButtonClient
            text={profileLink}
            label={dict.common.copyLink}
            copiedLabel={dict.common.linkCopied}
          />
        </div>
      </div>

      {/* Inbox header */}
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">{dict.inbox.title}</h1>
        <div className="flex items-center gap-3">
          <span className="text-sm text-muted-foreground">
            {messages.length} {dict.inbox.messagesCount}
          </span>
          <InboxRefreshButton
            refreshLabel={dict.common.loading === "Loading..." ? "Refresh" : "تحديث"}
            refreshedLabel={dict.common.loading === "Loading..." ? "Messages refreshed" : "تم تحديث الرسائل"}
          />
        </div>
      </div>

      {/* Messages list */}
      {messages.length === 0 ? (
        <div className="text-center py-16">
          <p className="text-lg text-muted-foreground">
            {dict.inbox.noMessages}
          </p>
          <p className="mt-2 text-sm text-muted-foreground">
            {dict.inbox.noMessagesDescription}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {messages.map((message) => (
            <MessageCard
              key={message.id}
              message={message}
              dict={dict}
              locale={locale}
            />
          ))}
        </div>
      )}
    </div>
  );
}
