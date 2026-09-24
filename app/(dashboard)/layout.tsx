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
    <div className="flex flex-1 flex-col min-h-full">
      {/* Top nav */}
      <DashboardHeader
        dict={dict}
        locale={locale}
        username={username}
        session={session}
      />

      {/* Page content */}
      <main className="flex-1 max-w-4xl mx-auto w-full px-4 py-6 pb-24 sm:pb-6">
        <AutoPushPrompt dict={dict} />
        {children}
      </main>
    </div>
  );
}
