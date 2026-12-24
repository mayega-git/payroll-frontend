import type { NextRequest } from "next/server";

import { ssoCallbackRoute } from "@ksm/shared/server/sso/sso-routes";

export async function GET(request: NextRequest) {
  return ssoCallbackRoute(request);
}
