import "server-only";

import { authenticatedRoute } from "@ksm/shared/server/handlers";
import { getPayrollOnboardingManifest } from "@ksm/shared/server/ksm/modules/payroll-onboarding";

export async function GET() {
  return authenticatedRoute(async (session) => {
    const data = await getPayrollOnboardingManifest(session);
    return Response.json({ ok: true, data });
  });
}
