import "./globals.css";

import type { Metadata } from "next";
import { Geist, Geist_Mono, Source_Serif_4 } from "next/font/google";
import { headers } from "next/headers";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getMessages, getTranslations } from "next-intl/server";
import { NuqsAdapter } from "nuqs/adapters/next/app";
import { type ReactNode, Suspense } from "react";

import { ViewportNavigationProgress } from "@/components/layout/viewport-navigation-progress";
import { CspNonceProvider } from "@/components/providers/csp-nonce-provider";
import { QueryProvider } from "@/components/providers/query-provider";
import { ThemeProvider } from "@/components/providers/theme-provider";
import { Toaster } from "@/components/ui/toast";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthSignOutListener } from "@/features/auth/components/auth-sign-out-listener";
import { pickMessages, rootClientNamespaces } from "@/i18n/messages";
import { cn } from "@/lib/utils";

const geist = Geist({ subsets: ["latin"], variable: "--font-geist" });
const geistMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-geist-mono",
  preload: false,
});
const sourceSerif = Source_Serif_4({
  subsets: ["latin"],
  variable: "--font-source-serif",
  preload: false,
});

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Metadata");
  return {
    title: { default: "Grihzo", template: "%s | Grihzo" },
    description: t("description"),
    icons: {
      icon: [
        { url: "/brand/favicon.ico", type: "image/x-icon", sizes: "any" },
        { url: "/brand/favicon-16x16.png", type: "image/png", sizes: "16x16" },
        { url: "/brand/favicon-32x32.png", type: "image/png", sizes: "32x32" },
        { url: "/brand/android-chrome-192x192.png", type: "image/png", sizes: "192x192" },
        { url: "/brand/android-chrome-512x512.png", type: "image/png", sizes: "512x512" },
      ],
      shortcut: "/brand/favicon.ico",
      apple: [{ url: "/brand/apple-touch-icon.png", type: "image/png", sizes: "180x180" }],
    },
  };
}

export default async function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  const [locale, messages, requestHeaders] = await Promise.all([getLocale(), getMessages(), headers()]);
  const nonce = requestHeaders.get("x-nonce") ?? undefined;
  const rootMessages = pickMessages(messages, rootClientNamespaces);

  return (
    <html
      lang={locale}
      className={cn("font-sans", geist.variable, geistMono.variable, sourceSerif.variable)}
      suppressHydrationWarning
    >
      <body>
        <CspNonceProvider nonce={nonce}>
          <NuqsAdapter>
            <NextIntlClientProvider messages={rootMessages}>
              <TooltipProvider delay={0}>
                <QueryProvider>
                  <AuthSignOutListener />
                  <ThemeProvider
                    attribute="class"
                    defaultTheme="system"
                    enableSystem
                    disableTransitionOnChange
                    nonce={nonce}
                  >
                    <Toaster>
                      <Suspense fallback={null}>
                        <ViewportNavigationProgress />
                      </Suspense>
                      {children}
                    </Toaster>
                  </ThemeProvider>
                </QueryProvider>
              </TooltipProvider>
            </NextIntlClientProvider>
          </NuqsAdapter>
        </CspNonceProvider>
      </body>
    </html>
  );
}
