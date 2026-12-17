import { getLocale } from "@/lib/get-locale";
import { getDictionary } from "@/i18n/get-dictionary";
import LocaleSwitcher from "@/components/ui/locale-switcher";
import { BrandMark } from "@/components/ui";
import Link from "next/link";

export default async function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const locale = await getLocale();
  const dict = await getDictionary(locale);
  const isAr = locale === "ar";

  return (
    <div className="relative flex min-h-screen flex-1 overflow-hidden bg-background text-foreground">
      {/* Atmosphere */}
      <div
        className="pointer-events-none absolute inset-0 -z-10"
        aria-hidden="true"
      >
        <div className="oul-aurora opacity-70" />
        <div className="absolute inset-0 oul-grid opacity-30" />
      </div>

      {/* ── Story panel (desktop) ── */}
      <aside className="relative hidden w-[46%] max-w-152 flex-col justify-between overflow-hidden border-e border-border/60 p-10 lg:flex xl:p-14">
        <div
          className="pointer-events-none absolute inset-0"
          aria-hidden="true"
        >
          <div className="absolute -top-32 -inset-s-24 h-80 w-80 rounded-full bg-primary-500/20 blur-[110px]" />
          <div className="absolute bottom-0 -inset-e-24 h-72 w-72 rounded-full bg-accent-400/10 blur-[100px]" />
          <span className="oul-signal inset-s-8 top-1/3 h-24 w-24" />
          <span className="oul-signal inset-s-8 top-1/3 h-24 w-24" />
          <span className="oul-signal inset-s-8 top-1/3 h-24 w-24" />
        </div>

        <Link
          href="/"
          className="relative inline-flex w-fit items-center gap-2.5"
          title={dict.common.appName}
        >
          <BrandMark size="lg" label={dict.common.appName} />
          <span className="text-lg font-bold tracking-tight">
            {dict.common.appName}
          </span>
        </Link>

        <div className="stagger relative max-w-md">
          <p className="text-[12px] font-medium text-primary-300">
            {isAr ? "خاص · صادق · بلا أسماء" : "Private · honest · nameless"}
          </p>
          <h2 className="mt-4 text-balance text-[2.35rem] font-bold leading-[1.12] tracking-tight xl:text-[2.7rem]">
            {isAr ? (
              <>
                كل ما لم يُقَل،
                <br />
                <span className="oul-gradient-text">له مكان هنا.</span>
              </>
            ) : (
              <>
                Some things are easier
                <br />
                <span className="oul-gradient-text">without a name.</span>
              </>
            )}
          </h2>
          <p className="mt-4 max-w-sm text-pretty text-sm leading-relaxed text-muted-foreground">
            {isAr
              ? "رابط واحد، ومساحة آمنة تستقبل بها الرسائل الصريحة من الناس — دون أن تعرف من كتبها."
              : "One link, and a safe space for the honest things people never say out loud."}
          </p>

          {/* Live message vignette */}
          <div className="float-slow mt-9 origin-bottom">
            <div className="rounded-2xl border border-border/70 bg-card/80 p-4 shadow-oul backdrop-blur-md">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-primary-500/25 bg-primary-500/10 text-primary-300">
                    <svg
                      className="h-4 w-4"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M20 13c0 3.87-3.58 7-8 7-1.05 0-2.06-.18-2.97-.5L4 21l1.2-3.6C4.45 16.23 4 14.67 4 13c0-3.87 3.58-7 8-7s8 3.13 8 7Z" />
                      <path d="M9.5 12.5h.01M14.5 12.5h.01" />
                    </svg>
                  </span>
                  <div>
                    <p className="text-[12px] font-semibold text-foreground">
                      {isAr ? "رسالة وصلت للتو" : "A message just arrived"}
                    </p>
                    <p className="font-mono text-[9px] text-subtle-foreground">
                      {isAr ? "من جهة مجهولة" : "from someone anonymous"}
                    </p>
                  </div>
                </div>
                <span className="live-dot" aria-hidden="true" />
              </div>

              <p className="oul-quote mt-4 text-[13px] leading-relaxed text-foreground/90">
                {isAr
                  ? "أكتر حاجة بحبها فيك هي طاقتك الإيجابية وطريقتك مع الناس. استمر، إنت بتلهم ناس كتير!"
                  : "The thing I love most about you is your energy and the way you treat people. Keep going."}
              </p>

              <div className="mt-4 flex items-center justify-between border-t border-border/60 pt-3">
                <div className="flex items-center gap-1">
                  {["❤️", "🔥", "👏"].map((emoji, index) => (
                    <span
                      key={emoji}
                      className="anim-pop flex h-6 items-center gap-1 rounded-md border border-border/60 bg-elevated/60 px-1.5 text-[10px]"
                      style={{ animationDelay: `${0.6 + index * 0.12}s` }}
                    >
                      <span>{emoji}</span>
                      <span className="font-mono text-[9px] text-muted-foreground">
                        {[14, 8, 5][index]}
                      </span>
                    </span>
                  ))}
                </div>
                <span className="flex items-center gap-1 text-[9px] text-subtle-foreground">
                  <svg
                    className="h-3 w-3 text-success"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <rect x="3" y="11" width="18" height="11" rx="2" />
                    <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                  </svg>
                  {isAr ? "هوية المرسل محمية" : "Sender identity protected"}
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="relative flex items-center gap-6 border-t border-border/60 pt-5 text-[10px] text-muted-foreground">
          {[
            isAr ? "تشفير كامل" : "End-to-end privacy",
            isAr ? "بدون تسجيل للمرسل" : "No sender signup",
            isAr ? "حماية ذكية" : "Smart protection",
          ].map((item) => (
            <span key={item} className="flex items-center gap-1.5">
              <span className="h-1 w-1 rounded-full bg-primary-400" />
              {item}
            </span>
          ))}
        </div>
      </aside>

      {/* ── Form panel ── */}
      <main className="relative flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between gap-4 px-5 py-4 sm:px-8">
          <Link
            href="/"
            className="inline-flex items-center gap-2 lg:hidden"
            title={dict.common.appName}
          >
            <BrandMark size="sm" label={dict.common.appName} />
            <span className="text-base font-bold tracking-tight">
              {dict.common.appName}
            </span>
          </Link>

          <div className="ms-auto flex items-center gap-2">
            <LocaleSwitcher currentLocale={locale} />
            <Link
              href="/"
              className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-muted/60 hover:text-foreground sm:min-h-0"
            >
              <svg
                className="h-3.5 w-3.5 rtl:rotate-180"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M19 12H5" />
                <path d="m12 19-7-7 7-7" />
              </svg>
              {isAr ? "الرئيسية" : "Home"}
            </Link>
          </div>
        </header>

        <div className="flex flex-1 items-center justify-center px-5 py-8 sm:px-8 sm:py-12">
          <div className="page-enter w-full max-w-104">{children}</div>
        </div>

        <footer className="px-5 pb-5 text-center sm:px-8">
          <p className="text-[10px] leading-relaxed text-subtle-foreground">
            {isAr
              ? "بياناتك تبقى ملكك. لا نبيعها ولا نشاركها مع أي طرف."
              : "Your data stays yours. Never sold, never shared."}
          </p>
        </footer>
      </main>
    </div>
  );
}
