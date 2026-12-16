import "server-only";

import type { NextRequest } from "next/server";

import { fail, handleRoute } from "@ksm/shared/server/api-response";
import { decideAfterDiscover, logAuthEvent } from "@ksm/shared/server/auth-flow";
import * as authApi from "@ksm/shared/server/ksm/modules/auth";
import { askForMfaCode, completeLogin, contextualFromConfirmedMfa } from "@ksm/shared/server/login-completion";
import { clearPendingMfa, readPendingMfa } from "@ksm/shared/server/session";

/**
 * Routes de connexion, communes aux fronts RH et Paie (elles étaient recopiées dans chacun).
 *
 *   POST /api/auth/login           email + mot de passe
 *   POST /api/auth/select-context  choix d'un espace / d'une organisation
 *   POST /api/auth/login/mfa       code du second facteur
 *
 * Les deux premières peuvent répondre `step: "mfa"` : le noyau exige alors un code (compte au MFA
 * actif, ce qui est le cas de tout Business Actor).
 */

export function loginRoute(request: NextRequest): Promise<Response> {
  return handleRoute(async () => {
    const body = (await request.json()) as { email?: string; password?: string };
    const principal = String(body.email ?? "").trim().toLowerCase();
    const password = String(body.password ?? "");
    if (!principal || !password) {
      return fail(400, "VALIDATION_ERROR", "email and password are required");
    }

    const discovery = await authApi.discoverContexts({ principal, password });
    const decision = decideAfterDiscover(discovery.selectionToken, discovery.contexts);

    if (decision.kind === "noAccess") {
      logAuthEvent("login_no_access", { principal });
      return fail(403, "NO_ACCESSIBLE_CONTEXT", "No accessible workspace found.");
    }

    if (decision.kind === "needsSelection") {
      logAuthEvent("login_needs_selection", { principal, contextCount: decision.contexts.length });
      return Response.json({
        ok: true,
        data: {
          step: "select_context" as const,
          selectionToken: decision.selectionToken,
          contexts: decision.contexts,
        },
      });
    }

    const selected = await authApi.selectContext({
      selectionToken: discovery.selectionToken,
      contextId: decision.contextId,
      organizationId: decision.organizationId,
    });
    const context = {
      origin: "login" as const,
      principal,
      selectionToken: discovery.selectionToken,
      discoveredContext: discovery.contexts[0],
    };
    if (authApi.isMfaChallenge(selected)) {
      return askForMfaCode(selected, context);
    }
    return completeLogin(selected, context);
  });
}

export function selectContextRoute(request: NextRequest): Promise<Response> {
  return handleRoute(async () => {
    const body = (await request.json()) as {
      selectionToken?: string;
      contextId?: string;
      organizationId?: string;
    };
    const selectionToken = String(body.selectionToken ?? "");
    const contextId = String(body.contextId ?? "");
    if (!selectionToken || !contextId) {
      return fail(400, "VALIDATION_ERROR", "selectionToken and contextId are required");
    }

    const clientOrgId = body.organizationId ? String(body.organizationId) : undefined;
    // L'organisation cliquée n'est pas transmise au noyau (comportement d'origine) : pour un
    // employé, elle vient de ses permissions et ne figure pas dans l'annuaire des accès.
    const selected = await authApi.selectContext({ selectionToken, contextId });
    const context = { origin: "select" as const, clientOrgId };
    if (authApi.isMfaChallenge(selected)) {
      return askForMfaCode(selected, context);
    }
    return completeLogin(selected, context);
  });
}

export function confirmMfaRoute(request: NextRequest): Promise<Response> {
  return handleRoute(async () => {
    const body = (await request.json()) as { challengeId?: string; code?: string };
    const challengeId = String(body.challengeId ?? "");
    const code = String(body.code ?? "").replace(/\s+/g, "");
    if (!challengeId || !code) {
      return fail(400, "VALIDATION_ERROR", "challengeId and code are required");
    }

    const pending = await readPendingMfa(challengeId);
    if (!pending) {
      return fail(410, "MFA_CHALLENGE_EXPIRED", "MFA challenge expired.");
    }

    // Une erreur (code faux) laisse le défi en place : la personne peut corriger sa saisie, le
    // noyau plafonne lui-même le nombre d'essais.
    const login = await authApi.confirmLoginMfa({ mfaToken: pending.mfaToken, code });
    await clearPendingMfa(challengeId);

    return completeLogin(contextualFromConfirmedMfa(login), {
      origin: pending.origin,
      principal: pending.principal,
      clientOrgId: pending.clientOrgId,
      selectionToken: pending.selectionToken,
      discoveredContext: pending.discoveredContext,
    });
  });
}
