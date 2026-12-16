import { redirect } from "next/navigation";

import { entitledSlugs, hasPayrollWorkspaceAccess, roleHomePath } from "@ksm/shared/lib/roles";
import { readSession } from "@ksm/shared/server/session";

// Namespace guard: reachable by payroll-managers AND cross-role users
// (HR_ADMIN, ACCOUNTANT) who participate in the validation/approval workflow.
export default async function Layout({ children }: LayoutProps<"/[locale]/payroll-manager">) {
  const session = await readSession();
  if (!session) redirect("/login");
  const entitled = entitledSlugs(session.user.roles, session.user.permissions).includes("payroll-manager");
  if (!entitled && !hasPayrollWorkspaceAccess(session.user.permissions))
    redirect(roleHomePath(session.user.roles, session.user.permissions));
  return <>{children}</>;
}
