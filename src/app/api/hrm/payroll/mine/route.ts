import "server-only";

import { authenticatedRoute } from "@ksm/shared/server/handlers";
import * as payrollApi from "@ksm/shared/server/ksm/modules/payroll";

export async function GET() {
  return authenticatedRoute(async (session) => {
    const data = await payrollApi.listMyPayslips(session);
    return Response.json({ ok: true, data });
  });
}
