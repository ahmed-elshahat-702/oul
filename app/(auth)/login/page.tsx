import { getLocale } from "@/lib/get-locale";
import { getDictionary } from "@/i18n/get-dictionary";
import LoginForm from "./login-form";

type Props = {
  searchParams: Promise<{ error?: string }>;
};

export default async function LoginPage({ searchParams }: Props) {
  const { error } = await searchParams;
  const locale = await getLocale();
  const dict = await getDictionary(locale);

  return <LoginForm dict={dict} urlError={error} />;
}
