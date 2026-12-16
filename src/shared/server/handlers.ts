import "server-only";

import { handleRoute } from "@ksm/shared/server/api-response";
import { readSession } from "@ksm/shared/server/session";
import type { AppSession } from "@ksm/shared/lib/types/auth";

/**
 * Wraps a Route Handler with: authentication guard + standard error mapping.
 * The inner function receives the live session, guaranteed non-null.
 *
 *   export async function GET() {
 *     return authenticatedRoute(async (session) => myModule.something(session));
 *   }
 */
export function authenticatedRoute<T>(
  handler: (session: AppSession) => Promise<T> | T,
): Promise<Response> {
  return handleRoute(async () => {
    const session = await readSession();
    if (!session) {
      return Response.json(
        {
          ok: false,
          status: 401,
          errorCode: "UNAUTHORIZED",
          message: "Not authenticated",
        },
        { status: 401 },
      );
    }
    return handler(session);
  });
}

/**
 * Same as authenticatedRoute but also asserts the session holds at least one of
 * the required permission codes (the same check is enforced server-side by KSM).
 */
const ADMINISTRATION_SUPERSETS = ["tenant:admin", "iam:admin", "system:admin"];

export function requirePermissionRoute<T>(
  required: string | string[],
  handler: (session: AppSession) => Promise<T> | T,
): Promise<Response> {
  const list = Array.isArray(required) ? required : [required];
  return authenticatedRoute(async (session) => {
    // Session permissions come scoped from KSM (e.g. "hrm:expense:read#ORGANIZATION:<uuid>").
    // Compare on the bare code so a manage-foo grant matches a manage-foo gate
    // regardless of scope.
    const owned = new Set(
      (session.user.permissions ?? []).map((p) => p.split("#")[0] ?? p),
    );
    // Mirrors KSM's BusinessAccessPolicy: every `administration:*` gate also
    // accepts tenant:admin, iam:admin and system:admin. Tenant owners (role
    // OWNER) carry tenant:admin but not the fine-grained administration codes.
    const accepted = list.some((perm) => perm.startsWith("administration:"))
      ? [...list, ...ADMINISTRATION_SUPERSETS]
      : list;
    if (!accepted.some((perm) => owned.has(perm))) {
      return Response.json(
        {
          ok: false,
          status: 403,
          errorCode: "FORBIDDEN",
          message: `Missing one of: ${list.join(", ")}`,
        },
        { status: 403 },
      );
    }
    return handler(session);
  });
}
