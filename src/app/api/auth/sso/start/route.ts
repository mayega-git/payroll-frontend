import type { NextRequest } from "next/server";

import { ssoStartRoute } from "@ksm/shared/server/sso/sso-routes";

export async function GET(request: NextRequest) {
  return ssoStartRoute(request);
}
