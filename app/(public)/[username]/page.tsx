import { db } from "@/prisma/db";
import { notFound } from "next/navigation";
import { getLocale } from "@/lib/get-locale";
import { getDictionary } from "@/i18n/get-dictionary";
import SendMessageForm from "@/components/send-message-form";
import type { Metadata } from "next";
import { recordProfileVisit } from "@/lib/analytics";

type Props = {
  params: Promise<{ username: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { username } = await params;
  return {
    title: `@${username} - قول`,
    description: `أرسل رسالة مجهولة لـ @${username}`,
  };
}

export default async function PublicProfilePage({ params }: Props) {
  const { username } = await params;
  const locale = await getLocale();
  const dict = await getDictionary(locale);

  // Look up the user by username
  const user = await db.orm.public.User.where({ username }).first();

  if (!user) {
    notFound();
  }
  await recordProfileVisit(user.id);

  // Get count of public replies (Phase 4 — currently 0)
  const publicReplies = await db.orm.public.Message.where({
    recipientId: user.id,
    isReplyPublic: true,
  })
    .where((m) => m.replyContent.isNotNull())
    .orderBy((m) => m.createdAt.desc())
    .limit(10)
    .all();

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      {/* Profile header */}
      <div className="text-center mb-8">
        {/* Avatar */}
        <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-primary-100 dark:bg-primary-900/30 text-primary-600 dark:text-primary-400 text-3xl font-bold mb-4">
          {user.avatarUrl ? (
            <img
              src={user.avatarUrl}
              alt={user.username || ""}
              className="w-20 h-20 rounded-full object-cover"
            />
          ) : (
            user.username?.[0]?.toUpperCase() || "?"
          )}
        </div>

        <h1 className="text-2xl font-bold">@{user.username}</h1>
        {user.bio && (
          <p className="mt-2 text-muted-foreground max-w-md mx-auto">
            {user.bio}
          </p>
        )}
      </div>

      {/* Send message form */}
      <div className="bg-card border border-border rounded-2xl p-6 shadow-sm">
        <h2 className="text-lg font-semibold mb-4">
          {dict.profile.sendAnonymousMessage}
        </h2>
        <SendMessageForm dict={dict} recipientUsername={user.username!} />
      </div>

      {/* Public replies section (Phase 4) */}
      {publicReplies.length > 0 && (
        <div className="mt-8 space-y-4">
          {publicReplies.map((msg) => (
            <div
              key={msg.id}
              className="bg-card border border-border rounded-xl p-4"
            >
              <p className="text-sm text-muted-foreground mb-2 italic">
                &ldquo;{msg.content}&rdquo;
              </p>
              <p className="text-foreground">{msg.replyContent}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
