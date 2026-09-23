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

  return <LoginForm dict={dict} urlError={error} />;
}
