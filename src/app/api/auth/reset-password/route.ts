import "server-only";

import type { NextRequest } from "next/server";

import { handleRoute } from "@ksm/shared/server/api-response";
import * as authApi from "@ksm/shared/server/ksm/modules/auth";

/**
 * Self-service password reset — step 3: complete the reset with the token from the email link
 * and the new password. Unauthenticated (the token is the proof of identity).
 */
export async function POST(request: NextRequest) {
  return handleRoute(async () => {
    const body = (await request.json().catch(() => ({}))) as {
      token?: string;
      newPassword?: string;
    };
    const resetToken = String(body.token ?? "");
    const newPassword = String(body.newPassword ?? "");
    if (!resetToken || !newPassword) {
      return Response.json(
        { ok: false, status: 400, errorCode: "VALIDATION_ERROR", message: "token and newPassword are required" },
        { status: 400 },
      );
    }
    const account = await authApi.resetPassword({ resetToken, newPassword });
    return Response.json({ ok: true, data: account });
  });
}
