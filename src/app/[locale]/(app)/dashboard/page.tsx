import { setRequestLocale } from "next-intl/server";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { hasPayrollWorkspaceAccess, roleHomePath } from "@ksm/shared/lib/roles";
import { readSession } from "@ksm/shared/server/session";

/** Post-login dispatcher: the shared auth flow lands on `/dashboard`; here we
 *  forward to the signed-in role's home. In the Payroll app that's the
 *  Gestionnaire de paie workspace. */
export default async function DashboardPage({ params }: PageProps<"/[locale]/dashboard">) {
  const { locale } = await params;
  setRequestLocale(locale);

  const session = await readSession();
  if (!session) redirect("/login");

  const home = roleHomePath(session.user.roles, session.user.permissions);

  // Payroll app hosts the payroll-manager workspace and also accepts
  // cross-role users (HR_ADMIN, ACCOUNTANT) who participate in the
  // payroll validation/approval workflow.
  if (home === "/dashboard" || home.startsWith("/payroll-manager") ||
      hasPayrollWorkspaceAccess(session.user.permissions)) {
    redirect(home === "/dashboard" || !home.startsWith("/payroll-manager")
      ? "/payroll-manager/dashboard"
      : home);
  }

  // The user's role belongs to the HRM app and has no payroll permissions.
  const t = await getTranslations({ locale, namespace: "common" });
  const hrmAppUrl =
    process.env.NEXT_PUBLIC_HRM_APP_URL ??
    (process.env.NODE_ENV === "development" ? "http://localhost:3002" : null);

  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4 text-center">
      <p className="text-[15px] text-ink-2">{t("wrongApp.payrollMessage")}</p>
      {hrmAppUrl && (
        <a
          href={`${hrmAppUrl}/${locale}/dashboard`}
          className="inline-flex items-center gap-2 rounded-[12px] bg-orange-500 px-5 py-3 text-[14px] font-semibold text-white shadow-sm transition hover:bg-orange-600"
        >
          {t("wrongApp.goToHrm")}
        </a>
      )}
    </div>
  );
}
