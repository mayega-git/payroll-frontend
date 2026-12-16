import type { Metadata } from "next";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { Toaster } from "sonner";

import { QueryProvider } from "@ksm/shared/components/providers/query-provider";
import { OfflineIndicator } from "@ksm/shared/components/pwa/offline-indicator";
import { ServiceWorkerRegistrar } from "@ksm/shared/components/pwa/service-worker-registrar";
import { routing } from "@ksm/shared/i18n/routing";

import "@ksm/shared/styles/globals.css";

export const metadata: Metadata = {
  title: {
    default: "KSM Paie",
    template: "%s · KSM Paie",
  },
  description: "Gestion de la paie — KSM Paie",
};

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({
  children,
  params,
}: LayoutProps<"/[locale]">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }
  setRequestLocale(locale);

  return (
    <html lang={locale} suppressHydrationWarning>
      <body className="min-h-screen bg-bg text-ink antialiased">
        <NextIntlClientProvider>
          <QueryProvider>
            <div className="relative z-10">{children}</div>
            <Toaster richColors position="top-right" closeButton />
            <OfflineIndicator />
            <ServiceWorkerRegistrar />
          </QueryProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
