import { setRequestLocale } from "next-intl/server";
import { redirect } from "next/navigation";

import { MfaForm } from "@ksm/shared/components/auth/mfa-form";
import { readSession } from "@ksm/shared/server/session";

export default async function VerifyPage({ params }: PageProps<"/[locale]/verify">) {
  const { locale } = await params;
  setRequestLocale(locale);

  const session = await readSession();
  if (session) {
    redirect("/dashboard");
  }

  return <MfaForm />;
}
