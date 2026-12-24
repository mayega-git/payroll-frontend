import "server-only";

import { handleRoute } from "@ksm/shared/server/api-response";
import { logAuthEvent } from "@ksm/shared/server/auth-flow";
import { callKsm } from "@ksm/shared/server/ksm/client";
import { ssoLogoutUrl } from "@ksm/shared/server/sso/sso-routes";
import { readSession, destroySession } from "@ksm/shared/server/session";

export async function POST() {
  return handleRoute(async () => {
    const session = await readSession();
    if (session) {
      logAuthEvent("logout", { userId: session.user.userId });
    }
    if (session?.refreshToken) {
      await callKsm("/api/auth/logout", { method: "POST", body: { refreshToken: session.refreshToken } }, { session })
        .catch(() => logAuthEvent("logout_revoke_failed", { userId: session.user.userId }));
    }
    // Toujours fermer aussi la session du portail : sinon « Se connecter » reconnecterait sans rien demander.
    const logoutUrl = ssoLogoutUrl();
    await destroySession();
    return Response.json({ ok: true, data: { ok: true, logoutUrl } });
  });
}
