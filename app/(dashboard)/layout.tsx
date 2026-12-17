import AutoPushPrompt from "@/components/auto-push-prompt";
import DashboardHeader from "@/components/dashboard-header";
import { getDictionary } from "@/i18n/get-dictionary";
import { requireCompleteProfile } from "@/lib/auth-helpers";
import { getLocale } from "@/lib/get-locale";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await requireCompleteProfile();
  const locale = await getLocale();
  const dict = await getDictionary(locale);

  const username = (session.user as { username: string | null }).username;

  return (
    <div className="relative flex min-h-full flex-1 flex-col">
      {/* Ambient canvas — quiet, never competing with content */}
      <div
        className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
        aria-hidden="true"
      >
        <div className="absolute -top-40 inset-s-1/2 h-[34rem] w-[52rem] -translate-x-1/2 rounded-full bg-primary-600/10 blur-[130px]" />
        <div className="absolute inset-0 oul-grid opacity-20" />
      </div>

      {/* Top nav (desktop) + bottom dock (mobile) */}
      <DashboardHeader
        dict={dict}
        locale={locale}
        username={username}
        session={session}
      />

      {/* Page content */}
      <main className="relative mx-auto w-full max-w-4xl flex-1 px-4 py-6 pb-28 sm:px-6 sm:pb-14">
        <AutoPushPrompt dict={dict} />
        <div className="space-y-6">{children}</div>
      </main>
    </div>
  );
}
