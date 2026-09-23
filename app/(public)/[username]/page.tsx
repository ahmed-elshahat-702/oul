import SendMessageForm from "@/components/send-message-form";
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
};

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

  // Build the absolute profile link
  const headersList = await headers();
  const host = headersList.get("host") || "localhost:3000";
  const protocol = headersList.get("x-forwarded-proto") || "http";
  const profileUrl = `${protocol}://${host}/${user.username}`;

  // Get public replies
  const publicReplies = await db.orm.public.Message.where({
    recipientId: user.id,
    isReplyPublic: true,
  })
    .where((m) => m.replyContent.isNotNull())
    .orderBy((m) => m.createdAt.desc())
    .limit(20)
    .all();

  return (
    <div className="max-w-2xl mx-auto px-4 py-8 space-y-8">
      {/* Profile header */}
      <div className="text-center">
        {/* Avatar */}
        <div className="inline-flex items-center justify-center w-24 h-24 rounded-full bg-primary-100 dark:bg-primary-900/30 text-primary-600 dark:text-primary-400 text-3xl font-bold mb-4 ring-4 ring-primary-500/20 shadow-md">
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
          <p className="mt-2.5 text-muted-foreground max-w-md mx-auto leading-relaxed">
            {user.bio}
          </p>
        )}
      </div>

      {/* Send message form */}
      <div className="bg-card border border-border rounded-2xl p-6 shadow-sm">
        <h2 className="text-lg font-semibold mb-4 text-foreground flex items-center gap-2">
          <span>✉️</span>
          <span>{dict.profile.sendAnonymousMessage}</span>
        </h2>
        <SendMessageForm dict={dict} recipientUsername={user.username!} />
      </div>

      {/* Public replies section */}
      <div className="space-y-4 pt-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold flex items-center gap-2">
            <span>💬</span>
            <span>{dict.social.publicReplies}</span>
            <span className="text-xs bg-primary-100 dark:bg-primary-900/40 text-primary-700 dark:text-primary-300 font-semibold px-2 py-0.5 rounded-full">
              {publicReplies.length}
            </span>
          </h2>
        </div>

        {publicReplies.length === 0 ? (
          <div className="text-center py-10 rounded-2xl border border-dashed border-border bg-card/50">
            <p className="text-muted-foreground text-sm">
              {dict.social.noPublicReplies}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {publicReplies.map((msg) => (
              <div
                key={msg.id}
                className="bg-card border border-border rounded-2xl p-5 shadow-sm space-y-3"
              >
                {/* Original anonymous message */}
                <div className="bg-muted/40 rounded-xl p-3.5 border-s-4 border-primary-500">
                  <span className="text-xs text-muted-foreground block mb-1 font-medium">
                    {dict.inbox.anonymous}:
                  </span>
                  <p className="text-sm text-foreground whitespace-pre-wrap leading-relaxed">
                    &ldquo;{msg.content}&rdquo;
                  </p>
                </div>

                {/* Recipient's public reply */}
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
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
