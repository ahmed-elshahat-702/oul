import type { Metadata } from "next";
import { Cairo } from "next/font/google";
import { Geist, Geist_Mono } from "next/font/google";
import { getLocale } from "@/lib/get-locale";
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

export const metadata: Metadata = {
  title: "قول - أرسل واستقبل رسائل مجهولة",
  description:
    "منصة للرسائل المجهولة - أنشئ حسابك واحصل على رابط خاص لاستقبال رسائل مجهولة من أي شخص",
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
    >
      <head>
        <meta
          name="apple-mobile-web-app-title"
          content={locale === "ar" ? "قول" : "Oul"}
        />
      </head>
      <body className="min-h-full flex flex-col">
        <SWRegister />
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
