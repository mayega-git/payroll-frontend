import { setRequestLocale } from "next-intl/server";

import { ResetPasswordForm } from "@ksm/shared/components/auth/reset-password-form";

export default async function ResetPasswordPage({
  params,
  searchParams,
}: PageProps<"/[locale]/reset-password">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const tokenRaw = (await searchParams).token;
  const token = Array.isArray(tokenRaw) ? tokenRaw[0] : (tokenRaw ?? "");
  return <ResetPasswordForm token={token} />;
}
