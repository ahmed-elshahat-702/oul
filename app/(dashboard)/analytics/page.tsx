import { db } from "@/prisma/db";
import { requireCompleteProfile } from "@/lib/auth-helpers";
import { getLocale } from "@/lib/get-locale";
import { getDictionary } from "@/i18n/get-dictionary";
import type { Metadata } from "next";

import AnalyticsStoryButton from "@/components/analytics-story-button";

export const metadata: Metadata = {
  title: "الإحصائيات - قول",
};

export default async function AnalyticsPage() {
  const session = await requireCompleteProfile();
  const locale = await getLocale();
  const dict = await getDictionary(locale);

  const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const visits = await db.orm.public.ProfileVisit.where({ recipientId: session.user.id })
    .where((visit) => visit.visitedDay.gte(since))
    .all();
  const messages = await db.orm.public.Message.where({ recipientId: session.user.id }).all();

  const hours = new Map<number, number>();
  for (const visit of visits) {
    hours.set(visit.visitedHour, (hours.get(visit.visitedHour) || 0) + 1);
  }
  const peakHour = [...hours.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
  const uniqueSenders = new Set(messages.map((message) => message.senderFingerprint)).size;

  const storyData = {
    username: (session.user as { username?: string | null }).username || "user",
    totalVisitors: visits.length,
    uniqueSenders,
    peakHour: peakHour === undefined ? "—" : `${peakHour}:00 UTC`,
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{dict.analytics.title}</h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            {locale === "ar"
              ? "إحصائيات تفاعل ونشاط حسابك خلال آخر 30 يوماً"
              : "Engagement and activity overview for the last 30 days"}
          </p>
        </div>
        <AnalyticsStoryButton data={storyData} dict={dict} />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Metric
          label={dict.analytics.profileVisitors30Days}
          value={visits.length}
        />
        <Metric
          label={dict.analytics.uniqueSenders}
          value={uniqueSenders}
        />
        <Metric
          label={dict.analytics.peakVisitHour}
          value={peakHour === undefined ? "—" : `${peakHour}:00`}
        />
      </div>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-2 text-2xl font-bold text-foreground">{value}</p>
    </div>
  );
}
