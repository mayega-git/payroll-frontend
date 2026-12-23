import { headers } from "next/headers";
import { setRequestLocale } from "next-intl/server";
import { redirect } from "next/navigation";

import { resolveCrossAppOrigin, resolveLandingDestination } from "@ksm/shared/lib/roles";
import { readSession } from "@ksm/shared/server/session";

/** Post-login dispatcher: the shared auth flow lands on `/dashboard`; here we
 *  forward to the signed-in role's home. In the Payroll app that's the
 *  Gestionnaire de paie workspace. */
export default async function DashboardPage({ params }: PageProps<"/[locale]/dashboard">) {
  const { locale } = await params;
  setRequestLocale(locale);

  const session = await readSession();
  if (!session) redirect("/login");

  const { home, crossApp } = resolveLandingDestination(
    session.user.roles,
    session.user.permissions,
    true,
  );

  if (!crossApp) {
    redirect(home);
  }

  // The user's role belongs to the HRM app and has no payroll permissions.
  const hdrs = await headers();
  const host = hdrs.get("x-forwarded-host") ?? hdrs.get("host") ?? "localhost:3001";
  const proto = hdrs.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  const hrmOrigin = resolveCrossAppOrigin(
    false,
    `${proto}://${host}`,
    process.env.NEXT_PUBLIC_HRM_APP_URL,
  );
  redirect(`${hrmOrigin}/${locale}${home}`);
}
