import { setRequestLocale } from "next-intl/server";

import { AuthShell } from "@ksm/shared/components/auth/auth-shell";

export default async function AuthLayout({
  children,
  params,
}: LayoutProps<"/[locale]">) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <AuthShell variant="paie" appName="KSM Paie">
      {children}
    </AuthShell>
  );
}
