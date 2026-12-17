import type { Metadata, Viewport } from "next";
import { Cairo } from "next/font/google";
import { Geist, Geist_Mono } from "next/font/google";
import { getLocale } from "@/lib/get-locale";
import { getDictionary } from "@/i18n/get-dictionary";
import { localeDirection } from "@/i18n/config";
import "./globals.css";

const cairo = Cairo({
  variable: "--font-cairo",
  subsets: ["arabic", "latin"],
  display: "swap",
});

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export async function generateMetadata(): Promise<Metadata> {
  const dict = await getDictionary(await getLocale());
  const title = dict.landing.heroTitle;
  const description = dict.landing.heroDescription;

  return {
    title: {
      default: title,
      template: `%s · ${dict.common.appName}`,
    },
    description,
    applicationName: dict.common.appName,
    keywords: ["anonymous messages", "Oul", "رسائل مجهولة", "قول"],
    appleWebApp: {
      capable: true,
      title: dict.common.appName,
      statusBarStyle: "black-translucent",
    },
    openGraph: {
      title,
      description,
      type: "website",
      siteName: dict.common.appName,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  };
}

export const viewport: Viewport = {
  colorScheme: "dark light",
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#08070d" },
    { media: "(prefers-color-scheme: light)", color: "#f8f6fc" },
  ],
};

import { ToastProvider } from "@/components/ui/toast";
import SWRegister from "@/components/sw-register";

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const locale = await getLocale();
  const dir = localeDirection[locale];

  return (
    <html
      lang={locale}
      dir={dir}
      className={`${cairo.variable} ${geistSans.variable} ${geistMono.variable} h-full antialiased`}
      data-scroll-behavior="smooth"
    >
      <head>
        <meta
          name="apple-mobile-web-app-title"
          content={locale === "ar" ? "قول" : "Oul"}
        />
        <meta
          name="apple-mobile-web-app-status-bar-style"
          content="black-translucent"
        />
      </head>
      <body className="flex min-h-full flex-col">
        <SWRegister />
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
