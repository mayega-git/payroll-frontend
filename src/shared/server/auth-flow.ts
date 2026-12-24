import "server-only";

import type {
  ContextualLoginResponse,
  LoginResponse,
  UserOrganizationAccess,
} from "@ksm/shared/server/ksm/modules/auth";
import { getMyBusinessActor } from "@ksm/shared/server/ksm/modules/actors";
import { logger } from "@ksm/shared/server/logger";
import type { AppSession, SessionUser, WorkspaceContext } from "@ksm/shared/lib/types/auth";
import { readOnlyPermissions } from "@ksm/shared/lib/roles";

export function pickPrimaryOrganization(
  organizations: UserOrganizationAccess[],
): UserOrganizationAccess | undefined {
  return organizations[0];
}

export function buildSessionFromContextual(
  contextual: ContextualLoginResponse,
): AppSession {
  return buildSession(
    contextual.session,
    contextual.selectedTenantId,
    contextual.selectedOrganizationId ?? undefined,
  );
}

export function buildSession(
  login: LoginResponse,
  tenantIdOverride?: string,
  organizationIdOverride?: string,
): AppSession {
  const tenantId = tenantIdOverride ?? login.tenantId;
  const primaryOrg =
    pickPrimaryOrganization(login.organizations ?? []) ?? null;
  const organizationId = organizationIdOverride ?? primaryOrg?.organizationId;
  const workspace: WorkspaceContext | undefined = organizationId
    ? {
        tenantId,
        organizationId,
        organizationName: primaryOrg?.organizationName,
        agencyId: primaryOrg?.agencyId,
        agencyName: primaryOrg?.agencyName,
      }
    : undefined;

  const roles = deriveRoles(primaryOrg, login.authorities);
  const user: SessionUser = {
    userId: login.id,
    actorId: login.actorId,
    tenantId,
    email: login.email,
    fullName: deriveFullName(login),
    permissions: readOnlyPermissions(roles, Array.from(new Set(login.authorities ?? []))),
    roles,
  };

  const expiresAt =
    Math.floor(Date.now() / 1000) + Math.max(60, login.expiresInSeconds || 3600);

  return {
    accessToken: login.accessToken,
    expiresAt,
    user,
    workspace,
    forcePasswordChange: login.forcePasswordChange === true,
    csrfToken: cryptoRandom(),
  };
}

function deriveFullName(login: LoginResponse): string {
  if (login.username && /\s/.test(login.username)) return login.username;
  if (login.email) {
    const local = login.email.split("@")[0] ?? login.email;
    return local.split(/[._-]/).map(capitalize).join(" ");
  }
  return login.username ?? "User";
}

function deriveRoles(
  org?: UserOrganizationAccess | null,
  authorities?: string[],
): string[] {
  if (org?.roleCodes?.length) return org.roleCodes;
  if (!authorities?.length) return [];
  return authorities
    .filter((a) => a.startsWith("ROLE_"))
    .map((a) => a.slice(5));
}

function capitalize(s: string): string {
  return s.length === 0 ? s : s[0]!.toUpperCase() + s.slice(1);
}

function cryptoRandom(): string {
  // Edge-runtime safe random
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return (crypto as Crypto).randomUUID();
  }
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

/**
 * Best-effort: fetch the actor's name from actor-core and populate
 * firstName / lastName / fullName on the session user. This makes
 * greetings like "Bonjour, Jordan" work with the real name instead of
 * a derivation from the email address.
 */
export async function enrichSessionWithActorName(session: AppSession): Promise<void> {
  try {
    const actor = await getMyBusinessActor(session);
    if (actor?.name) {
      const parts = actor.name.trim().split(/\s+/);
      session.user.firstName = parts[0] ?? actor.name;
      session.user.lastName = parts.slice(1).join(" ") || undefined;
      session.user.fullName = actor.name;
    }
  } catch {
    // Non-critical — keep the email-derived name.
  }
}

export function logAuthEvent(event: string, fields: Record<string, unknown>): void {
  logger.info({ event, ...fields }, `auth.${event}`);
}
