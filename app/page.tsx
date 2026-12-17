import Link from "next/link";
import type { CSSProperties } from "react";
import { getLocale } from "@/lib/get-locale";
import { getDictionary } from "@/i18n/get-dictionary";
import { getOptionalSession } from "@/lib/auth-helpers";
import { redirect } from "next/navigation";
import LocaleSwitcher from "@/components/ui/locale-switcher";
import { BrandMark } from "@/components/ui";
import Reveal from "@/components/motion/reveal";
import Magnetic from "@/components/motion/magnetic";
import Marquee from "@/components/motion/marquee";
import CursorGlow from "@/components/motion/cursor-glow";
import ScrollProgress from "@/components/motion/scroll-progress";
import MessageStage, {
  type DemoMessage,
} from "@/components/landing/message-stage";

/* ------------------------------------------------------------------ */
/*  Icons — bespoke, meaning-bearing, never emoji.                     */
/* ------------------------------------------------------------------ */

const iconProps = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.7,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
};

const FEATURE_ICONS = [
  // Privacy / shield
  <svg key="privacy" {...iconProps} className="h-5 w-5">
    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" />
    <path d="m9 12 2 2 4-4" />
  </svg>,
  // Story card
  <svg key="story" {...iconProps} className="h-5 w-5">
    <rect x="6" y="2" width="12" height="20" rx="3" />
    <path d="M10 6h4M10 18h4" />
    <circle cx="12" cy="12" r="2.4" />
  </svg>,
  // Clues / scan
  <svg key="clues" {...iconProps} className="h-5 w-5">
    <path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2" />
    <circle cx="12" cy="12" r="3" />
  </svg>,
  // Filter
  <svg key="filter" {...iconProps} className="h-5 w-5">
    <path d="M4 5h16l-6.4 7.2V19l-3.2 1.6v-8.4Z" />
  </svg>,
  // Pinned profile
  <svg key="profile" {...iconProps} className="h-5 w-5">
    <rect x="3" y="4" width="18" height="16" rx="3" />
    <path d="M8 9h8M8 13h5" />
    <circle cx="17.5" cy="7" r="1" fill="currentColor" stroke="none" />
  </svg>,
  // Insights
  <svg key="insights" {...iconProps} className="h-5 w-5">
    <path d="M3 20h18" />
    <path d="M6 16V9M11 16V5M16 16v-4M21 16v-7" />
  </svg>,
];

const CheckIcon = ({ className = "h-3.5 w-3.5" }: { className?: string }) => (
  <svg
    className={className}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.6"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <polyline points="20 6 9 17 4 12" />
  </svg>
);

const ArrowIcon = ({ className = "h-4 w-4" }: { className?: string }) => (
  <svg
    className={`${className} rtl:rotate-180`}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M5 12h14" />
    <path d="m12 5 7 7-7 7" />
  </svg>
);

const QuoteIcon = ({ className = "h-4 w-4" }: { className?: string }) => (
  <svg
    className={className}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M9 11H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v6c0 3-2 5-5 5" />
    <path d="M20 11h-5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v6c0 3-2 5-5 5" />
  </svg>
);

/* ------------------------------------------------------------------ */
/*  Page                                                               */
/* ------------------------------------------------------------------ */

export default async function HomePage() {
  const session = await getOptionalSession();
  const locale = await getLocale();
  const dict = await getDictionary(locale);
  const isAr = locale === "ar";
  const baseUrl = process.env.AUTH_URL || "";
  const exampleUrl = baseUrl ? `${baseUrl}/ahmed` : "oul.app/ahmed";

  // If logged in and has username, redirect to inbox
  if (
    session?.user &&
    (session.user as { username?: string | null }).username
  ) {
    redirect("/inbox");
  }

  const features = [
    {
      icon: FEATURE_ICONS[0],
      title: dict.landing.feature1Title,
      desc: dict.landing.feature1Desc,
      span: "lg:col-span-7",
      wide: true,
      tone: "primary" as const,
    },
    {
      icon: FEATURE_ICONS[1],
      title: dict.landing.feature2Title,
      desc: dict.landing.feature2Desc,
      span: "lg:col-span-5",
      wide: false,
      tone: "accent" as const,
    },
    {
      icon: FEATURE_ICONS[2],
      title: dict.landing.feature3Title,
      desc: dict.landing.feature3Desc,
      span: "lg:col-span-4",
      wide: false,
      tone: "primary" as const,
    },
    {
      icon: FEATURE_ICONS[3],
      title: dict.landing.feature4Title,
      desc: dict.landing.feature4Desc,
      span: "lg:col-span-4",
      wide: false,
      tone: "accent" as const,
    },
    {
      icon: FEATURE_ICONS[4],
      title: dict.landing.feature5Title,
      desc: dict.landing.feature5Desc,
      span: "lg:col-span-4",
      wide: false,
      tone: "primary" as const,
    },
    {
      icon: FEATURE_ICONS[5],
      title: dict.landing.feature6Title,
      desc: dict.landing.feature6Desc,
      span: "lg:col-span-12",
      wide: true,
      tone: "primary" as const,
    },
  ];

  const steps = [
    {
      n: "01",
      title: dict.landing.step1Title,
      desc: dict.landing.step1Description.replace("{url}", exampleUrl),
      code: exampleUrl,
    },
    {
      n: "02",
      title: dict.landing.step2Title,
      desc: dict.landing.step2Description,
    },
    {
      n: "03",
      title: dict.landing.step3Title,
      desc: dict.landing.step3Description,
    },
  ];

  const prompts = [
    dict.landing.promptItem1,
    dict.landing.promptItem2,
    dict.landing.promptItem3,
    dict.landing.promptItem4,
    isAr
      ? "أكثر موقف ضحكت فيه بصدق من قلبي كان..."
      : "The moment I laughed hardest with you was...",
    isAr
      ? "لو أقولك سرّي الكبير، هتسمعني للنهاية؟"
      : "If I told you my biggest secret, would you listen?",
  ];

  const demoMessages: DemoMessage[] = isAr
    ? [
        {
          text: "أكثر حاجة بحبها فيك هي طاقتك الإيجابية وطريقتك مع الناس. استمر، إنت بتلهم ناس كتير!",
          reply: "شكراً من قلبي، كلامك أسعد يومي ✨",
          clue: "Safari • iPhone • 02:41",
          time: "منذ 10 دقائق",
          trust: "ثقة 98%",
        },
        {
          text: "صراحة؟ أنت الشخص اللي الكل بيحس بالأمان معاه. لا تغيّر من نفسك أبداً.",
          reply: "هذا أكثر شيء كنت محتاج أسمعه اليوم 🤍",
          clue: "Chrome • Android • 23:05",
          time: "منذ ٣ ساعات",
          trust: "ثقة 92%",
        },
        {
          text: "سؤال محيّرني: إيه أول حاجة لاحظتها فيّ؟",
          reply: "طريقتك في الاستماع… نادرة جداً.",
          clue: "Safari • Mac • 18:12",
          time: "أمس",
          trust: "ثقة 88%",
        },
      ]
    : [
        {
          text: "The thing I love most about you is your authentic energy and the way you treat people. Keep going — you inspire more people than you know.",
          reply: "This honestly made my whole day ✨",
          clue: "Safari • iPhone • 02:41",
          time: "10 minutes ago",
          trust: "98% trusted",
        },
        {
          text: "Honestly? You're the person everyone feels safe around. Never change that.",
          reply: "That is exactly what I needed to hear today 🤍",
          clue: "Chrome • Android • 23:05",
          time: "3 hours ago",
          trust: "92% trusted",
        },
        {
          text: "A question I can't stop thinking about: what was the first thing you noticed about me?",
          reply: "The way you listen. It's rare.",
          clue: "Safari • Mac • 18:12",
          time: "Yesterday",
          trust: "88% trusted",
        },
      ];

  const stats = isAr
    ? [
        { value: "0", label: "تسجيل مطلوب للمرسل" },
        { value: "9:16", label: "أبعاد بطاقة الستوري" },
        { value: "60s", label: "لإنشاء رابطك الخاص" },
        { value: "24/7", label: "حماية ومراقبة ذكية" },
      ]
    : [
        { value: "0", label: "signup required to send" },
        { value: "9:16", label: "story-card ratio" },
        { value: "60s", label: "to claim your link" },
        { value: "24/7", label: "smart abuse protection" },
      ];

  const navLinks = isAr
    ? [
        { href: "#features", label: "المميزات" },
        { href: "#how", label: "كيف يعمل" },
        { href: "#stories", label: "بطاقات الستوري" },
      ]
    : [
        { href: "#features", label: "Features" },
        { href: "#how", label: "How it works" },
        { href: "#stories", label: "Story cards" },
      ];

  return (
    <div className="relative flex min-h-screen flex-1 flex-col overflow-x-clip bg-background text-foreground">
      <ScrollProgress />

      {/* Ambient atmosphere */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-256 overflow-hidden"
        aria-hidden="true"
      >
        <div className="oul-aurora" />
        <div className="absolute inset-0 oul-grid opacity-[0.55]" />
        <div className="absolute inset-x-0 top-0 h-168 bg-linear-to-b from-primary-950/35 via-background/0 to-background" />
      </div>

      {/* ── Header ── */}
      <header className="sticky top-0 z-40 border-b border-border/50 bg-background/70 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <Link
            href="/"
            className="group -my-1 flex select-none items-center gap-2.5 py-1"
            title={dict.common.appName}
          >
            <span className="transition-transform duration-300 ease-apple group-hover:scale-105 group-active:scale-95">
              <BrandMark size="md" label={dict.common.appName} />
            </span>
            <span className="text-xl font-bold tracking-tight">
              {dict.common.appName}
            </span>
          </Link>

          <nav
            className="hidden items-center gap-1 md:flex"
            aria-label={isAr ? "التنقل الرئيسي" : "Main navigation"}
          >
            {navLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="link-draw inline-flex min-h-11 items-center rounded-lg px-3 py-2.5 text-[13px] font-medium text-muted-foreground transition-colors duration-200 hover:text-foreground"
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2.5">
            <LocaleSwitcher currentLocale={locale} />
            <Link
              href="/login"
              className="hidden rounded-xl px-3 py-2 text-[13px] font-medium text-muted-foreground transition-colors hover:bg-muted/60 hover:text-foreground sm:inline-flex"
            >
              {dict.nav.login}
            </Link>
            <Link
              href="/register"
              className="sheen inline-flex items-center gap-1.5 rounded-xl bg-primary-600 px-4 py-2 text-[13px] font-semibold text-white shadow-oul-sm transition-all duration-200 ease-apple hover:bg-primary-500 active:scale-[0.97]"
            >
              <span>{dict.nav.register}</span>
              <ArrowIcon className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </header>

      <main className="relative flex-1">
        {/* ── 1. Hero ── */}
        <section className="relative">
          <CursorGlow />
          <div className="mx-auto grid max-w-6xl items-center gap-14 px-4 pb-16 pt-14 sm:px-6 sm:pb-24 sm:pt-20 lg:grid-cols-[1.04fr_0.96fr] lg:gap-10 lg:pb-28 lg:pt-24">
            {/* Copy */}
            <div className="stagger relative z-10 text-center lg:text-start">
              <div className="inline-flex items-center gap-2 rounded-full border border-border/70 bg-card/60 px-3 py-1.5 text-[11px] font-medium text-muted-foreground backdrop-blur-sm">
                <span className="live-dot" aria-hidden="true" />
                <span>{dict.landing.heroBadge}</span>
              </div>

              <h1
                className={`mt-6 text-balance text-[clamp(2.5rem,6vw,4.35rem)] font-bold leading-[1.04] ${
                  isAr ? "" : "tracking-[-0.035em]"
                }`}
              >
                <span className="block">{dict.landing.heroTitlePrefix}</span>
                <span className="relative mt-1 inline-block">
                  <span className="oul-gradient-text">
                    {dict.landing.heroTitleHighlight}
                  </span>
                  <svg
                    className="absolute -bottom-1 inset-x-0 h-3 w-full text-primary-400/50"
                    viewBox="0 0 320 12"
                    fill="none"
                    preserveAspectRatio="none"
                    aria-hidden="true"
                    style={
                      {
                        "--dash": 340,
                      } as CSSProperties
                    }
                  >
                    <path
                      d="M3 9C64 3 126 3 188 7c44 3 88 3 129-2"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeDasharray="340"
                      style={{
                        animation:
                          "oul-draw 1.6s cubic-bezier(0.16,1,0.3,1) 0.5s both",
                      }}
                    />
                  </svg>
                </span>
              </h1>

              <p className="mx-auto mt-7 max-w-xl text-pretty text-[15px] leading-relaxed text-muted-foreground sm:text-base lg:mx-0">
                {dict.landing.heroDescription}
              </p>

              <div className="mt-8 flex flex-col items-stretch justify-center gap-3 sm:flex-row lg:justify-start">
                <Magnetic strength={8}>
                  <Link
                    href="/register"
                    className="sheen group inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary-600 px-6 py-3.5 text-[15px] font-semibold text-white shadow-[0_1px_0_rgba(255,255,255,0.18)_inset,0_18px_50px_-20px_rgba(124,58,237,0.75)] transition-all duration-200 ease-apple hover:bg-primary-500 active:scale-[0.98] sm:w-auto"
                  >
                    <span>{dict.landing.getStarted}</span>
                    <ArrowIcon className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5" />
                  </Link>
                </Magnetic>
                <Link
                  href="/login"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-border bg-card/50 px-6 py-3.5 text-[15px] font-medium text-foreground transition-all duration-200 ease-apple hover:border-border-strong hover:bg-muted/60 active:scale-[0.98] sm:w-auto"
                >
                  {dict.landing.loginInstead}
                </Link>
              </div>

              <ul className="mt-8 flex flex-wrap items-center justify-center gap-x-5 gap-y-2.5 text-[12px] font-medium text-muted-foreground lg:justify-start">
                {[
                  dict.landing.badgeSecure,
                  dict.landing.badgeStoryCards,
                  dict.landing.badgeSmartClues,
                ].map((badge) => (
                  <li key={badge} className="flex items-center gap-1.5">
                    <span className="text-success">
                      <CheckIcon className="h-3.5 w-3.5" />
                    </span>
                    <span>{badge}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Interactive demo */}
            <div className="relative z-10 mt-6 lg:mt-0">
              <MessageStage
                messages={demoMessages}
                locale={locale}
                labels={{
                  anonymous: isAr ? "رسالة مجهولة" : "Anonymous message",
                  publicReply: isAr ? "رد منشور" : "Public reply",
                  clue: isAr ? "تلميح آمن" : "Safe clue",
                  next: isAr ? "رسالة أخرى" : "Another message",
                  stage: isAr
                    ? "معاينة تفاعلية لرسالة مجهولة"
                    : "Interactive anonymous message preview",
                }}
              />
            </div>
          </div>

          {/* Facts strip */}
          <div className="border-y border-border/60 bg-card/20">
            <div className="mx-auto grid max-w-6xl grid-cols-2 divide-border/60 px-4 sm:px-6 md:grid-cols-4 md:divide-x rtl:md:divide-x-reverse">
              {stats.map((stat, index) => (
                <Reveal
                  key={stat.label}
                  delay={index * 80}
                  className="flex flex-col gap-1 px-2 py-5 text-center md:px-6 md:text-start"
                >
                  <span className="font-mono text-2xl font-semibold tracking-tight text-foreground">
                    {stat.value}
                  </span>
                  <span className="text-[11px] leading-relaxed text-muted-foreground">
                    {stat.label}
                  </span>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* ── 2. Features ── */}
        <section
          id="features"
          className="relative mx-auto max-w-6xl scroll-mt-24 px-4 py-20 sm:px-6 sm:py-28"
        >
          <div className="mb-10 grid items-end gap-5 sm:mb-14 lg:grid-cols-[1.1fr_0.9fr]">
            <Reveal>
              <p className="text-[13px] font-medium text-primary-300">
                {dict.landing.featuresBadge}
              </p>
              <h2 className="mt-3 max-w-xl text-balance text-[clamp(1.9rem,4vw,2.85rem)] font-bold leading-tight tracking-[-0.02em]">
                {dict.landing.featuresTitle}
              </h2>
            </Reveal>
            <Reveal delay={120}>
              <p className="max-w-lg text-pretty text-sm leading-relaxed text-muted-foreground lg:pb-1.5">
                {dict.landing.featuresSubtitle}
              </p>
            </Reveal>
          </div>

          <div className="grid gap-3.5 sm:gap-4 lg:grid-cols-12">
            {features.map((feature, index) => (
              <Reveal
                key={feature.title}
                delay={index * 70}
                className={feature.span}
              >
                <article className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-border/70 bg-card p-5 transition-all duration-500 ease-apple hover:-translate-y-0.5 hover:border-primary-500/35 hover:shadow-oul sm:p-6">
                  <div
                    className={`pointer-events-none absolute -top-24 ${
                      index % 2 === 0 ? "-inset-s-16" : "-inset-e-16"
                    } h-48 w-48 rounded-full opacity-0 blur-3xl transition-opacity duration-700 group-hover:opacity-100 ${
                      feature.tone === "accent"
                        ? "bg-accent-400/12"
                        : "bg-primary-500/14"
                    }`}
                    aria-hidden="true"
                  />

                  <div className="relative flex items-start justify-between gap-4">
                    <span
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition-transform duration-500 ease-apple group-hover:-rotate-6 ${
                        feature.tone === "accent"
                          ? "border-accent-400/25 bg-accent-400/10 text-accent-300"
                          : "border-primary-500/25 bg-primary-500/10 text-primary-300"
                      }`}
                    >
                      {feature.icon}
                    </span>
                    <span className="font-mono text-[10px] text-subtle-foreground/70">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                  </div>

                  <h3 className="relative mt-4 text-base font-semibold tracking-tight text-foreground">
                    {feature.title}
                  </h3>
                  <p className="relative mt-2 max-w-md text-[13px] leading-relaxed text-muted-foreground">
                    {feature.desc}
                  </p>

                  {/* Contextual mini-visuals — product, not decoration */}
                  {index === 0 && (
                    <div className="relative mt-5 space-y-2">
                      {[
                        [
                          isAr ? "لا حساب مطلوب للمرسل" : "No sender account",
                          isAr ? "0 كلمة مرور" : "0 passwords",
                        ],
                        [
                          isAr
                            ? "بصمة مشفّرة يومياً"
                            : "Daily-rotated fingerprint",
                          isAr ? "HMAC" : "HMAC",
                        ],
                        [
                          isAr ? "لا يتم تخزين IP" : "Raw IP never stored",
                          isAr ? "100%" : "100%",
                        ],
                      ].map(([label, value]) => (
                        <div
                          key={label}
                          className="flex items-center justify-between rounded-lg border border-border/60 bg-elevated/40 px-3 py-2"
                        >
                          <span className="flex items-center gap-2 text-[11px] font-medium text-foreground/85">
                            <span className="text-success">
                              <CheckIcon className="h-3 w-3" />
                            </span>
                            {label}
                          </span>
                          <span className="font-mono text-[10px] text-muted-foreground">
                            {value}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  {index === 1 && (
                    <div className="relative mt-5 flex justify-end">
                      <div
                        className="relative aspect-9/16 w-24 overflow-hidden rounded-xl border border-white/10 p-3 shadow-oul"
                        style={{
                          background:
                            "radial-gradient(120% 80% at 20% 0%, #4c1d95 0%, #1c0c33 52%, #0b0612 100%)",
                        }}
                      >
                        <span className="mx-auto flex h-7 w-7 items-center justify-center rounded-full bg-white/15 font-mono text-[10px] font-bold text-white">
                          A
                        </span>
                        <p className="mt-3 text-center text-[7px] leading-relaxed text-white/85">
                          {isAr
                            ? "صارحني بسرّك… بدون ما أعرف مين إنت"
                            : "Tell me your secret... anonymously"}
                        </p>
                        <span className="absolute inset-x-2 bottom-2 rounded-full bg-white/15 py-1 text-center text-[6px] font-semibold text-white/90">
                          {isAr ? "اسحب للأعلى" : "Swipe up"}
                        </span>
                      </div>
                    </div>
                  )}

                  {index === 5 && (
                    <div className="relative mt-5 grid gap-3 rounded-xl border border-border/60 bg-elevated/30 p-3.5 sm:grid-cols-[1.2fr_0.8fr]">
                      <div className="flex h-20 items-end gap-1.5">
                        {[32, 48, 26, 62, 44, 78, 56, 88, 70, 96, 74, 58].map(
                          (height, barIndex) => (
                            <span
                              key={barIndex}
                              className="flex-1 rounded-sm bg-linear-to-t from-primary-600/40 to-primary-400"
                              style={{ height: `${height}%` }}
                            />
                          ),
                        )}
                      </div>
                      <div className="grid grid-cols-2 gap-2 sm:grid-cols-1">
                        {[
                          [isAr ? "زيارات" : "Visits", "1,284"],
                          [isAr ? "ذروة" : "Peak", "11 PM"],
                        ].map(([label, value]) => (
                          <div
                            key={label}
                            className="rounded-lg border border-border/60 bg-card/60 px-2.5 py-1.5"
                          >
                            <p className="text-[9px] text-muted-foreground">
                              {label}
                            </p>
                            <p className="font-mono text-sm font-semibold text-foreground">
                              {value}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </article>
              </Reveal>
            ))}
          </div>
        </section>

        {/* ── 3. How it works ── */}
        <section
          id="how"
          className="relative scroll-mt-24 border-t border-border/60"
        >
          <div className="mx-auto grid max-w-6xl gap-10 px-4 py-20 sm:px-6 sm:py-28 lg:grid-cols-[0.82fr_1.18fr] lg:gap-16">
            <div className="lg:sticky lg:top-28 lg:self-start">
              <Reveal>
                <p className="text-[13px] font-medium text-primary-300">
                  {dict.landing.howItWorksBadge}
                </p>
                <h2 className="mt-3 text-[clamp(2rem,4.5vw,3.1rem)] font-bold leading-[1.08] tracking-tight">
                  {dict.landing.howItWorks}
                </h2>
                <p className="mt-4 max-w-md text-pretty text-sm leading-relaxed text-muted-foreground">
                  {dict.landing.howItWorksSubtitle}
                </p>
                <Link
                  href="/register"
                  className="link-draw mt-6 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-primary-300 transition-colors hover:text-primary-200"
                >
                  {dict.landing.ctaButton}
                  <ArrowIcon className="h-3.5 w-3.5" />
                </Link>
              </Reveal>

              <Reveal delay={150} className="mt-12 hidden lg:block">
                <div className="oul-panel relative overflow-hidden p-5">
                  <div className="oul-noise" aria-hidden="true" />
                  <p className="relative text-[10px] font-medium text-muted-foreground">
                    {isAr ? "رابطك الشخصي" : "Your public link"}
                  </p>
                  <p
                    className="relative mt-1 truncate font-mono text-sm font-semibold text-foreground"
                    dir="ltr"
                  >
                    {exampleUrl}
                  </p>
                  <div className="relative mt-4 flex items-center gap-2">
                    <span className="live-dot" aria-hidden="true" />
                    <span className="text-[11px] text-muted-foreground">
                      {isAr ? "جاهز لاستقبال الرسائل" : "Ready for messages"}
                    </span>
                  </div>
                </div>
              </Reveal>
            </div>

            <ol className="relative border-s border-border/70 ps-6 sm:ps-9">
              {steps.map((step, index) => (
                <Reveal
                  as="li"
                  key={step.n}
                  delay={index * 110}
                  className="group relative pb-10 last:pb-0"
                >
                  <span
                    className="absolute inset-s-[-2.1rem] top-0 flex h-8 w-8 items-center justify-center rounded-lg border border-border/80 bg-card font-mono text-[10px] font-semibold text-primary-300 transition-colors duration-300 group-hover:border-primary-500/40 sm:inset-s-[-3.05rem]"
                    aria-hidden="true"
                  >
                    {step.n}
                  </span>
                  <h3 className="text-lg font-semibold tracking-tight text-foreground">
                    {step.title}
                  </h3>
                  <p className="mt-2 max-w-lg text-pretty text-[13px] leading-relaxed text-muted-foreground sm:text-sm">
                    {step.desc}
                  </p>
                  {step.code && (
                    <div
                      className="mt-4 inline-flex max-w-full items-center gap-2 rounded-lg border border-border/60 bg-elevated/50 px-3 py-2 font-mono text-[11px] text-muted-foreground"
                      dir="ltr"
                    >
                      <span className="text-primary-300">↳</span>
                      <span className="truncate">{step.code}</span>
                    </div>
                  )}
                </Reveal>
              ))}
            </ol>
          </div>
        </section>

        {/* ── 4. Story cards ── */}
        <section
          id="stories"
          className="relative scroll-mt-24 overflow-hidden border-t border-border/60"
        >
          <div className="mx-auto grid max-w-6xl items-center gap-14 px-4 py-20 sm:px-6 sm:py-28 lg:grid-cols-2 lg:gap-20">
            <Reveal className="order-2 lg:order-1">
              <p className="text-[13px] font-medium text-accent-300">
                {isAr ? "بطاقات الستوري" : "Story cards"}
              </p>
              <h2 className="mt-3 text-balance text-[clamp(1.9rem,4vw,2.9rem)] font-bold leading-tight tracking-[-0.02em]">
                {dict.landing.feature2Title}
              </h2>
              <p className="mt-4 max-w-lg text-pretty text-sm leading-relaxed text-muted-foreground">
                {dict.landing.feature2Desc}
              </p>

              <ul className="mt-7 space-y-3">
                {[
                  isAr
                    ? "تصدير بجودة HD جاهز للنشر فوراً"
                    : "HD export, ready to post instantly",
                  isAr
                    ? "أبعاد 9:16 مثالية لإنستغرام وسناب شات"
                    : "9:16 sizing tuned for Instagram & Snapchat",
                  isAr
                    ? "هوية قول على كل بطاقة تشاركها"
                    : "A distinct Oul signature on every card",
                ].map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-2.5 text-[13px] text-foreground/85"
                  >
                    <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-success/15 text-success">
                      <CheckIcon className="h-2.5 w-2.5" />
                    </span>
                    <span className="leading-relaxed">{item}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-8">
                <Link
                  href="/register"
                  className="sheen inline-flex items-center gap-2 rounded-xl bg-primary-600 px-5 py-3 text-sm font-semibold text-white transition-all duration-200 ease-apple hover:bg-primary-500 active:scale-[0.98]"
                >
                  {dict.landing.ctaButton}
                  <ArrowIcon className="h-4 w-4" />
                </Link>
              </div>
            </Reveal>

            <Reveal delay={120} className="order-1 lg:order-2">
              <div className="relative mx-auto w-full max-w-sm">
                <div
                  className="absolute inset-0 -z-10 rounded-full bg-primary-500/20 blur-[90px]"
                  aria-hidden="true"
                />
                <div className="relative mx-auto aspect-9/16 w-[16rem] -rotate-3 overflow-hidden rounded-4xl border border-white/12 p-6 shadow-[0_50px_120px_-40px_rgba(0,0,0,0.9)] sm:w-[18rem]">
                  <div
                    className="absolute inset-0"
                    style={{
                      background:
                        "radial-gradient(120% 80% at 20% 0%, #5b21b6 0%, #2a1050 42%, #0d0618 100%)",
                    }}
                    aria-hidden="true"
                  />
                  <div className="oul-noise" aria-hidden="true" />

                  <div className="relative flex h-full flex-col">
                    <div className="flex items-center justify-between">
                      <span className="rounded-full border border-white/15 bg-white/10 px-2.5 py-1 font-mono text-[9px] font-semibold text-white/80">
                        9:16 · HD
                      </span>
                      <span className="font-mono text-[9px] text-white/50">
                        oul
                      </span>
                    </div>

                    <div className="mt-8 flex flex-col items-center text-center">
                      <span className="flex h-14 w-14 items-center justify-center rounded-full border border-white/25 bg-white/15 font-mono text-lg font-bold text-white shadow-inner">
                        A
                      </span>
                      <span className="mt-2.5 font-mono text-[11px] font-semibold text-white/90">
                        @ahmed_oul
                      </span>
                    </div>

                    <div className="mt-7 rounded-2xl border border-white/15 bg-white/10 p-3.5 backdrop-blur-sm">
                      <p className="text-center text-[11px] leading-relaxed text-white/90">
                        {isAr
                          ? "«صارحني برسالة سرّية… بدون ما أعرف مين إنت»"
                          : "“Send me a secret confession... without me knowing who you are.”"}
                      </p>
                    </div>

                    <div className="mt-auto space-y-2.5">
                      {[
                        ["❤️", isAr ? "14 تفاعل" : "14 reactions"],
                        ["🔥", isAr ? "8 تفاعلات" : "8 reactions"],
                      ].map(([emoji, label]) => (
                        <div
                          key={label}
                          className="flex items-center justify-between rounded-full border border-white/10 bg-white/10 px-3 py-1.5"
                        >
                          <span className="text-[11px]">{emoji}</span>
                          <span className="font-mono text-[8px] text-white/70">
                            {label}
                          </span>
                        </div>
                      ))}
                      <div className="flex items-center justify-between pt-1">
                        <span className="text-[8px] text-white/55">
                          {dict.landing.mockupStorySwipe}
                        </span>
                        <span className="font-mono text-[8px] font-semibold text-accent-300">
                          #Oul
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Floating accents */}
                <div className="absolute -inset-s-4 top-10 float-slow rounded-xl border border-border/70 bg-card/90 px-3 py-2 shadow-oul backdrop-blur-md">
                  <p className="text-[9px] text-muted-foreground">
                    {isAr ? "القياس" : "Format"}
                  </p>
                  <p className="font-mono text-[11px] font-semibold text-foreground">
                    1080 × 1920
                  </p>
                </div>
                <div className="absolute -inset-e-2 bottom-16 float-slower rounded-xl border border-success/25 bg-card/90 px-3 py-2 shadow-oul backdrop-blur-md">
                  <p className="font-mono text-[10px] font-semibold text-success">
                    {isAr ? "جاهزة للنشر" : "Ready to post"}
                  </p>
                </div>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── 5. Prompt ribbon ── */}
        <section className="relative overflow-hidden border-t border-border/60 py-16 sm:py-20">
          <div className="mx-auto max-w-5xl px-4 text-center sm:px-6">
            <Reveal>
              <p className="text-[13px] font-medium text-primary-300">
                {isAr ? "أفكار للمشاركة" : "Prompts that spark replies"}
              </p>
              <h2 className="mt-3 text-balance text-2xl font-bold tracking-tight sm:text-3xl">
                {dict.landing.promptsTitle}
              </h2>
              <p className="mx-auto mt-3 max-w-lg text-pretty text-[13px] leading-relaxed text-muted-foreground">
                {dict.landing.promptsSubtitle}
              </p>
            </Reveal>
          </div>

          <div className="mt-10 space-y-3">
            <Marquee speed={46}>
              {prompts.slice(0, 4).map((prompt) => (
                <span
                  key={prompt}
                  className="mx-1.5 inline-flex max-w-[24rem] items-center gap-2.5 rounded-xl border border-border/70 bg-card/70 px-4 py-3 backdrop-blur-sm"
                >
                  <span className="text-primary-400/70">
                    <QuoteIcon className="h-3.5 w-3.5" />
                  </span>
                  <span className="truncate text-[13px] font-medium text-foreground/85">
                    {prompt}
                  </span>
                </span>
              ))}
            </Marquee>
            <Marquee speed={54} reverse>
              {prompts.slice(2).map((prompt) => (
                <span
                  key={prompt}
                  className="mx-1.5 inline-flex max-w-[24rem] items-center gap-2.5 rounded-xl border border-border/70 bg-card/40 px-4 py-3 backdrop-blur-sm"
                >
                  <span className="text-accent-300/70">
                    <QuoteIcon className="h-3.5 w-3.5" />
                  </span>
                  <span className="truncate text-[13px] font-medium text-muted-foreground">
                    {prompt}
                  </span>
                </span>
              ))}
            </Marquee>
          </div>
        </section>

        {/* ── 6. Final CTA ── */}
        <section className="relative mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
          <Reveal>
            <div className="oul-panel relative overflow-hidden px-6 py-14 text-center sm:px-14 sm:py-20">
              <div
                className="pointer-events-none absolute inset-0 opacity-80"
                aria-hidden="true"
              >
                <div className="absolute -top-32 inset-s-1/2 h-80 w-80 -translate-x-1/2 rounded-full bg-primary-500/25 blur-[110px]" />
                <div className="absolute -bottom-24 inset-e-0 h-64 w-64 rounded-full bg-accent-400/12 blur-[100px]" />
                <div className="oul-grid absolute inset-0 opacity-40" />
              </div>
              <div className="oul-noise" aria-hidden="true" />

              <div className="relative mx-auto max-w-2xl">
                <span className="inline-flex items-center gap-2 rounded-full border border-primary-400/25 bg-primary-500/10 px-3 py-1 text-[11px] font-medium text-primary-200">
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
                    <path d="M12 3v3M12 18v3M3 12h3M18 12h3" />
                    <circle cx="12" cy="12" r="4" />
                  </svg>
                  {isAr
                    ? "مجاني بالكامل · بدون بطاقة بنكية"
                    : "Completely free · no card required"}
                </span>

                <h2 className="mt-6 text-balance text-[clamp(2rem,4.6vw,3.4rem)] font-bold leading-[1.08] tracking-tight">
                  {dict.landing.ctaTitle}
                </h2>
                <p className="mx-auto mt-4 max-w-xl text-pretty text-sm leading-relaxed text-muted-foreground sm:text-[15px]">
                  {dict.landing.ctaSubtitle}
                </p>

                <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
                  <Magnetic strength={9}>
                    <Link
                      href="/register"
                      className="sheen inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary-600 px-7 py-3.5 text-[15px] font-semibold text-white shadow-[0_1px_0_rgba(255,255,255,0.2)_inset,0_20px_60px_-22px_rgba(124,58,237,0.8)] transition-all duration-200 ease-apple hover:bg-primary-500 active:scale-[0.98] sm:w-auto"
                    >
                      {dict.landing.ctaButton}
                      <ArrowIcon className="h-4 w-4" />
                    </Link>
                  </Magnetic>
                  <Link
                    href="/login"
                    className="inline-flex w-full items-center justify-center rounded-xl border border-border bg-background/40 px-6 py-3.5 text-sm font-medium text-foreground transition-colors hover:bg-muted/60 sm:w-auto"
                  >
                    {dict.landing.loginInstead}
                  </Link>
                </div>

                <p className="mt-6 font-mono text-[10px] text-subtle-foreground">
                  {exampleUrl}
                </p>
              </div>
            </div>
          </Reveal>
        </section>
      </main>

      {/* ── Footer ── */}
      <footer className="relative border-t border-border/60">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
          <div className="flex flex-col gap-8 sm:flex-row sm:items-start sm:justify-between">
            <div className="max-w-xs">
              <div className="flex items-center gap-2.5">
                <BrandMark size="sm" label={dict.common.appName} />
                <span className="text-base font-bold tracking-tight">
                  {dict.common.appName}
                </span>
              </div>
              <p className="mt-3 text-[12px] leading-relaxed text-muted-foreground">
                {isAr
                  ? "مساحة آمنة للرسائل الصريحة والمجهولة. هويتك محفوظة، وكلامك مسموع."
                  : "A safe space for honest, anonymous messages. Your identity stays yours."}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-x-12 gap-y-3 text-[12px] sm:gap-x-16">
              <div className="space-y-2.5">
                <p className="text-[11px] font-semibold text-foreground">
                  {isAr ? "المنتج" : "Product"}
                </p>
                <a
                  href="#features"
                  className="block py-1.5 text-muted-foreground transition-colors hover:text-foreground"
                >
                  {isAr ? "المميزات" : "Features"}
                </a>
                <a
                  href="#how"
                  className="block py-1.5 text-muted-foreground transition-colors hover:text-foreground"
                >
                  {isAr ? "كيف يعمل" : "How it works"}
                </a>
                <a
                  href="#stories"
                  className="block py-1.5 text-muted-foreground transition-colors hover:text-foreground"
                >
                  {isAr ? "بطاقات الستوري" : "Story cards"}
                </a>
              </div>
              <div className="space-y-2.5">
                <p className="text-[11px] font-semibold text-foreground">
                  {isAr ? "الحساب" : "Account"}
                </p>
                <Link
                  href="/register"
                  className="block py-1.5 text-muted-foreground transition-colors hover:text-foreground"
                >
                  {dict.nav.register}
                </Link>
                <Link
                  href="/login"
                  className="block py-1.5 text-muted-foreground transition-colors hover:text-foreground"
                >
                  {dict.nav.login}
                </Link>
                <span className="block text-subtle-foreground">
                  {isAr ? "العربية · English" : "English · العربية"}
                </span>
              </div>
            </div>
          </div>

          <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-border/60 pt-6 sm:flex-row">
            <p className="font-mono text-[10px] text-subtle-foreground">
              © {new Date().getFullYear()} {dict.common.appName} —{" "}
              {isAr ? "صنع بعناية" : "crafted with care"}
            </p>
            <div className="flex items-center gap-1.5 text-[10px] text-subtle-foreground">
              <span className="live-dot" aria-hidden="true" />
              {isAr ? "الخدمة تعمل" : "All systems quiet"}
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
