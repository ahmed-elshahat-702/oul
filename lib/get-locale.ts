import { cookies, headers } from "next/headers";
import { defaultLocale, locales, type Locale } from "@/i18n/config";

export async function getLocale(): Promise<Locale> {
  const cookieStore = await cookies();
  const locale = cookieStore.get("locale")?.value;
  if (locale && locales.includes(locale as Locale)) {
    return locale as Locale;
  }

  try {
    const headersList = await headers();
    const acceptLanguage = headersList.get("accept-language");
    if (acceptLanguage) {
      const preferred = acceptLanguage
        .split(",")
        .map((lang) => lang.split(";")[0].trim().toLowerCase().slice(0, 2))
        .find((lang) => locales.includes(lang as Locale));
      if (preferred) {
        return preferred as Locale;
      }
    }
  } catch {
    // ignore when headers are unavailable
  }

  return defaultLocale;
}
