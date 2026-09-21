import Link from "next/link";
import { getLocale } from "@/lib/get-locale";
import { getDictionary } from "@/i18n/get-dictionary";
import { getOptionalSession } from "@/lib/auth-helpers";
import { redirect } from "next/navigation";
import LocaleSwitcher from "@/components/ui/locale-switcher";

export default async function HomePage() {
  const session = await getOptionalSession();
  const locale = await getLocale();
  const dict = await getDictionary(locale);

  // If logged in and has username, redirect to inbox
  if (
    session?.user &&
    (session.user as { username?: string | null }).username
  ) {
    redirect("/inbox");
  }

  return (
    <div className="flex flex-1 flex-col min-h-full">
      {/* Header */}
      <header className="border-b border-border bg-card/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between">
          <span className="text-xl font-bold text-primary-600 dark:text-primary-400">
            {dict.common.appName}
          </span>
          <div className="flex items-center gap-3">
            <LocaleSwitcher currentLocale={locale} />
            <Link
              href="/login"
              className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
            >
              {dict.nav.login}
            </Link>
            <Link
              href="/register"
              className="text-sm font-medium bg-primary-600 text-white px-4 py-1.5 rounded-lg hover:bg-primary-700 transition-colors"
            >
              {dict.nav.register}
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <main className="flex-1">
        <section className="max-w-5xl mx-auto px-4 py-20 text-center">
          <h1 className="text-4xl sm:text-5xl font-bold leading-tight tracking-tight">
            {dict.landing.heroTitle}
          </h1>
          <p className="mt-6 text-lg text-muted-foreground max-w-2xl mx-auto leading-relaxed">
            {dict.landing.heroDescription}
          </p>

          <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              href="/register"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-primary-600 px-8 py-3 text-base font-medium text-white hover:bg-primary-700 transition-colors shadow-lg shadow-primary-600/20"
            >
              {dict.landing.getStarted}
            </Link>
            <Link
              href="/login"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl border border-border px-8 py-3 text-base font-medium hover:bg-muted transition-colors"
            >
              {dict.landing.loginInstead}
            </Link>
          </div>
        </section>

        {/* How it works */}
        <section className="border-t border-border bg-muted/50 py-20">
          <div className="max-w-5xl mx-auto px-4">
            <h2 className="text-2xl font-bold text-center mb-12">
              {dict.landing.howItWorks}
            </h2>

            <div className="grid sm:grid-cols-3 gap-8">
              {/* Step 1 */}
              <div className="text-center">
                <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-primary-100 dark:bg-primary-900/30 text-primary-600 dark:text-primary-400 text-2xl font-bold mb-4">
                  1
                </div>
                <h3 className="text-lg font-semibold mb-2">
                  {dict.landing.step1Title}
                </h3>
                <p className="text-sm text-muted-foreground">
                  {dict.landing.step1Description}
                </p>
              </div>

              {/* Step 2 */}
              <div className="text-center">
                <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-primary-100 dark:bg-primary-900/30 text-primary-600 dark:text-primary-400 text-2xl font-bold mb-4">
                  2
                </div>
                <h3 className="text-lg font-semibold mb-2">
                  {dict.landing.step2Title}
                </h3>
                <p className="text-sm text-muted-foreground">
                  {dict.landing.step2Description}
                </p>
              </div>

              {/* Step 3 */}
              <div className="text-center">
                <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-primary-100 dark:bg-primary-900/30 text-primary-600 dark:text-primary-400 text-2xl font-bold mb-4">
                  3
                </div>
                <h3 className="text-lg font-semibold mb-2">
                  {dict.landing.step3Title}
                </h3>
                <p className="text-sm text-muted-foreground">
                  {dict.landing.step3Description}
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-border py-6">
        <div className="max-w-5xl mx-auto px-4 text-center text-sm text-muted-foreground">
          © {new Date().getFullYear()} {dict.common.appName}
        </div>
      </footer>
    </div>
  );
}
