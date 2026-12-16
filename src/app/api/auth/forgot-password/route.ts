import "server-only";

import type { NextRequest } from "next/server";

import { logger } from "@ksm/shared/server/logger";
import * as authApi from "@ksm/shared/server/ksm/modules/auth";

/**
 * Self-service password reset — step 1 (employee accounts).
 *
 * Discovers the accounts matching the principal, then issues the reset challenge (which sends the
 * reset email) for each matching context. The response is deliberately <b>neutral</b>: it always
 * says "if an account exists, an email was sent", never revealing whether the principal matched —
 * this prevents account enumeration.
 */
export async function POST(request: NextRequest) {
  const body = (await request.json().catch(() => ({}))) as { principal?: string };
  const principal = String(body.principal ?? "").trim();
  if (!principal) {
    return Response.json(
      { ok: false, status: 400, errorCode: "VALIDATION_ERROR", message: "principal is required" },
      { status: 400 },
    );
  }

  try {
    const discovery = await authApi.forgotPassword(principal);
    if (discovery.matchingAccountCount > 0 && discovery.contexts.length > 0) {
      // Issue a reset for every matching context (a user may exist in several organisations).
      await Promise.allSettled(
        discovery.contexts.map((ctx) =>
          authApi.issuePasswordReset({ selectionToken: discovery.selectionToken, contextId: ctx.contextId }),
        ),
      );
    }
  } catch (cause) {
    // Swallow: a failure here must not reveal whether the account exists. Log server-side only.
    logger.warn({ cause }, "auth.forgot_password_failed");
  }

  // Always neutral.
  return Response.json({ ok: true, data: { sent: true } });
}
