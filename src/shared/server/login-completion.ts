import "server-only";

import {
  buildSessionFromContextual,
  enrichSessionWithActorName,
  logAuthEvent,
} from "@ksm/shared/server/auth-flow";
import { callKsm } from "@ksm/shared/server/ksm/client";
import type {
  ContextualLoginResponse,
  DiscoveredContext,
  LoginResponse,
  MfaChallenge,
} from "@ksm/shared/server/ksm/modules/auth";
import { ensureHrmSuperAdmin } from "@ksm/shared/server/orchestration/bootstrap-hrm-superadmin";
import { savePendingMfa, writeSession, type PendingMfaLogin } from "@ksm/shared/server/session";

/**
 * Fin commune des trois chemins de connexion : sélection automatique (login), choix d'un espace
 * (select-context) et confirmation du second facteur (login/mfa). Ils rendaient la même chose,
 * recopiée deux fois par application ; le troisième chemin n'existait pas, si bien qu'un compte
 * au MFA actif ne pouvait pas entrer.
 */

type CatalogOrg = { id: string; shortName?: string; longName?: string; code?: string };

export type CompletionOptions = {
  principal?: string;
  /** Organisation cliquée sur l'écran de choix, si le noyau n'en a pas renvoyé. */
  clientOrgId?: string;
  /** Pour proposer un choix quand les permissions désignent plusieurs organisations. */
  selectionToken?: string;
  discoveredContext?: DiscoveredContext;
  /** Chemin d'origine : seule la connexion directe déduit l'organisation des permissions. */
  origin: "login" | "select";
};

export async function completeLogin(
  contextual: ContextualLoginResponse,
  options: CompletionOptions,
): Promise<Response> {
  const appSession = buildSessionFromContextual(contextual);

  if (options.clientOrgId && !appSession.workspace?.organizationId) {
    appSession.workspace = { tenantId: appSession.user.tenantId, organizationId: options.clientOrgId };
  }

  // Repli : la découverte ne porte une organisation explicite que si la personne y a un profil
  // Business Actor. Pour un employé, on la déduit des portées de ses permissions
  // (#ORGANIZATION:<uuid>).
  if (options.origin === "login" && !appSession.workspace?.organizationId) {
    const orgIdsFromPerms = [
      ...new Set(
        (appSession.user.permissions ?? [])
          .map((p) => /#ORGANIZATION:([0-9a-f-]{36})/.exec(p)?.[1])
          .filter((id): id is string => !!id),
      ),
    ];
    if (orgIdsFromPerms.length > 1 && options.selectionToken && options.discoveredContext) {
      logAuthEvent("login_multi_org_detected", { principal: options.principal, orgCount: orgIdsFromPerms.length });
      let orgDetails: Array<{ organizationId: string; tenantId: string; organizationName?: string; organizationCode?: string }> =
        orgIdsFromPerms.map((id) => ({ organizationId: id, tenantId: appSession.user.tenantId }));
      try {
        const catalog = await callKsm<CatalogOrg[]>("/api/organizations", {}, { session: appSession });
        const byId = new Map(catalog.map((o) => [o.id, o]));
        orgDetails = orgIdsFromPerms.map((id) => {
          const o = byId.get(id);
          return {
            organizationId: id,
            tenantId: appSession.user.tenantId,
            organizationName: o?.shortName ?? o?.longName ?? o?.code,
            organizationCode: o?.code,
          };
        });
      } catch {
        // Catalogue indisponible : le choix reste possible, sans les noms.
      }
      return Response.json({
        ok: true,
        data: {
          step: "select_context" as const,
          selectionToken: options.selectionToken,
          contexts: [{ ...options.discoveredContext, organizations: orgDetails }],
        },
      });
    }
    if (orgIdsFromPerms.length >= 1) {
      appSession.workspace = { tenantId: appSession.user.tenantId, organizationId: orgIdsFromPerms[0]! };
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
        // Catalogue inaccessible : utilisateur au niveau de l'espace, sans organisation.
      }
    }
  }

  await enrichSessionWithActorName(appSession);
  // Premier accès : modèles de rôles RH + promotion du propriétaire en SuperAdmin. Au mieux, et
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

  logAuthEvent(options.origin === "login" ? "login_success" : "context_selected", {
    userId: appSession.user.userId,
    tenantId: appSession.user.tenantId,
    organizationId: appSession.workspace?.organizationId,
    forcePasswordChange: appSession.forcePasswordChange,
  });

  return Response.json({
    ok: true,
    data: {
      step: appSession.forcePasswordChange ? ("change_password" as const) : ("authenticated" as const),
      user: appSession.user,
      workspace: appSession.workspace,
      forcePasswordChange: appSession.forcePasswordChange,
    },
  });
}

/** Met la connexion en attente du code et dit au navigateur de le demander. */
export async function askForMfaCode(
  challenge: MfaChallenge,
  context: Omit<PendingMfaLogin, "mfaToken" | "channel">,
): Promise<Response> {
  const channel = (challenge.channel ?? "EMAIL").toUpperCase();
  const challengeId = await savePendingMfa(
    { ...context, mfaToken: challenge.mfaToken, channel },
    challenge.expiresInSeconds,
  );
  logAuthEvent("login_mfa_required", { principal: context.principal, channel });
  return Response.json({
    ok: true,
    data: { step: "mfa" as const, challengeId, channel, expiresInSeconds: challenge.expiresInSeconds },
  });
}

/**
 * Après confirmation du code, le noyau rend une session dont l'espace et l'organisation choisis ne
 * figurent que dans le jeton. On les y relit (le jeton vient d'arriver du noyau par le canal
 * serveur : il n'y a rien à vérifier, seulement à lire).
 */
export function contextualFromConfirmedMfa(login: LoginResponse): ContextualLoginResponse {
  const claims = readJwtClaims(login.accessToken);
  return {
    selectedTenantId: typeof claims.tid === "string" ? claims.tid : login.tenantId,
    selectedOrganizationId: typeof claims.oid === "string" ? claims.oid : null,
    session: login,
  };
}

function readJwtClaims(token: string): Record<string, unknown> {
  try {
    const payload = token.split(".")[1] ?? "";
    return JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as Record<string, unknown>;
  } catch {
    return {};
  }
}
