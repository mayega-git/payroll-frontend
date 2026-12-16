import "server-only";

import { authenticatedRoute } from "@ksm/shared/server/handlers";
import * as expensesApi from "@ksm/shared/server/ksm/modules/expenses";
import * as missionsApi from "@ksm/shared/server/ksm/modules/missions";
import { findMyEmployee } from "@ksm/shared/server/orchestration/find-my-employee";

/**
 * Payroll-app mirror of the HRM in-app notifications route. The shared topbar
 * component calls `/api/hrm/notifications`; without this route the payroll app
 * returned 404 for every user holding mission/expense permissions.
 */
export async function GET() {
  return authenticatedRoute(async (session) => {
    const owned = new Set(session.user.permissions ?? []);
    const canAccept = owned.has("hrm:mission:accept");
    const canManageMissions = owned.has("hrm:mission:manage");
    const canManageExpenses = owned.has("hrm:expense:manage");

    let pendingAcceptance = 0;
    let declined = 0;
    let expensesToApprove = 0;

    if (canAccept) {
      const me = await findMyEmployee(session);
      if (me) {
        try {
          const orders = await missionsApi.listMissionOrdersByEmployee(me.id, session);
          pendingAcceptance = orders.filter((o) => o.status === "PENDING_ACCEPTANCE").length;
        } catch {
          // ignore
        }
      }
    }

    if (canManageMissions) {
      try {
        const orders = await missionsApi.listDeclined(session);
        declined = orders.length;
      } catch {
        // ignore
      }
    }

    if (canManageExpenses) {
      try {
        const reports = await expensesApi.listAllExpenseReports(session, { status: "SUBMITTED" });
        expensesToApprove = reports.length;
      } catch {
        // ignore
      }
    }

    return Response.json({
      ok: true,
      data: {
        total: pendingAcceptance + declined + expensesToApprove,
        buckets: { pendingAcceptance, declined, expensesToApprove },
      },
    });
  });
}
