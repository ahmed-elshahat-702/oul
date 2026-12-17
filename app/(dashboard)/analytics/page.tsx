import { db } from "@/prisma/db";
import { requireCompleteProfile } from "@/lib/auth-helpers";
import { getLocale } from "@/lib/get-locale";
import { getDictionary } from "@/i18n/get-dictionary";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import AnalyticsStoryButton from "@/components/analytics-story-button";
import Reveal from "@/components/motion/reveal";
import Counter from "@/components/motion/counter";
import { Badge, PageHeader } from "@/components/ui";

export async function generateMetadata(): Promise<Metadata> {
  const dict = await getDictionary(await getLocale());
  return { title: `${dict.analytics.title} - ${dict.common.appName}` };
}

function getThirtyDaysAgoDateString(): string {
  const d = new Date();
  d.setDate(d.getDate() - 30);
  return d.toISOString().slice(0, 10);
}

const iconStroke = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.7,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

function MiniStat({
  label,
  value,
  unit,
  subtext,
  icon,
  tone = "primary",
}: {
  label: string;
  value: ReactNode;
  unit?: string;
  subtext: ReactNode;
  icon: ReactNode;
  tone?: "primary" | "accent" | "success";
}) {
  const tile =
    tone === "accent"
      ? "border-accent-400/25 bg-accent-400/10 text-accent-300"
      : tone === "success"
        ? "border-success/25 bg-success/10 text-success"
        : "border-primary-500/25 bg-primary-500/10 text-primary-300";

  return (
    <div className="group relative overflow-hidden rounded-2xl border border-border/70 bg-card/70 p-4 transition-all duration-500 ease-apple hover:-translate-y-0.5 hover:border-primary-500/25 hover:shadow-oul sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <p className="text-[11px] font-medium text-muted-foreground">{label}</p>
        <span
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${tile}`}
        >
          {icon}
        </span>
      </div>
      <div className="mt-3 flex items-baseline gap-1.5">
        <span className="font-mono text-2xl font-semibold tracking-tight text-foreground">
          {value}
        </span>
        {unit && (
          <span className="text-[10px] font-medium text-muted-foreground">
            {unit}
          </span>
        )}
      </div>
      <p className="mt-1 text-[10px] leading-relaxed text-subtle-foreground">
        {subtext}
      </p>
    </div>
  );
}

export default async function AnalyticsPage() {
  const session = await requireCompleteProfile();
  const locale = (await getLocale()) as "ar" | "en";
  const dict = await getDictionary(locale);
  const isAr = locale === "ar";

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

  // Time-of-Day Slots
  const timeSlots = [
    {
      id: "night",
      shortLabel: isAr ? "الليل" : "Night",
      hours: [0, 1, 2, 3, 4, 5],
      count: 0,
      icon: (
        <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" {...iconStroke}>
          <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
        </svg>
      ),
    },
    {
      id: "morning",
      shortLabel: isAr ? "الصباح" : "Morning",
      hours: [6, 7, 8, 9, 10, 11],
      count: 0,
      icon: (
        <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" {...iconStroke}>
          <path d="M12 2v6" />
          <path d="M4.93 10.93l4.24-4.24" />
          <path d="M2 18h2M20 18h2" />
          <path d="M19.07 10.93l-4.24-4.24" />
          <path d="M22 22H2" />
          <path d="M8 22v-4a4 4 0 0 1 8 0v4" />
        </svg>
      ),
    },
    {
      id: "afternoon",
      shortLabel: isAr ? "الظهيرة" : "Afternoon",
      hours: [12, 13, 14, 15, 16, 17],
      count: 0,
      icon: (
        <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" {...iconStroke}>
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
        </svg>
      ),
    },
    {
      id: "evening",
      shortLabel: isAr ? "المساء" : "Evening",
      hours: [18, 19, 20, 21, 22, 23],
      count: 0,
      icon: (
        <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" {...iconStroke}>
          <path d="M17 18a5 5 0 0 0-10 0M12 9v4M2 18h20M20 10l2 2M2 12l2-2M12 2v2" />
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
      {/* Page header */}
      <PageHeader
        eyebrow={isAr ? "لوحة الإحصائيات" : "Analytics Dashboard"}
        title={dict.analytics.title}
        description={
          isAr
            ? "نظرة تفصيلية على تفاعل الزوار، أوقات الذروة، ونشاط الرسائل خلال آخر 30 يوماً"
            : "Comprehensive view of your visitor activity, peak hours, and message engagement over the last 30 days"
        }
        icon={
          <svg
            className="h-3 w-3"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M3 3v18h18" />
            <path d="m7 15 4-5 4 3 5-7" />
          </svg>
        }
        action={<AnalyticsStoryButton data={storyData} dict={dict} />}
      />

      {/* Hero metrics + trend */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Reveal className="lg:col-span-2">
          <div className="oul-panel relative h-full overflow-hidden p-5 sm:p-6">
            <div className="oul-noise" aria-hidden="true" />
            <div
              className="pointer-events-none absolute -top-24 -inset-e-16 h-56 w-56 rounded-full bg-primary-500/15 blur-3xl"
              aria-hidden="true"
            />

            <div className="relative flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-medium text-primary-300">
                  {isAr ? "الزيارات · 30 يوماً" : "Visitors · 30 days"}
                </p>
                <div className="mt-2 flex items-baseline gap-2">
                  <span className="font-mono text-[2.6rem] font-semibold leading-none tracking-tight text-foreground">
                    <Counter value={visits.length} locale={locale} />
                  </span>
                  <span className="text-[11px] font-medium text-muted-foreground">
                    {isAr ? "زيارة" : "visits"}
                  </span>
                </div>
                <p className="mt-2 text-[11px] text-muted-foreground">
                  {isAr
                    ? `${visitsLast14Days} زيارة خلال آخر أسبوعين`
                    : `${visitsLast14Days} visits in the last 14 days`}
                </p>
              </div>

              <Badge variant="primary" className="font-mono">
                {isAr ? "مباشر" : "Live"}
                <span className="live-dot ms-1" aria-hidden="true" />
              </Badge>
            </div>

            {/* 14-day chart */}
            <div className="relative mt-7">
              <div className="relative flex h-40 items-end gap-1.5 border-b border-border/60 pb-2 sm:h-44 sm:gap-2">
                {last14Days.map((day, index) => {
                  const heightPercent =
                    day.count > 0
                      ? Math.max(
                          10,
                          Math.round((day.count / maxDailyCount) * 100),
                        )
                      : 3;
                  const isHighest =
                    day.count === maxDailyCount && maxDailyCount > 0;

                  return (
                    <div
                      key={day.dayStr}
                      className="group/bar relative flex h-full flex-1 flex-col items-center justify-end"
                      title={`${day.count} ${
                        isAr ? "زيارة" : "visits"
                      } · ${day.shortDate}`}
                    >
                      <span className="absolute -top-6 z-10 hidden rounded-md border border-border/70 bg-elevated px-1.5 py-0.5 font-mono text-[9px] text-foreground shadow-oul-sm group-hover/bar:block">
                        {day.count}
                      </span>
                      <div
                        style={{
                          height: `${heightPercent}%`,
                          animation:
                            "oul-bar 0.9s cubic-bezier(0.16,1,0.3,1) both",
                          animationDelay: `${index * 38}ms`,
                        }}
                        className={`w-full max-w-6 origin-bottom rounded-t-sm transition-colors duration-300 ${
                          isHighest
                            ? "bg-linear-to-t from-primary-600 to-primary-300"
                            : day.count > 0
                              ? "bg-primary-500/35 group-hover/bar:bg-primary-500/60"
                              : "bg-muted"
                        }`}
                      />
                    </div>
                  );
                })}
              </div>

              <div className="mt-2 flex gap-1.5 sm:gap-2">
                {last14Days.map((day) => (
                  <div
                    key={day.dayStr}
                    className="flex flex-1 flex-col items-center gap-0.5 text-center"
                  >
                    <span
                      className={`text-[9px] ${
                        day.isToday
                          ? "font-semibold text-primary-300"
                          : "text-subtle-foreground"
                      }`}
                    >
                      {day.dayName}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </Reveal>

        {/* Secondary metrics */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
          <Reveal delay={80}>
            <MiniStat
              label={dict.analytics.uniqueSenders}
              value={<Counter value={uniqueSenders} locale={locale} />}
              unit={isAr ? "مرسل" : "senders"}
              subtext={
                isAr
                  ? `${conversionRate}% معدل تحويل الزوار`
                  : `${conversionRate}% visitor-to-sender rate`
              }
              tone="primary"
              icon={
                <svg
                  className="h-4 w-4"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                  <circle cx="9" cy="7" r="4" />
                  <path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
                </svg>
              }
            />
          </Reveal>
          <Reveal delay={140}>
            <MiniStat
              label={isAr ? "الرسائل الواردة" : "Total Messages"}
              value={<Counter value={messages.length} locale={locale} />}
              unit={isAr ? "رسالة" : "messages"}
              subtext={
                isAr
                  ? `تم الرد على ${repliedMessages} (${responseRate}%)`
                  : `${repliedMessages} replied (${responseRate}%)`
              }
              tone="accent"
              icon={
                <svg
                  className="h-4 w-4"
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
            />
          </Reveal>
          <Reveal delay={200}>
            <MiniStat
              label={dict.analytics.peakVisitHour}
              value={formatHour(peakHour)}
              subtext={
                peakSlot?.count && peakSlot.count > 0
                  ? isAr
                    ? `ذروة التفاعل: ${peakSlot.shortLabel}`
                    : `Highest traffic: ${peakSlot.shortLabel}`
                  : isAr
                    ? "في انتظار أولى الزيارات"
                    : "Awaiting first visits"
              }
              tone="success"
              icon={
                <svg
                  className="h-4 w-4"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <circle cx="12" cy="12" r="9" />
                  <polyline points="12 7 12 12 15 14" />
                </svg>
              }
            />
          </Reveal>
        </div>
      </div>

      {/* Distribution + engagement */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Reveal delay={60}>
          <div className="relative h-full overflow-hidden rounded-2xl border border-border/70 bg-card/70 p-5 sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-medium text-primary-300">
                  {isAr ? "التوقيت" : "Timing"}
                </p>
                <h2 className="mt-1 text-base font-semibold tracking-tight text-foreground">
                  {isAr ? "توزيع أوقات اليوم" : "Time of Day"}
                </h2>
              </div>
              <span className="font-mono text-[10px] text-subtle-foreground">
                00 — 24
              </span>
            </div>

            <div className="mt-6 space-y-4">
              {timeSlots.map((slot) => {
                const totalVisits = visits.length || 1;
                const percentage = Math.round((slot.count / totalVisits) * 100);
                const isPeak = slot.id === peakSlot?.id && slot.count > 0;

                return (
                  <div key={slot.id} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <div className="flex items-center gap-2">
                        <span
                          className={`flex h-6 w-6 items-center justify-center rounded-md border ${
                            isPeak
                              ? "border-primary-500/25 bg-primary-500/10 text-primary-300"
                              : "border-border/60 bg-elevated/50 text-muted-foreground"
                          }`}
                        >
                          {slot.icon}
                        </span>
                        <span
                          className={
                            isPeak
                              ? "font-semibold text-foreground"
                              : "font-medium text-muted-foreground"
                          }
                        >
                          {slot.shortLabel}
                        </span>
                        {isPeak && (
                          <span className="rounded bg-primary-500/15 px-1 font-mono text-[8px] text-primary-300">
                            {isAr ? "ذروة" : "peak"}
                          </span>
                        )}
                      </div>
                      <span className="font-mono text-[10px] text-muted-foreground">
                        {percentage}% · {slot.count}
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                      <div
                        className={`h-full rounded-full transition-all duration-700 ease-out ${
                          isPeak ? "bg-primary-400" : "bg-primary-500/30"
                        }`}
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            <p className="mt-6 border-t border-border/50 pt-3 text-[10px] text-subtle-foreground">
              {peakSlot && peakSlot.count > 0
                ? isAr
                  ? `أفضل وقت لمشاركة رابطك: ${peakSlot.shortLabel}`
                  : `Best time to share your link: ${peakSlot.shortLabel}`
                : isAr
                  ? "شارك رابطك الآن لجمع الإحصائيات الأولية"
                  : "Share your link now to build initial insights"}
            </p>
          </div>
        </Reveal>

        <Reveal delay={120}>
          <div className="relative h-full overflow-hidden rounded-2xl border border-border/70 bg-card/70 p-5 sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-medium text-primary-300">
                  {isAr ? "التفاعل" : "Engagement"}
                </p>
                <h2 className="mt-1 text-base font-semibold tracking-tight text-foreground">
                  {isAr ? "ملخص الردود" : "Replies at a glance"}
                </h2>
              </div>
              <Link
                href="/inbox"
                className="inline-flex items-center gap-1 rounded-lg border border-border/70 bg-card/60 px-2.5 py-1.5 text-[10px] font-semibold text-muted-foreground transition-colors hover:text-foreground"
              >
                {dict.nav.inbox}
                <svg
                  className="h-3 w-3 rtl:rotate-180"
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

            <div className="mt-6 flex flex-col items-center gap-6 sm:flex-row">
              {/* Donut */}
              <div className="relative flex h-32 w-32 shrink-0 items-center justify-center">
                <div
                  className="absolute inset-0 rounded-full"
                  style={{
                    background: `conic-gradient(var(--primary-500) 0deg, var(--primary-400) ${
                      responseRate * 3.6
                    }deg, var(--muted) ${responseRate * 3.6}deg, var(--muted) 360deg)`,
                    mask: "radial-gradient(circle, transparent 56%, #000 57%)",
                    WebkitMask:
                      "radial-gradient(circle, transparent 56%, #000 57%)",
                  }}
                  aria-hidden="true"
                />
                <div className="flex flex-col items-center">
                  <span className="font-mono text-2xl font-semibold text-foreground">
                    {responseRate}%
                  </span>
                  <span className="text-[9px] text-muted-foreground">
                    {isAr ? "معدل الرد" : "reply rate"}
                  </span>
                </div>
              </div>

              <div className="grid w-full grid-cols-2 gap-2.5">
                {[
                  {
                    label: isAr ? "ردود عامة" : "Public replies",
                    value: publicReplies,
                    color: "text-success",
                  },
                  {
                    label: isAr ? "رسائل مميزة" : "Starred",
                    value: starredMessages,
                    color: "text-warning",
                  },
                  {
                    label: isAr ? "مرسلون فريدون" : "Unique senders",
                    value: uniqueSenders,
                    color: "text-primary-300",
                  },
                  {
                    label: isAr ? "معدل التحويل" : "Conversion",
                    value: `${conversionRate}%`,
                    color: "text-info",
                  },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="rounded-lg border border-border/60 bg-elevated/40 px-3 py-2"
                  >
                    <p className="text-[9px] text-muted-foreground">
                      {item.label}
                    </p>
                    <p
                      className={`mt-0.5 font-mono text-base font-semibold ${item.color}`}
                    >
                      {item.value}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <p className="mt-6 border-t border-border/50 pt-3 text-[10px] leading-relaxed text-subtle-foreground">
              {isAr
                ? "كل رد تكتبه يزيد من فرص عودة الزوار إلى ملفك."
                : "Every reply you write makes visitors more likely to come back."}
            </p>
          </div>
        </Reveal>
      </div>
    </div>
  );
}
