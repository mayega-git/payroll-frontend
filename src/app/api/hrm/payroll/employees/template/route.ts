import "server-only";

import { requirePermissionRoute } from "@ksm/shared/server/handlers";
import * as api from "@ksm/shared/server/ksm/modules/payroll-employees";

export async function GET() {
  return requirePermissionRoute("hrm:payroll:read", async (session) => {
    const data = await api.getPayrollEmployeesCsvTemplate(session);
    return Response.json({ ok: true, data });
  });
}
