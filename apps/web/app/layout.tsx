import { BRAND } from "@presswin/shared";
import type { Metadata, Viewport } from "next";
import { Anton } from "next/font/google";
import type { ReactNode } from "react";
import { I18nProvider } from "@/components/i18n-provider";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { dirOf } from "@/lib/i18n";
import { getLocale, getT } from "@/lib/i18n/server";
import "./globals.css";

const display = Anton({ weight: "400", subsets: ["latin", "latin-ext"], variable: "--font-display", display: "swap" });

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return {
    title: { default: `${BRAND.name}: ${BRAND.tagline}`, template: `%s | ${BRAND.name}` },
    description: t("Prize campaigns anyone can check, built on Stellar. Testnet MVP."),
    icons: { icon: "/icon.svg" },
  };
}

export const viewport: Viewport = { themeColor: "#e8d7b8", colorScheme: "light" };

export default async function RootLayout({ children }: { children: ReactNode }) {
  const locale = await getLocale();
  const t = await getT();
  return (
    <html lang={locale} dir={dirOf(locale)} className={display.variable}>
      <body className="flex min-h-dvh flex-col font-sans">
        <I18nProvider locale={locale}>
          <a href="#content" className="sr-only rounded-full bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground focus:not-sr-only focus:absolute focus:start-3 focus:top-3 focus:z-10">
            {t("Skip to content")}
          </a>
          <SiteHeader />
          <main id="content" className="flex-1">{children}</main>
          <SiteFooter />
        </I18nProvider>
      </body>
    </html>
  );
}
