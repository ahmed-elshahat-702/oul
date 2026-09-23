import type { MetadataRoute } from "next";
import { getLocale } from "@/lib/get-locale";
import { getDictionary } from "@/i18n/get-dictionary";
import { localeDirection } from "@/i18n/config";

export const dynamic = "force-dynamic";

export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const locale = await getLocale();
  const dict = await getDictionary(locale);

  return {
    name: dict.manifest.name,
    short_name: dict.manifest.shortName,
    description: dict.manifest.description,
    lang: locale,
    dir: localeDirection[locale],
    start_url: "/",
    display: "standalone",
    background_color: "#000000",
    theme_color: "#000000",
    icons: [
      {
        src: "/web-app-manifest-192x192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "maskable",
      },
      {
        src: "/web-app-manifest-512x512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
    shortcuts: [
      {
        name: dict.manifest.inboxShortcut,
        short_name: dict.manifest.inboxShortcut,
        url: "/inbox",
        icons: [
          {
            src: "/web-app-manifest-192x192.png",
            sizes: "192x192",
            type: "image/png",
          },
        ],
      },
      {
        name: dict.manifest.settingsShortcut,
        short_name: dict.manifest.settingsShortcut,
        url: "/settings",
        icons: [
          {
            src: "/web-app-manifest-192x192.png",
            sizes: "192x192",
            type: "image/png",
          },
        ],
      },
    ],
  };
}
