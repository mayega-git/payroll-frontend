import "server-only";

import { callKsm } from "@ksm/shared/server/ksm/client";

/* ---------------------------- Types ---------------------------- */

export type LoginInput = { principal: string; password: string };

export type DiscoverContextsResponse = {
  selectionToken: string;
  expiresInSeconds: number;
  contexts: DiscoveredContext[];
};

export type DiscoveredContext = {
  contextId: string;
  tenantId: string;
  userId: string;
  actorId: string;
  organizations: UserOrganizationAccess[];
};

export type UserOrganizationAccess = {
  organizationId: string;
  tenantId: string;
  organizationName?: string;
  organizationCode?: string;
  agencyId?: string;
  agencyName?: string;
  roleCodes?: string[];
  authorities?: string[];
};

export type LoginResponse = {
  id: string;
  tenantId: string;
  actorId: string;
  username: string;
  email: string;
  phoneNumber?: string | null;
  authProvider: string;
  status: string;
  plan: string;
  onboardingStatus: string;
  onboardingStep: number;
  accountType?: string | null;
  businessType?: string | null;
  emailVerified: boolean;
  phoneVerified: boolean;
  mfaEnabled: boolean;
  mfaChannel?: string | null;
  forcePasswordChange: boolean;
  accessToken: string;
  sessionToken: string;
  tokenType: string;
  expiresInSeconds: number;
  authorities: string[];
  organizations: UserOrganizationAccess[];
};

export type ContextualLoginResponse = {
  selectedTenantId: string;
  selectedOrganizationId?: string | null;
  session: LoginResponse;
};

export type UserAccountResponse = LoginResponse;

export type IdentifyResponse = {
  principal: string;
  accountExists: boolean;
  recommendedAction: "SIGN_IN_PASSWORD" | "SIGN_UP";
  matchedAccountCount: number;
};

/* ---------------------------- Calls ---------------------------- */

export function identify(principal: string) {
  return callKsm<IdentifyResponse>(
    "/api/auth/identify",
    { method: "POST", body: { principal }, authenticated: false },
  );
}

export function discoverContexts(input: LoginInput) {
  return callKsm<DiscoverContextsResponse>(
    "/api/auth/discover-contexts",
    { method: "POST", body: input, authenticated: false },
  );
}

/**
 * Défi de second facteur : le noyau le rend (HTTP 202) au lieu d'une session quand le compte a le
 * MFA actif — tout Business Actor, et tout administrateur. Il faut alors confirmer le code reçu
 * avec `confirmLoginMfa`.
 */
export type MfaChallenge = {
  nextStep: "CONFIRM_MFA";
  mfaToken: string;
  channel?: string | null;
  codePreview?: string | null;
  expiresInSeconds: number;
};

export function isMfaChallenge(value: unknown): value is MfaChallenge {
  const v = value as Partial<MfaChallenge> | null;
  return !!v && v.nextStep === "CONFIRM_MFA" && typeof v.mfaToken === "string";
}

export function selectContext(input: {
  selectionToken: string;
  contextId: string;
  organizationId?: string;
}) {
  return callKsm<ContextualLoginResponse | MfaChallenge>(
    "/api/auth/select-context",
    { method: "POST", body: input, authenticated: false },
  );
}

/**
 * Confirme le code du second facteur. Le noyau rend une session portée par l'espace choisi avant le
 * défi ; cet espace n'est que dans le jeton (claims `tid` / `oid`), `tenantId` désignant l'espace
 * « maison » du compte.
 */
export function confirmLoginMfa(input: { mfaToken: string; code: string }) {
  return callKsm<LoginResponse>(
    "/api/auth/login/mfa/confirm",
    { method: "POST", body: input, authenticated: false },
  );
}

export function logout() {
  // KSM does not currently provide a logout endpoint — sessions are stateless JWTs.
  // The BFF simply clears its own cookie. No KSM call needed.
  return Promise.resolve();
}

// ── Self-service password reset (forgot password) ──────────────────────────────

export type PasswordResetContext = {
  contextId: string;
  tenantId?: string;
  organizationId?: string;
  organizationName?: string;
};

export type ForgotPasswordResponse = {
  principal: string;
  matchingAccountCount: number;
  selectionToken: string;
  contexts: PasswordResetContext[];
};

/** Step 1: discover the accounts/contexts matching a principal (email/username). Unauthenticated. */
export function forgotPassword(principal: string) {
  return callKsm<ForgotPasswordResponse>(
    "/api/auth/forgot-password",
    { method: "POST", body: { principal }, authenticated: false },
  );
}

/** Step 2: issue the reset challenge for a chosen context — sends the reset email. Unauthenticated. */
export function issuePasswordReset(input: { selectionToken: string; contextId: string }) {
  return callKsm<{ deliveryMode: string; challengeTokenPreview: string; expiresInSeconds: number }>(
    "/api/auth/password-reset/issue",
    { method: "POST", body: input, authenticated: false },
  );
}

/** Step 3: complete the reset with the token from the email + the new password. Unauthenticated. */
export function resetPassword(input: { resetToken: string; newPassword: string }) {
  return callKsm<UserAccountResponse>(
    "/api/auth/reset-password",
    { method: "POST", body: input, authenticated: false },
  );
}

export function getMe(accessToken: string, tenantId: string, organizationId?: string) {
  return callKsm<UserAccountResponse>(
    "/api/users/me",
    {
      method: "GET",
      authenticated: false,
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "X-Tenant-Id": tenantId,
        ...(organizationId ? { "X-Organization-Id": organizationId } : {}),
      },
    },
  );
}

export function changePassword(
  accessToken: string,
  tenantId: string,
  input: { currentPassword: string; newPassword: string },
  organizationId?: string,
) {
  return callKsm<UserAccountResponse>(
    "/api/auth/change-password",
    {
      method: "POST",
      body: input,
      authenticated: false,
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "X-Tenant-Id": tenantId,
        ...(organizationId ? { "X-Organization-Id": organizationId } : {}),
      },
    },
  );
}
