import { setRequestLocale } from "next-intl/server";
import { redirect } from "next/navigation";

import { SelectContextForm } from "@ksm/shared/components/auth/select-context-form";
import { readSession } from "@ksm/shared/server/session";

export default async function SelectContextPage({ params }: PageProps<"/[locale]/select-context">) {
  const { locale } = await params;
  setRequestLocale(locale);

  const session = await readSession();
  if (session) {
    redirect("/dashboard");
  }

  return <SelectContextForm />;
}
