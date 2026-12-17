import { getLocale } from "@/lib/get-locale";
import { getDictionary } from "@/i18n/get-dictionary";
import { auth } from "@/auth";
import { redirect } from "next/navigation";
import RegisterForm from "./register-form";

export default async function RegisterPage() {
  const session = await auth();
  if (session?.user) {
    redirect("/inbox");
  }

  const locale = await getLocale();
  const dict = await getDictionary(locale);
  const isAr = locale === "ar";

  return (
    <div className="space-y-7">
      {/* Invite header */}
      <header>
        <div className="flex items-center gap-2">
          <span className="h-1.5 w-1.5 rounded-full bg-accent-400" />
          <span className="text-[12px] font-medium text-accent-300">
            {isAr ? "خطوتك الأولى" : "Your first step"}
          </span>
        </div>
        <h1 className="mt-3 text-[30px] font-bold leading-tight tracking-[-0.025em] text-foreground sm:text-[34px]">
          {dict.auth.registerTitle}
        </h1>
        <p className="mt-2.5 max-w-sm text-pretty text-[13px] leading-relaxed text-muted-foreground">
          {isAr
            ? "اختر اسمك، واحصل على رابطك الخاص في أقل من دقيقة. المرسل لا يحتاج حساباً أبداً."
            : "Pick a name and claim your link in under a minute. Senders never need an account."}
        </p>
      </header>

      <RegisterForm dict={dict} />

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
            ? "مجاني بالكامل · بدون بطاقة بنكية · يمكنك حذف حسابك في أي وقت."
            : "Completely free · no card required · delete your account anytime."}
        </p>
      </div>
    </div>
  );
}
