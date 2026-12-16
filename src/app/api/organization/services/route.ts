import "server-only";

import { requirePermissionRoute } from "@ksm/shared/server/handlers";
import * as orgApi from "@ksm/shared/server/ksm/modules/organization";

/** Platform services the current organization is subscribed to — used to tell a standalone-payroll
 *  tenant from one that also runs HRM (feature-gating in the payroll sidebar). */
export async function GET() {
  return requirePermissionRoute("hrm:payroll:read", async (session) => {
    const orgId = session.workspace?.organizationId;
    if (!orgId) {
      return Response.json(
        { ok: false, status: 400, errorCode: "ORGANIZATION_CONTEXT_REQUIRED", message: "No organization in context" },
        { status: 400 },
      );
    }
    const data = await orgApi.getOrganizationServices(orgId, session);
    return Response.json({ ok: true, data });
  });
}
