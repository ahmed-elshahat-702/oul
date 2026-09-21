import { getLocale } from "@/lib/get-locale";
import { getDictionary } from "@/i18n/get-dictionary";
import { auth } from "@/auth";
import { redirect } from "next/navigation";
import CompleteProfileForm from "./complete-profile-form";

import { db } from "@/prisma/db";

export default async function CompleteProfilePage() {
  const session = await auth();

  // Must be logged in to reach this page
  if (!session?.user) {
    redirect("/login");
  }

  // Check if username is on session
  if ((session.user as { username?: string | null }).username) {
    redirect("/inbox");
  }

  // Check if username is in DB
  const dbUser = await db.orm.public.User.where({ id: session.user.id }).first();
  if (dbUser?.username) {
    redirect("/inbox");
  }

  const locale = await getLocale();
  const dict = await getDictionary(locale);

  return <CompleteProfileForm dict={dict} />;
}
