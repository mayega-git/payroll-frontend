import "server-only";

import type { NextRequest } from "next/server";

import { requirePermissionRoute } from "@ksm/shared/server/handlers";
import * as payrollApi from "@ksm/shared/server/ksm/modules/payroll";

export async function POST(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  return requirePermissionRoute("hrm:payroll:run", async (session) => {
    const data = await payrollApi.markFinalSettlementPaid(id, session);
    return Response.json({ ok: true, data });
  });
}
