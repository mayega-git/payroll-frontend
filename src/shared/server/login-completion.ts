import "server-only";

import {
  buildSessionFromContextual,
  enrichSessionWithActorName,
  logAuthEvent,
} from "@ksm/shared/server/auth-flow";
import { isSystemAdmin, readOnlyPermissions, writableRoleCodes } from "@ksm/shared/lib/roles";
import { callKsm } from "@ksm/shared/server/ksm/client";
import { listRoles } from "@ksm/shared/server/ksm/modules/admin";
import type { ContextualLoginResponse } from "@ksm/shared/server/ksm/modules/auth";
import { ensureHrmSuperAdmin } from "@ksm/shared/server/orchestration/bootstrap-hrm-superadmin";
import { writeSession } from "@ksm/shared/server/session";

type CatalogOrg = { id: string; shortName?: string; longName?: string; code?: string };

/** Ouvre la session du site à partir de ce que le Noyau a rendu au retour du portail. */
export async function completeLogin(
  contextual: ContextualLoginResponse,
  options: { refreshToken?: string; agencyId?: string },
): Promise<void> {
  const appSession = buildSessionFromContextual(contextual);

  // Espace sans organisation choisie sur le portail : on la déduit des permissions
  // (#ORGANIZATION:<uuid>), sinon du catalogue.
  if (!appSession.workspace?.organizationId) {
    const fromPermissions = (appSession.user.permissions ?? [])
      .map((p) => /#ORGANIZATION:([0-9a-f-]{36})/.exec(p)?.[1])
      .find(Boolean);
    if (fromPermissions) {
      appSession.workspace = { tenantId: appSession.user.tenantId, organizationId: fromPermissions };
    } else {
      try {
        const orgs = await callKsm<CatalogOrg[]>("/api/organizations", {}, { session: appSession });
        const first = orgs[0];
        if (first?.id) {
          appSession.workspace = {
            tenantId: appSession.user.tenantId,
            organizationId: first.id,
            organizationName: first.shortName ?? first.longName ?? first.code,
          };
        }
      } catch {
        // Sans catalogue, la session s'ouvre sans organisation, comme avant.
      }
    }
  }

  // La session a été construite en consultation seule : on rend les droits des rôles qu'il s'est donnés.
  if (isSystemAdmin(appSession.user.roles)) {
    const wanted = writableRoleCodes(appSession.user.roles);
    // Si la liste des rôles ne répond pas, il reste en consultation seule.
    const roles = await listRoles(appSession).catch(() => []);
    appSession.user.permissions = readOnlyPermissions(
      appSession.user.roles,
      contextual.session.authorities ?? [],
      roles.filter((role) => wanted.includes(role.code)).flatMap((role) => role.permissions ?? []),
    );
  }

  appSession.refreshToken = options.refreshToken;
  if (options.agencyId && appSession.workspace) appSession.workspace.agencyId = options.agencyId;

  await enrichSessionWithActorName(appSession);
  // Premier accès : modèles de rôles Ressources Humaines + promotion du propriétaire en SuperAdmin. Au mieux, et
  // avant writeSession pour que le drapeau soit enregistré.
  const bootstrap = await ensureHrmSuperAdmin(appSession);
  await writeSession(appSession);

  if (bootstrap.ran) {
    logAuthEvent("hrm_bootstrap", {
      userId: appSession.user.userId,
      tenantId: appSession.user.tenantId,
      rolesProvisioned: bootstrap.rolesProvisioned,
      assignedSuperAdmin: bootstrap.assignedSuperAdmin,
      needsReconnect: bootstrap.needsReconnect,
    });
  }

  logAuthEvent("login_success", {
    userId: appSession.user.userId,
    tenantId: appSession.user.tenantId,
    organizationId: appSession.workspace?.organizationId,
  });
}
