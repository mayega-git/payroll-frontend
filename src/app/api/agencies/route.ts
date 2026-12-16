import "server-only";

import { requirePermissionRoute } from "@ksm/shared/server/handlers";
import * as orgApi from "@ksm/shared/server/ksm/modules/organization";

/** Agencies of the current organization — used by the payroll cycle launch wizard. */
export async function GET() {
  return requirePermissionRoute("hrm:payroll:read", async (session) => {
    const orgId = session.workspace?.organizationId;
    if (!orgId) {
      return Response.json(
        { ok: false, status: 400, errorCode: "ORGANIZATION_CONTEXT_REQUIRED", message: "No organization in context" },
        { status: 400 },
      );
    }
    const data = await orgApi.listAgencies(orgId, session);
    return Response.json({ ok: true, data });
  });
}
