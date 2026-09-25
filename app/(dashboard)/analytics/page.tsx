import { db } from "@/prisma/db";
import { requireCompleteProfile } from "@/lib/auth-helpers";
import { getLocale } from "@/lib/get-locale";
import { getDictionary } from "@/i18n/get-dictionary";
import type { Metadata } from "next";
import Link from "next/link";
import AnalyticsStoryButton from "@/components/analytics-story-button";

export const metadata: Metadata = {
  title: "الإحصائيات - قول",
};

function getThirtyDaysAgoDateString(): string {
  const d = new Date();
  d.setDate(d.getDate() - 30);
  return d.toISOString().slice(0, 10);
}

export default async function AnalyticsPage() {
  const session = await requireCompleteProfile();
  const locale = (await getLocale()) as "ar" | "en";
  const dict = await getDictionary(locale);

  const username =
    (session.user as { username?: string | null }).username || "user";

  const since = getThirtyDaysAgoDateString();

  // Fetch 30-day visits
  const visits = await db.orm.public.ProfileVisit.where({
    recipientId: session.user.id,
  })
    .where((visit) => visit.visitedDay.gte(since))
    .all();

  // Fetch user messages
  const messages = await db.orm.public.Message.where({
    recipientId: session.user.id,
  }).all();

  // Peak Hour & Time-of-Day Calculation
  const hoursMap = new Map<number, number>();
  for (const visit of visits) {
    hoursMap.set(visit.visitedHour, (hoursMap.get(visit.visitedHour) || 0) + 1);
  }
  const peakHour = [...hoursMap.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];

  const uniqueSenders = new Set(
    messages.map((message) => message.senderFingerprint),
  ).size;

  const repliedMessages = messages.filter((m) =>
    Boolean(m.replyContent),
  ).length;
  const publicReplies = messages.filter((m) => Boolean(m.isReplyPublic)).length;
  const starredMessages = messages.filter((m) => m.status === "starred").length;

  const responseRate =
    messages.length > 0
      ? Math.round((repliedMessages / messages.length) * 100)
      : 0;

  const conversionRate =
    visits.length > 0
      ? Math.min(100, Math.round((uniqueSenders / visits.length) * 100))
      : 0;

  // Last 14 Days Visits Trend
  const dailyVisitsMap = new Map<string, number>();
  for (const v of visits) {
    dailyVisitsMap.set(
      v.visitedDay,
      (dailyVisitsMap.get(v.visitedDay) || 0) + 1,
    );
  }

  const last14Days = Array.from({ length: 14 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (13 - i));
    const dayStr = d.toISOString().slice(0, 10);
    const count = dailyVisitsMap.get(dayStr) || 0;
    const isToday = i === 13;
    const dayName = d.toLocaleDateString(locale === "ar" ? "ar-EG" : "en-US", {
      weekday: "narrow",
    });
    const shortDate = d.toLocaleDateString(
      locale === "ar" ? "ar-EG" : "en-US",
      {
        month: "numeric",
        day: "numeric",
      },
    );
    return { dayStr, count, dayName, shortDate, isToday };
  });

  const maxDailyCount = Math.max(...last14Days.map((d) => d.count), 1);
  const visitsLast14Days = last14Days.reduce((acc, d) => acc + d.count, 0);

  // Time-of-Day Slots (Night, Morning, Afternoon, Evening)
  const timeSlots = [
    {
      id: "night",
      label: locale === "ar" ? "الليل (12 ص - 6 ص)" : "Night (12 AM - 6 AM)",
      shortLabel: locale === "ar" ? "الليل" : "Night",
      hours: [0, 1, 2, 3, 4, 5],
      count: 0,
      icon: (
        <svg
          className="w-4 h-4"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
        </svg>
      ),
    },
    {
      id: "morning",
      label: locale === "ar" ? "الصباح (6 ص - 12 م)" : "Morning (6 AM - 12 PM)",
      shortLabel: locale === "ar" ? "الصباح" : "Morning",
      hours: [6, 7, 8, 9, 10, 11],
      count: 0,
      icon: (
        <svg
          className="w-4 h-4"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M12 2v6" />
          <path d="M4.93 10.93l4.24-4.24" />
          <path d="M2 18h2" />
          <path d="M20 18h2" />
          <path d="M19.07 10.93l-4.24-4.24" />
          <path d="M22 22H2" />
          <path d="M8 22v-4a4 4 0 0 1 8 0v4" />
        </svg>
      ),
    },
    {
      id: "afternoon",
      label:
        locale === "ar" ? "الظهيرة (12 م - 6 م)" : "Afternoon (12 PM - 6 PM)",
      shortLabel: locale === "ar" ? "الظهيرة" : "Afternoon",
      hours: [12, 13, 14, 15, 16, 17],
      count: 0,
      icon: (
        <svg
          className="w-4 h-4"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2" />
          <path d="M12 20v2" />
          <path d="m4.93 4.93 1.41 1.41" />
          <path d="m17.66 17.66 1.41 1.41" />
          <path d="M2 12h2" />
          <path d="M20 12h2" />
          <path d="m6.34 17.66-1.41 1.41" />
          <path d="m19.07 4.93-1.41 1.41" />
        </svg>
      ),
    },
    {
      id: "evening",
      label: locale === "ar" ? "المساء (6 م - 12 ص)" : "Evening (6 PM - 12 AM)",
      shortLabel: locale === "ar" ? "المساء" : "Evening",
      hours: [18, 19, 20, 21, 22, 23],
      count: 0,
      icon: (
        <svg
          className="w-4 h-4"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M17 18a5 5 0 0 0-10 0" />
          <path d="M12 9v4" />
          <path d="M2 18h20" />
          <path d="M20 10l2 2" />
          <path d="M2 12l2-2" />
          <path d="M12 2v2" />
        </svg>
      ),
    },
  ];

  for (const visit of visits) {
    const slot = timeSlots.find((s) => s.hours.includes(visit.visitedHour));
    if (slot) slot.count += 1;
  }

  const peakSlot = [...timeSlots].sort((a, b) => b.count - a.count)[0];

  function formatHour(hour?: number) {
    if (hour === undefined) return "—";
    const period =
      locale === "ar" ? (hour >= 12 ? "م" : "ص") : hour >= 12 ? "PM" : "AM";
    const h = hour % 12 || 12;
    return `${h}:00 ${period}`;
  }

  const storyData = {
    username,
    totalVisitors: visits.length,
    uniqueSenders,
    peakHour: peakHour === undefined ? "—" : `${peakHour}:00 UTC`,
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-lg bg-primary-500/10 border border-primary-500/20 text-primary-600 dark:text-primary-400 text-xs font-semibold mb-1.5">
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
              <path d="M3 3v18h18" />
              <path d="m19 9-5 5-4-4-3 3" />
            </svg>
            <span>
              {locale === "ar" ? "لوحة الإحصائيات" : "Analytics Dashboard"}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
            {dict.analytics.title}
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1 max-w-xl">
            {locale === "ar"
              ? "نظرة تفصيلية على تفاعل الزوار، أوقات الذروة، ونشاط الرسائل خلال آخر 30 يوماً"
              : "Comprehensive view of your visitor activity, peak hours, and message engagement over the last 30 days"}
          </p>
        </div>

        <AnalyticsStoryButton data={storyData} dict={dict} />
      </div>

      {/* 4 Core Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Metric 1: Visitors */}
        <div className="group relative overflow-hidden rounded-2xl border border-sky-500/20 dark:border-sky-500/15 bg-linear-to-br from-card via-card to-sky-500/5 p-5 shadow-2xs hover:shadow-xs transition-all duration-200">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-muted-foreground">
              {dict.analytics.profileVisitors30Days}
            </span>
            <div className="w-8 h-8 rounded-xl bg-sky-500/10 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0 border border-sky-500/20 group-hover:scale-110 transition-transform">
              <svg
                className="w-4 h-4"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
                <circle cx="12" cy="12" r="3" />
              </svg>
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold font-mono tracking-tight text-foreground">
              {visits.length}
            </span>
            <span className="text-xs text-muted-foreground">
              {locale === "ar" ? "زيارة" : "visits"}
            </span>
          </div>
          <p className="mt-1.5 text-[11px] text-muted-foreground/90">
            {locale === "ar"
              ? `${visitsLast14Days} زيارة خلال آخر أسبوعين`
              : `${visitsLast14Days} visits in last 14 days`}
          </p>
        </div>

        {/* Metric 2: Unique Senders */}
        <div className="group relative overflow-hidden rounded-2xl border border-purple-500/20 dark:border-purple-500/15 bg-linear-to-br from-card via-card to-purple-500/5 p-5 shadow-2xs hover:shadow-xs transition-all duration-200">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-muted-foreground">
              {dict.analytics.uniqueSenders}
            </span>
            <div className="w-8 h-8 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center shrink-0 border border-purple-500/20 group-hover:scale-110 transition-transform">
              <svg
                className="w-4 h-4"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="4" />
                <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
                <path d="M16 3.13a4 4 0 0 1 0 7.75" />
              </svg>
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold font-mono tracking-tight text-foreground">
              {uniqueSenders}
            </span>
            <span className="text-xs text-muted-foreground">
              {locale === "ar" ? "مرسل فريد" : "senders"}
            </span>
          </div>
          <p className="mt-1.5 text-[11px] text-muted-foreground/90">
            {locale === "ar"
              ? `معدل إرسال ${conversionRate}% من الزوار`
              : `${conversionRate}% visitor-to-sender rate`}
          </p>
        </div>

        {/* Metric 3: Total Messages & Reply Rate */}
        <div className="group relative overflow-hidden rounded-2xl border border-emerald-500/20 dark:border-emerald-500/15 bg-linear-to-br from-card via-card to-emerald-500/5 p-5 shadow-2xs hover:shadow-xs transition-all duration-200">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-muted-foreground">
              {locale === "ar" ? "الرسائل الواردة" : "Total Messages"}
            </span>
            <div className="w-8 h-8 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0 border border-emerald-500/20 group-hover:scale-110 transition-transform">
              <svg
                className="w-4 h-4"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
              </svg>
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold font-mono tracking-tight text-foreground">
              {messages.length}
            </span>
            <span className="text-xs text-muted-foreground">
              {locale === "ar" ? "رسالة" : "messages"}
            </span>
          </div>
          <p className="mt-1.5 text-[11px] text-muted-foreground/90">
            {locale === "ar"
              ? `تم الرد على ${repliedMessages} (${responseRate}%)`
              : `${repliedMessages} replied (${responseRate}%)`}
          </p>
        </div>

        {/* Metric 4: Peak Hour */}
        <div className="group relative overflow-hidden rounded-2xl border border-amber-500/20 dark:border-amber-500/15 bg-linear-to-br from-card via-card to-amber-500/5 p-5 shadow-2xs hover:shadow-xs transition-all duration-200">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-muted-foreground">
              {dict.analytics.peakVisitHour}
            </span>
            <div className="w-8 h-8 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0 border border-amber-500/20 group-hover:scale-110 transition-transform">
              <svg
                className="w-4 h-4"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <circle cx="12" cy="12" r="10" />
                <polyline points="12 6 12 12 16 14" />
              </svg>
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-extrabold font-mono tracking-tight text-foreground">
              {formatHour(peakHour)}
            </span>
          </div>
          <p className="mt-1.5 text-[11px] text-muted-foreground/90">
            {peakSlot?.count && peakSlot.count > 0
              ? locale === "ar"
                ? `ذروة التفاعل: ${peakSlot.shortLabel}`
                : `Highest traffic: ${peakSlot.shortLabel}`
              : locale === "ar"
                ? "في انتظار أولى الزيارات"
                : "Awaiting first visits"}
          </p>
        </div>
      </div>

      {/* Visual Analytics Sections: 14-Day Activity & Time-of-Day Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* 14-Day Activity Trend Bar Chart (Spans 2 columns on desktop) */}
        <div className="lg:col-span-2 rounded-3xl border border-border/80 bg-card p-5 sm:p-6 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 mb-1">
              <h2 className="text-base font-bold text-foreground flex items-center gap-2">
                <span>📊</span>
                <span>
                  {locale === "ar"
                    ? "نشاط الزيارات اليومية (آخر 14 يوماً)"
                    : "Daily Visit Activity (Last 14 Days)"}
                </span>
              </h2>
              <span className="text-xs font-mono font-semibold px-2 py-0.5 rounded-full bg-primary-500/10 text-primary-600 dark:text-primary-400 border border-primary-500/20">
                {visitsLast14Days} {locale === "ar" ? "زيارة" : "visits"}
              </span>
            </div>
            <p className="text-xs text-muted-foreground mb-6">
              {locale === "ar"
                ? "معدل تدفق الزوار إلى رابطك الشخصي يوماً بيوم"
                : "Day-by-day visitor flow to your profile link"}
            </p>
          </div>

          {/* Bar Chart Area */}
          <div className="pt-6">
            <div className="grid grid-cols-14 items-end gap-1.5 sm:gap-2 h-44 sm:h-48 border-b border-border/70 pb-2">
              {last14Days.map((day) => {
                const heightPercent =
                  day.count > 0
                    ? Math.max(
                        12,
                        Math.round((day.count / maxDailyCount) * 100),
                      )
                    : 4;

                const isHighest =
                  day.count === maxDailyCount && maxDailyCount > 0;

                return (
                  <div
                    key={day.dayStr}
                    className="relative group flex flex-col items-center justify-end h-full cursor-pointer"
                  >
                    {/* Hover Floating Tooltip */}
                    <div className="opacity-0 group-hover:opacity-100 pointer-events-none transition-all duration-200 absolute -top-10 left-1/2 -translate-x-1/2 z-20 px-2 py-1 rounded-md bg-foreground text-background text-[11px] font-mono whitespace-nowrap shadow-md">
                      {day.count} {locale === "ar" ? "زيارة" : "visits"} (
                      {day.shortDate})
                    </div>

                    {/* Vertical Bar */}
                    <div
                      style={{ height: `${heightPercent}%` }}
                      className={`w-full max-w-7 rounded-t-lg transition-all duration-300 ${
                        isHighest
                          ? "bg-linear-to-t from-primary-600 to-pink-500 dark:from-primary-500 dark:to-pink-400 shadow-sm shadow-primary-500/25 group-hover:brightness-110"
                          : day.count > 0
                            ? "bg-primary-500/40 dark:bg-primary-500/30 group-hover:bg-primary-500/80 transition-colors"
                            : "bg-muted/60 dark:bg-muted/40"
                      }`}
                    />
                  </div>
                );
              })}
            </div>

            {/* X-Axis Labels */}
            <div className="grid grid-cols-14 gap-1.5 sm:gap-2 mt-2">
              {last14Days.map((day) => (
                <div
                  key={day.dayStr}
                  className="flex flex-col items-center justify-center text-center"
                >
                  <span
                    className={`text-[10px] font-medium ${
                      day.isToday
                        ? "text-primary-600 dark:text-primary-400 font-bold"
                        : "text-muted-foreground"
                    }`}
                  >
                    {day.dayName}
                  </span>
                  <span className="mt-1 text-[9px] text-muted-foreground/60 hidden sm:inline font-mono">
                    {locale === "ar"
                      ? day.shortDate.split("/")[0]
                      : day.shortDate.split("/")[1]}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Time of Day Distribution Card (1 column on desktop) */}
        <div className="rounded-3xl border border-border/80 bg-card p-5 sm:p-6 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 mb-1">
              <h2 className="text-base font-bold text-foreground flex items-center gap-2">
                <span>🕒</span>
                <span>
                  {locale === "ar" ? "توزيع أوقات اليوم" : "Time of Day"}
                </span>
              </h2>
            </div>
            <p className="text-xs text-muted-foreground mb-4">
              {locale === "ar"
                ? "الفترات المفضلة لجمهورك في زيارة رابطك"
                : "When your audience visits your profile most"}
            </p>
          </div>

          {/* Time Slots List */}
          <div className="space-y-3.5 my-auto">
            {timeSlots.map((slot) => {
              const totalVisits = visits.length || 1;
              const percentage = Math.round((slot.count / totalVisits) * 100);
              const isPeak = slot.id === peakSlot?.id && slot.count > 0;

              return (
                <div key={slot.id} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span className="text-muted-foreground">{slot.icon}</span>
                      <span
                        className={`font-medium ${
                          isPeak
                            ? "text-primary-600 dark:text-primary-400 font-bold"
                            : "text-foreground"
                        }`}
                      >
                        {slot.shortLabel}
                      </span>
                      {isPeak && (
                        <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-primary-500/10 text-primary-600 dark:text-primary-400 font-bold border border-primary-500/20">
                          {locale === "ar" ? "الذروة" : "Peak"}
                        </span>
                      )}
                    </div>
                    <span className="font-mono text-muted-foreground font-semibold">
                      {percentage}% ({slot.count})
                    </span>
                  </div>

                  {/* Progress Bar */}
                  <div className="h-2 w-full rounded-full bg-muted/80 overflow-hidden">
                    <div
                      style={{ width: `${percentage}%` }}
                      className={`h-full rounded-full transition-all duration-500 ${
                        isPeak
                          ? "bg-linear-to-r from-primary-600 to-purple-500"
                          : "bg-primary-500/40"
                      }`}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-4 pt-3 border-t border-border/60 text-center">
            <span className="text-[11px] text-muted-foreground">
              {peakSlot && peakSlot.count > 0
                ? locale === "ar"
                  ? `أفضل وقت لمشاركة رابطك في الستوري: ${peakSlot.shortLabel} 🎯`
                  : `Best time to share your story card: ${peakSlot.shortLabel} 🎯`
                : locale === "ar"
                  ? "شارك رابطك الآن لجمع الإحصائيات الأولية"
                  : "Share your link now to build initial insights"}
            </span>
          </div>
        </div>
      </div>

      {/* Engagement & Performance Summary Row */}
      <div className="rounded-3xl border border-border/80 bg-card p-5 sm:p-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4 pb-4 border-b border-border/70">
          <div>
            <h2 className="text-base font-bold text-foreground flex items-center gap-2">
              <span>💬</span>
              <span>
                {locale === "ar"
                  ? "ملخص التفاعل والردود"
                  : "Engagement & Responses"}
              </span>
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              {locale === "ar"
                ? "معدل تفاعلك مع الرسائل الواردة ونشر الردود العامة"
                : "How actively you respond and share replies on your profile"}
            </p>
          </div>

          <Link
            href="/inbox"
            className="self-start sm:self-auto inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-muted/80 hover:bg-muted text-xs font-semibold text-foreground transition-colors"
          >
            <span>{dict.nav.inbox}</span>
            <svg
              className="w-3.5 h-3.5 rtl:rotate-180"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <polyline points="9 18 15 12 9 6" />
            </svg>
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="p-3.5 rounded-2xl bg-muted/40 border border-border/50">
            <span className="text-xs text-muted-foreground block">
              {locale === "ar" ? "معدل الرد" : "Reply Rate"}
            </span>
            <span className="text-xl sm:text-2xl font-bold font-mono text-primary-600 dark:text-primary-400 mt-1 block">
              {responseRate}%
            </span>
          </div>

          <div className="p-3.5 rounded-2xl bg-muted/40 border border-border/50">
            <span className="text-xs text-muted-foreground block">
              {locale === "ar" ? "ردود عامة معروضة" : "Public Replies"}
            </span>
            <span className="text-xl sm:text-2xl font-bold font-mono text-emerald-600 dark:text-emerald-400 mt-1 block">
              {publicReplies}
            </span>
          </div>

          <div className="p-3.5 rounded-2xl bg-muted/40 border border-border/50">
            <span className="text-xs text-muted-foreground block">
              {locale === "ar" ? "رسائل مميزة" : "Starred"}
            </span>
            <span className="text-xl sm:text-2xl font-bold font-mono text-amber-500 mt-1 block">
              {starredMessages}
            </span>
          </div>

          <div className="p-3.5 rounded-2xl bg-muted/40 border border-border/50">
            <span className="text-xs text-muted-foreground block">
              {locale === "ar" ? "معدل التحويل" : "Conversion"}
            </span>
            <span className="text-xl sm:text-2xl font-bold font-mono text-sky-600 dark:text-sky-400 mt-1 block">
              {conversionRate}%
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
