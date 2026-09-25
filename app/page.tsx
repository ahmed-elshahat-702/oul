import Link from "next/link";
import Image from "next/image";
import { getLocale } from "@/lib/get-locale";
import { getDictionary } from "@/i18n/get-dictionary";
import { getOptionalSession } from "@/lib/auth-helpers";
import { redirect } from "next/navigation";
import LocaleSwitcher from "@/components/ui/locale-switcher";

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

  return (
    <div className="relative flex flex-1 flex-col min-h-full overflow-hidden bg-background text-foreground">
      {/* Ambient glowing atmosphere backgrounds */}
      <div
        className="pointer-events-none absolute -top-40 inset-s-1/2 -translate-x-1/2 w-200 h-125 bg-linear-to-b from-primary-500/20 via-purple-600/10 to-transparent rounded-full blur-3xl -z-10"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute top-[40%] -inset-e-25 w-125 h-125 bg-pink-500/10 dark:bg-pink-500/5 rounded-full blur-3xl -z-10"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute bottom-[10%] -inset-s-25 w-125 h-125 bg-indigo-500/10 dark:bg-indigo-500/5 rounded-full blur-3xl -z-10"
        aria-hidden="true"
      />

      {/* Top Navbar */}
      <header className="border-b border-border/60 bg-card/75 backdrop-blur-xl sticky top-0 z-30 shadow-2xs transition-all">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between">
          {/* Brand Logo */}
          <Link
            href="/"
            className="flex items-center gap-2.5 group select-none"
            title={dict.common.appName}
          >
            <div className="relative w-8 h-8 sm:w-9 sm:h-9 shrink-0 transition-transform duration-200 group-hover:scale-105 active:scale-95">
              <Image
                src="/logo-light.png"
                alt={dict.common.appName}
                width={36}
                height={36}
                className="w-full h-full object-contain dark:hidden"
                priority
              />
              <Image
                src="/logo-dark.svg"
                alt={dict.common.appName}
                width={36}
                height={36}
                className="w-full h-full object-contain hidden dark:block"
                priority
              />
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xl sm:text-2xl font-black bg-linear-to-r from-primary-600 via-purple-600 to-pink-600 dark:from-primary-400 dark:via-purple-400 dark:to-pink-400 bg-clip-text text-transparent tracking-tight">
                {dict.common.appName}
              </span>
            </div>
          </Link>

          {/* Quick Nav Links & Actions */}
          <div className="flex items-center gap-2 sm:gap-3.5">
            <LocaleSwitcher currentLocale={locale} />

            <Link
              href="/login"
              className="text-xs sm:text-sm font-semibold px-3 py-2 rounded-xl text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors"
            >
              {dict.nav.login}
            </Link>

            <Link
              href="/register"
              className="inline-flex items-center justify-center gap-1.5 text-xs sm:text-sm font-bold bg-linear-to-r from-primary-600 via-purple-600 to-pink-600 hover:from-primary-700 hover:via-purple-700 hover:to-pink-700 text-white px-4 sm:px-5 py-2 rounded-xl shadow-xs hover:shadow-md hover:shadow-primary-600/25 active:scale-95 transition-all duration-200 cursor-pointer"
            >
              <span>{dict.nav.register}</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1">
        {/* ── 1. Hero Section ── */}
        <section className="relative pt-12 sm:pt-20 pb-16 sm:pb-24 px-4 sm:px-6 max-w-6xl mx-auto text-center">
          {/* Announcement Badge */}
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-primary-500/10 dark:bg-primary-500/15 border border-primary-500/25 text-primary-700 dark:text-primary-300 text-xs sm:text-sm font-medium mb-6 shadow-2xs">
            <span className="flex h-2 w-2 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-primary-500" />
            </span>
            <span>{dict.landing.heroBadge}</span>
          </div>

          {/* Hero Main Heading */}
          <h1 className="text-4xl sm:text-6xl md:text-7xl font-extrabold tracking-tight leading-[1.15] sm:leading-[1.18] max-w-4xl mx-auto">
            {dict.landing.heroTitlePrefix}{" "}
            <span className="bg-linear-to-r from-primary-600 via-purple-600 to-pink-600 dark:from-primary-400 dark:via-purple-400 dark:to-pink-400 bg-clip-text text-transparent">
              {dict.landing.heroTitleHighlight}
            </span>
          </h1>

          {/* Hero Subtitle */}
          <p className="mt-6 text-base sm:text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto leading-relaxed">
            {dict.landing.heroDescription}
          </p>

          {/* CTA Buttons */}
          <div className="mt-8 sm:mt-10 flex flex-col sm:flex-row items-center justify-center gap-3.5 sm:gap-4 max-w-md mx-auto sm:max-w-none">
            <Link
              href="/register"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 rounded-2xl bg-linear-to-r from-primary-600 via-purple-600 to-pink-600 hover:from-primary-700 hover:via-purple-700 hover:to-pink-700 px-8 py-3.5 text-base sm:text-lg font-bold text-white shadow-lg hover:shadow-xl shadow-primary-600/30 active:scale-95 transition-all duration-200"
            >
              <span>{dict.landing.getStarted}</span>
              <svg
                className={`w-5 h-5 transition-transform duration-200 ${
                  isAr ? "rotate-180" : ""
                }`}
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M5 12h14" />
                <path d="m12 5 7 7-7 7" />
              </svg>
            </Link>

            <Link
              href="/login"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-2xl border border-border/80 bg-card/80 hover:bg-muted text-foreground px-7 py-3.5 text-base sm:text-lg font-semibold transition-all duration-200 active:scale-95 shadow-2xs"
            >
              <span>{dict.landing.loginInstead}</span>
            </Link>
          </div>

          {/* Feature Badges under CTA */}
          <div className="mt-10 pt-6 border-t border-border/50 max-w-3xl mx-auto flex items-center justify-center flex-wrap gap-4 sm:gap-8 text-xs sm:text-sm text-muted-foreground">
            <div className="flex items-center gap-1.5 font-medium">
              <span className="text-emerald-500">🔒</span>
              <span>{dict.landing.badgeSecure}</span>
            </div>
            <div className="flex items-center gap-1.5 font-medium">
              <span className="text-purple-500">📸</span>
              <span>{dict.landing.badgeStoryCards}</span>
            </div>
            <div className="flex items-center gap-1.5 font-medium">
              <span className="text-amber-500">🕵️‍♂️</span>
              <span>{dict.landing.badgeSmartClues}</span>
            </div>
            <div className="flex items-center gap-1.5 font-medium">
              <span className="text-pink-500">⚡</span>
              <span>{dict.landing.badgeFree}</span>
            </div>
          </div>

          {/* ── 2. Interactive Mockup Preview Showcase ── */}
          <div className="mt-14 sm:mt-20 relative max-w-4xl mx-auto">
            {/* Glow Behind Mockups */}
            <div
              className="absolute inset-0 bg-linear-to-tr from-primary-500/20 via-purple-500/20 to-pink-500/20 rounded-3xl blur-2xl -z-10"
              aria-hidden="true"
            />

            <div className="grid md:grid-cols-5 gap-6 items-stretch">
              {/* Left/Main Card: Simulated Message Card (3 cols) */}
              <div className="md:col-span-3 text-start bg-card/90 border border-border/80 rounded-3xl p-5 sm:p-6 shadow-xl backdrop-blur-md flex flex-col justify-between relative overflow-hidden group hover:border-primary-500/40 transition-colors">
                <div
                  className="pointer-events-none absolute -top-12 -inset-e-12 w-36 h-36 bg-primary-500/10 rounded-full blur-xl"
                  aria-hidden="true"
                />

                <div>
                  {/* Mock Message Header */}
                  <div className="flex items-center justify-between gap-3 mb-4">
                    <div className="flex items-center gap-2.5">
                      <div className="w-10 h-10 rounded-2xl bg-linear-to-tr from-primary-500/20 to-purple-500/20 border border-primary-500/30 flex items-center justify-center text-lg shadow-inner">
                        🕵️‍♂️
                      </div>
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="text-sm font-bold text-foreground">
                            {dict.landing.mockupSender}
                          </span>
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
                            <span>🛡️</span>
                            <span>{dict.landing.mockupHighTrust}</span>
                          </span>
                        </div>
                        <span className="text-[11px] text-muted-foreground">
                          {dict.landing.mockupTimeAgo}
                        </span>
                      </div>
                    </div>

                    {/* Clue button badge */}
                    <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-muted/80 text-muted-foreground text-xs font-medium border border-border/60">
                      <span>🕵️‍♂️</span>
                      <span className="hidden sm:inline">
                        {dict.landing.mockupClue}
                      </span>
                    </div>
                  </div>

                  {/* Mock Message Content */}
                  <div className="p-4 rounded-2xl bg-muted/40 border border-border/50 text-foreground text-sm sm:text-base leading-relaxed font-medium">
                    {dict.landing.mockupMessage}
                  </div>

                  {/* Mock Reactions */}
                  <div className="flex items-center gap-2 mt-3.5">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-card border border-border/70 text-xs font-medium shadow-2xs">
                      <span>❤️</span>
                      <span className="font-mono text-muted-foreground">
                        14
                      </span>
                    </span>
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-card border border-border/70 text-xs font-medium shadow-2xs">
                      <span>🔥</span>
                      <span className="font-mono text-muted-foreground">8</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-card border border-border/70 text-xs font-medium shadow-2xs">
                      <span>👏</span>
                      <span className="font-mono text-muted-foreground">5</span>
                    </span>
                  </div>
                </div>

                {/* Mock Reply Box */}
                <div className="mt-4 pt-3.5 border-t border-border/60">
                  <div className="flex items-center gap-2 mb-1.5">
                    <span className="w-2 h-2 rounded-full bg-primary-500" />
                    <span className="text-xs font-bold text-primary-600 dark:text-primary-400">
                      {dict.landing.mockupPublicReplyLabel}
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-foreground/90 bg-primary-500/5 dark:bg-primary-500/10 p-3 rounded-xl border border-primary-500/15">
                    {dict.landing.mockupPublicReplyText}
                  </p>
                </div>
              </div>

              {/* Right Card: Story Card Preview (2 cols) */}
              <div className="md:col-span-2 bg-linear-to-br from-[#1e1b4b] to-primary-950 text-white rounded-3xl p-5 shadow-xl flex flex-col justify-between relative overflow-hidden border border-purple-500/30">
                <div className="flex items-center justify-between text-xs text-white/70 pb-3 border-b border-white/10">
                  <span className="font-bold flex items-center gap-1.5">
                    <span>📸</span>
                    <span>{dict.landing.mockupStoryTitle}</span>
                  </span>
                  <span className="text-[11px] px-2 py-0.5 rounded-full bg-white/10 font-mono">
                    9:16 HD
                  </span>
                </div>

                <div className="my-5 flex flex-col items-center text-center">
                  <div className="w-16 h-16 rounded-full bg-linear-to-tr from-purple-500 to-pink-500 flex items-center justify-center text-2xl font-bold shadow-lg border-2 border-white/40 mb-3">
                    A
                  </div>
                  <span className="font-bold text-base tracking-wide">
                    @ahmed_oul
                  </span>
                  <div className="mt-3 p-3.5 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 text-xs text-white/90 leading-relaxed font-medium">
                    {dict.landing.mockupStoryPrompt}
                  </div>
                  <div className="mt-4 px-4 py-2 rounded-full bg-white text-slate-900 text-xs font-bold font-mono shadow-md">
                    {exampleUrl}
                  </div>
                </div>

                <div className="pt-3 border-t border-white/10 flex items-center justify-between text-[11px] text-white/75">
                  <span>{dict.landing.mockupStorySwipe}</span>
                  <span className="font-bold text-pink-400">#OulApp</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ── 3. Features Grid ── */}
        <section className="py-20 sm:py-28 border-t border-border/60 bg-muted/30 relative">
          <div className="max-w-6xl mx-auto px-4 sm:px-6">
            <div className="text-center max-w-2xl mx-auto mb-14 sm:mb-18">
              <span className="text-xs sm:text-sm font-bold uppercase tracking-wider text-primary-600 dark:text-primary-400 bg-primary-500/10 px-3 py-1 rounded-full border border-primary-500/20">
                {dict.landing.featuresBadge}
              </span>
              <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold mt-4 tracking-tight">
                {dict.landing.featuresTitle}
              </h2>
              <p className="mt-3.5 text-sm sm:text-base text-muted-foreground">
                {dict.landing.featuresSubtitle}
              </p>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
              {/* Feature 1 */}
              <div className="group rounded-3xl border border-border/80 bg-card p-6 shadow-2xs hover:shadow-lg hover:border-primary-500/40 transition-all duration-300 hover:-translate-y-1">
                <div className="w-12 h-12 rounded-2xl bg-primary-500/10 dark:bg-primary-500/15 border border-primary-500/20 text-primary-600 dark:text-primary-400 flex items-center justify-center text-2xl mb-4 group-hover:scale-110 transition-transform">
                  🔒
                </div>
                <h3 className="text-lg font-bold text-foreground mb-2">
                  {dict.landing.feature1Title}
                </h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {dict.landing.feature1Desc}
                </p>
              </div>

              {/* Feature 2 */}
              <div className="group rounded-3xl border border-border/80 bg-card p-6 shadow-2xs hover:shadow-lg hover:border-purple-500/40 transition-all duration-300 hover:-translate-y-1">
                <div className="w-12 h-12 rounded-2xl bg-purple-500/10 dark:bg-purple-500/15 border border-purple-500/20 text-purple-600 dark:text-purple-400 flex items-center justify-center text-2xl mb-4 group-hover:scale-110 transition-transform">
                  📸
                </div>
                <h3 className="text-lg font-bold text-foreground mb-2">
                  {dict.landing.feature2Title}
                </h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {dict.landing.feature2Desc}
                </p>
              </div>

              {/* Feature 3 */}
              <div className="group rounded-3xl border border-border/80 bg-card p-6 shadow-2xs hover:shadow-lg hover:border-amber-500/40 transition-all duration-300 hover:-translate-y-1">
                <div className="w-12 h-12 rounded-2xl bg-amber-500/10 dark:bg-amber-500/15 border border-amber-500/20 text-amber-600 dark:text-amber-400 flex items-center justify-center text-2xl mb-4 group-hover:scale-110 transition-transform">
                  🕵️‍♂️
                </div>
                <h3 className="text-lg font-bold text-foreground mb-2">
                  {dict.landing.feature3Title}
                </h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {dict.landing.feature3Desc}
                </p>
              </div>

              {/* Feature 4 */}
              <div className="group rounded-3xl border border-border/80 bg-card p-6 shadow-2xs hover:shadow-lg hover:border-emerald-500/40 transition-all duration-300 hover:-translate-y-1">
                <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 dark:bg-emerald-500/15 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center text-2xl mb-4 group-hover:scale-110 transition-transform">
                  🛡️
                </div>
                <h3 className="text-lg font-bold text-foreground mb-2">
                  {dict.landing.feature4Title}
                </h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {dict.landing.feature4Desc}
                </p>
              </div>

              {/* Feature 5 */}
              <div className="group rounded-3xl border border-border/80 bg-card p-6 shadow-2xs hover:shadow-lg hover:border-pink-500/40 transition-all duration-300 hover:-translate-y-1">
                <div className="w-12 h-12 rounded-2xl bg-pink-500/10 dark:bg-pink-500/15 border border-pink-500/20 text-pink-600 dark:text-pink-400 flex items-center justify-center text-2xl mb-4 group-hover:scale-110 transition-transform">
                  📌
                </div>
                <h3 className="text-lg font-bold text-foreground mb-2">
                  {dict.landing.feature5Title}
                </h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {dict.landing.feature5Desc}
                </p>
              </div>

              {/* Feature 6 */}
              <div className="group rounded-3xl border border-border/80 bg-card p-6 shadow-2xs hover:shadow-lg hover:border-cyan-500/40 transition-all duration-300 hover:-translate-y-1">
                <div className="w-12 h-12 rounded-2xl bg-cyan-500/10 dark:bg-cyan-500/15 border border-cyan-500/20 text-cyan-600 dark:text-cyan-400 flex items-center justify-center text-2xl mb-4 group-hover:scale-110 transition-transform">
                  📊
                </div>
                <h3 className="text-lg font-bold text-foreground mb-2">
                  {dict.landing.feature6Title}
                </h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {dict.landing.feature6Desc}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* ── 4. How It Works Section ── */}
        <section className="py-20 sm:py-28 max-w-6xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-14 sm:mb-18">
            <span className="text-xs sm:text-sm font-bold uppercase tracking-wider text-purple-600 dark:text-purple-400 bg-purple-500/10 px-3 py-1 rounded-full border border-purple-500/20">
              {dict.landing.howItWorksBadge}
            </span>
            <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold mt-4 tracking-tight">
              {dict.landing.howItWorks}
            </h2>
            <p className="mt-3.5 text-sm sm:text-base text-muted-foreground">
              {dict.landing.howItWorksSubtitle}
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8 relative">
            {/* Step 1 */}
            <div className="relative bg-card border border-border/80 rounded-3xl p-6 sm:p-8 shadow-2xs hover:shadow-md transition-all text-center">
              <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-linear-to-tr from-primary-600 to-purple-600 text-white text-xl font-black shadow-md shadow-primary-600/30 mb-5">
                1
              </div>
              <h3 className="text-xl font-bold text-foreground mb-2.5">
                {dict.landing.step1Title}
              </h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                {dict.landing.step1Description.replace("{url}", exampleUrl)}
              </p>
            </div>

            {/* Step 2 */}
            <div className="relative bg-card border border-border/80 rounded-3xl p-6 sm:p-8 shadow-2xs hover:shadow-md transition-all text-center">
              <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-linear-to-tr from-purple-600 to-pink-600 text-white text-xl font-black shadow-md shadow-purple-600/30 mb-5">
                2
              </div>
              <h3 className="text-xl font-bold text-foreground mb-2.5">
                {dict.landing.step2Title}
              </h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                {dict.landing.step2Description}
              </p>
            </div>

            {/* Step 3 */}
            <div className="relative bg-card border border-border/80 rounded-3xl p-6 sm:p-8 shadow-2xs hover:shadow-md transition-all text-center">
              <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-linear-to-tr from-pink-600 to-amber-500 text-white text-xl font-black shadow-md shadow-pink-600/30 mb-5">
                3
              </div>
              <h3 className="text-xl font-bold text-foreground mb-2.5">
                {dict.landing.step3Title}
              </h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                {dict.landing.step3Description}
              </p>
            </div>
          </div>
        </section>

        {/* ── 5. Suggested Prompts Showcase ── */}
        <section className="py-16 sm:py-20 border-t border-border/60 bg-muted/20">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 text-center">
            <h2 className="text-2xl sm:text-3xl font-bold text-foreground mb-3">
              {dict.landing.promptsTitle}
            </h2>
            <p className="text-sm text-muted-foreground mb-8">
              {dict.landing.promptsSubtitle}
            </p>

            <div className="grid sm:grid-cols-2 gap-3.5 text-start">
              <div className="p-4 rounded-2xl bg-card border border-border/70 shadow-2xs flex items-center gap-3">
                <span className="text-xl">💭</span>
                <span className="text-sm font-semibold text-foreground/90">
                  {dict.landing.promptItem1}
                </span>
              </div>
              <div className="p-4 rounded-2xl bg-card border border-border/70 shadow-2xs flex items-center gap-3">
                <span className="text-xl">✨</span>
                <span className="text-sm font-semibold text-foreground/90">
                  {dict.landing.promptItem2}
                </span>
              </div>
              <div className="p-4 rounded-2xl bg-card border border-border/70 shadow-2xs flex items-center gap-3">
                <span className="text-xl">❓</span>
                <span className="text-sm font-semibold text-foreground/90">
                  {dict.landing.promptItem3}
                </span>
              </div>
              <div className="p-4 rounded-2xl bg-card border border-border/70 shadow-2xs flex items-center gap-3">
                <span className="text-xl">🌟</span>
                <span className="text-sm font-semibold text-foreground/90">
                  {dict.landing.promptItem4}
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* ── 6. Final Call To Action Banner ── */}
        <section className="py-20 sm:py-24 max-w-6xl mx-auto px-4 sm:px-6">
          <div className="relative rounded-3xl bg-linear-to-r from-primary-600 via-purple-600 to-pink-600 text-white p-8 sm:p-14 text-center overflow-hidden shadow-2xl">
            {/* Ambient inner glow circles */}
            <div
              className="pointer-events-none absolute -top-20 -inset-s-20 w-60 h-60 bg-white/10 rounded-full blur-2xl"
              aria-hidden="true"
            />
            <div
              className="pointer-events-none absolute -bottom-20 -inset-e-20 w-60 h-60 bg-white/15 rounded-full blur-2xl"
              aria-hidden="true"
            />

            <div className="relative z-10 max-w-2xl mx-auto">
              <span className="inline-block text-3xl sm:text-4xl mb-4">🚀</span>
              <h2 className="text-3xl sm:text-5xl font-black tracking-tight leading-tight">
                {dict.landing.ctaTitle}
              </h2>
              <p className="mt-4 text-base sm:text-lg text-white/90 leading-relaxed font-medium">
                {dict.landing.ctaSubtitle}
              </p>

              <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-4">
                <Link
                  href="/register"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-2xl bg-white hover:bg-slate-100 text-slate-900 px-8 py-3.5 text-base sm:text-lg font-bold shadow-lg hover:shadow-xl active:scale-95 transition-all duration-200"
                >
                  <span>{dict.landing.ctaButton}</span>
                </Link>
                <Link
                  href="/login"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-2xl bg-white/15 hover:bg-white/25 border border-white/20 text-white px-7 py-3.5 text-base font-semibold backdrop-blur-md active:scale-95 transition-all duration-200"
                >
                  <span>{dict.landing.loginInstead}</span>
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* ── Footer ── */}
      <footer className="border-t border-border/60 bg-card/60 backdrop-blur-md py-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-2.5">
            <div className="relative w-7 h-7 shrink-0">
              <Image
                src="/logo-light.png"
                alt={dict.common.appName}
                width={28}
                height={28}
                className="w-full h-full object-contain dark:hidden"
              />
              <Image
                src="/logo-dark.svg"
                alt={dict.common.appName}
                width={28}
                height={28}
                className="w-full h-full object-contain hidden dark:block"
              />
            </div>
            <span className="font-extrabold text-base bg-linear-to-r from-primary-600 to-purple-600 dark:from-primary-400 dark:to-purple-400 bg-clip-text text-transparent">
              {dict.common.appName}
            </span>
          </div>

          <div className="flex items-center gap-4 text-xs text-muted-foreground">
            <Link
              href="/login"
              className="hover:text-foreground transition-colors"
            >
              {dict.nav.login}
            </Link>
            <span>•</span>
            <Link
              href="/register"
              className="hover:text-foreground transition-colors"
            >
              {dict.nav.register}
            </Link>
            <span>•</span>
            <span>
              © {new Date().getFullYear()} {dict.common.appName}
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
