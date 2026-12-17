import { getLocale } from "@/lib/get-locale";
import { getDictionary } from "@/i18n/get-dictionary";
import { auth } from "@/auth";
import { redirect } from "next/navigation";
import LoginForm from "./login-form";

type Props = {
  searchParams: Promise<{ error?: string }>;
};

export default async function LoginPage({ searchParams }: Props) {
  const session = await auth();
  if (session?.user) {
    redirect("/inbox");
  }

  const { error } = await searchParams;
  const locale = await getLocale();
  const dict = await getDictionary(locale);
  const isAr = locale === "ar";

  return (
    <div className="space-y-7">
      {/* Invite header */}
      <header>
        <div className="flex items-center gap-2">
          <span className="h-1.5 w-1.5 rounded-full bg-primary-400" />
          <span className="text-[12px] font-medium text-primary-300">
            {isAr ? "مرحباً بعودتك" : "Welcome back"}
          </span>
        </div>
        <h1 className="mt-3 text-[30px] font-bold leading-tight tracking-[-0.025em] text-foreground sm:text-[34px]">
          {dict.auth.loginTitle}
        </h1>
        <p className="mt-2.5 max-w-sm text-pretty text-[13px] leading-relaxed text-muted-foreground">
          {isAr
            ? "سجّل الدخول لتقرأ ما وصل إليك، وتشارك ردودك مع العالم."
            : "Sign in to read what arrived for you — and share your replies with the world."}
        </p>
      </header>

      <LoginForm dict={dict} urlError={error} />

      {/* Reassurance */}
      <div className="flex items-start gap-2.5 border-t border-border/60 pt-5">
        <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-success/25 bg-success/10 text-success">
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
            <rect x="3" y="11" width="18" height="11" rx="2" />
            <path d="M7 11V7a5 5 0 0 1 10 0v4" />
          </svg>
        </span>
        <p className="text-[11px] leading-relaxed text-muted-foreground">
          {isAr
            ? "جلسة مشفّرة، ولا يتم تخزين عنوان IP الخاص بك. جهازك يبقى جهازك."
            : "Encrypted session, no raw IP storage. Your device stays yours."}
        </p>
      </div>
    </div>
  );
}
