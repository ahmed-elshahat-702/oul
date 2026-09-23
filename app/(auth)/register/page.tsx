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

  return <RegisterForm dict={dict} />;
}
