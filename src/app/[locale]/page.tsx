import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { redirect } from "@ksm/shared/i18n/navigation";
import { readSession } from "@ksm/shared/server/session";

import { Landing } from "@/components/marketing/landing";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "paieLanding" });
  return {
    title: `KSM Paie — ${t("compliance.title")}`,
    description: t("hero.sub"),
  };
}

/** Signed-in users go straight to their workspace; everyone else sees the
 *  marketing landing for KSM Paie. */
export default async function PayrollHome({ params }: PageProps<"/[locale]">) {
  const { locale } = await params;
  setRequestLocale(locale);

  const session = await readSession();
  if (session) {
    redirect({ href: "/payroll-manager/dashboard", locale });
  }

  return <Landing />;
}
