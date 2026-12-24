import "server-only";

import { NextResponse, type NextRequest } from "next/server";

import { serverEnv } from "@ksm/shared/env";
import { logAuthEvent } from "@ksm/shared/server/auth-flow";
import { callKsm } from "@ksm/shared/server/ksm/client";
import type { LoginResponse } from "@ksm/shared/server/ksm/modules/auth";
import { completeLogin } from "@ksm/shared/server/login-completion";

import { handleCallback, logoutUrl, startLogin, type PendingLogin, type YowAuthSsoConfig } from "./yowauth-sso";

/**
 * Connexion par le portail Yowyob (code d'autorisation + PKCE), contrat login/SSO-CONTRAT.md.
 * C'est la seule connexion : sans YOWAUTH_URL et YOWAUTH_REDIRECT_URI, personne ne peut entrer.
 */

export function ssoConfig(): YowAuthSsoConfig | null {
  if (!serverEnv?.YOWAUTH_URL || !serverEnv.YOWAUTH_REDIRECT_URI) return null;
  return {
    portalUrl: serverEnv.YOWAUTH_URL,
    kernelUrl: serverEnv.KSM_BASE_URL,
    clientId: serverEnv.KSM_CLIENT_ID,
    clientSecret: serverEnv.KSM_API_KEY,
    redirectUri: serverEnv.YOWAUTH_REDIRECT_URI,
  };
}

/** Adresse de déconnexion du portail, ou null si le SSO n'est pas configuré. */
export function ssoLogoutUrl(): string | null {
  const config = ssoConfig();
  return config ? logoutUrl(config, new URL("/", config.redirectUri).toString()) : null;
}

// Les cookies de localhost sont partagés entre ports : un nom par application.
const pendingCookie = () => `${serverEnv?.SESSION_COOKIE_NAME ?? "app"}_sso`;
const PENDING_PATH = "/auth/callback";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const uuid = (value: string | null) => (value && UUID.test(value) ? value : undefined);

// L'adresse publique vient de la configuration : derrière le proxy, request.url est l'adresse interne.
const appUrl = (config: YowAuthSsoConfig, path: string) => new URL(path, config.redirectUri);

export function ssoStartRoute(request: NextRequest): NextResponse {
  const config = ssoConfig();
  // Redirection relative : derrière le proxy, request.url porte l'adresse interne.
  if (!config) return new NextResponse(null, { status: 302, headers: { Location: "/login?reason=unavailable" } });

  const query = request.nextUrl.searchParams;
  const asked = query.get("prompt");
  const prompt = asked === "create" || asked === "login" || asked === "select_account" ? asked : undefined;
  const { url, pending } = startLogin(config, {
    prompt,
    organizationId: uuid(query.get("organization_id")),
    agencyId: uuid(query.get("agency_id")),
  });

  const response = NextResponse.redirect(url);
  response.cookies.set(pendingCookie(), JSON.stringify(pending), {
    httpOnly: true,
    sameSite: "lax",
    secure: serverEnv?.NODE_ENV === "production",
    path: PENDING_PATH,
    maxAge: 600,
  });
  response.headers.set("Cache-Control", "no-store");
  return response;
}

function readPending(value: string | undefined): PendingLogin | null {
  try {
    const parsed = JSON.parse(value ?? "") as Partial<PendingLogin>;
    return parsed.state && parsed.verifier ? { state: parsed.state, verifier: parsed.verifier } : null;
  } catch {
    return null;
  }
}

/**
 * Droits portés par le jeton : ce sont ceux qu'une connexion par formulaire rend dans `authorities`.
 * Le jeton vient du Noyau par un échange de serveur à serveur, sa signature n'est pas revérifiée ici.
 */
function tokenPermissions(accessToken: string): string[] {
  const claims = JSON.parse(Buffer.from(accessToken.split(".")[1] ?? "", "base64url").toString("utf8"));
  if (!Array.isArray(claims.permissions)) throw new Error("jeton sans liste de droits");
  return claims.permissions;
}

export async function ssoCallbackRoute(request: NextRequest): Promise<NextResponse> {
  const config = ssoConfig();
  if (!config) return new NextResponse(null, { status: 302, headers: { Location: "/login?reason=unavailable" } });

  const finish = (path: string) => {
    const response = NextResponse.redirect(appUrl(config, path));
    response.cookies.set(pendingCookie(), "", { path: PENDING_PATH, maxAge: 0 });
    response.headers.set("Cache-Control", "no-store");
    return response;
  };

  try {
    const pending = readPending(request.cookies.get(pendingCookie())?.value);
    const tokens = await handleCallback(config, request.nextUrl.searchParams, pending);

    // Guide /docs/sso, étapes 7 et 8 : le profil se lit sur /api/users/me, puis la session s'ouvre
    // avec les jetons reçus, comme après une connexion classique.
    const profile = await callKsm<LoginResponse>("/api/users/me", {
      headers: { Authorization: `Bearer ${tokens.accessToken}`, "X-Tenant-Id": tokens.tenantId },
    });
    if (!profile?.id) throw new Error("/api/users/me: profil absent");

    // L'organisation choisie sur le portail passe en tête : son nom est celui que l'écran affiche.
    const organizations = [...(profile.organizations ?? [])].sort(
      (a, b) => Number(b.organizationId === tokens.organizationId) - Number(a.organizationId === tokens.organizationId),
    );
    await completeLogin(
      {
        selectedTenantId: tokens.tenantId,
        selectedOrganizationId: tokens.organizationId,
        session: {
          ...profile,
          organizations,
          accessToken: tokens.accessToken,
          authorities: tokenPermissions(tokens.accessToken),
          expiresInSeconds: tokens.expiresIn,
        },
      },
      { refreshToken: tokens.refreshToken ?? undefined, agencyId: tokens.agencyId ?? undefined },
    );
    return finish("/dashboard");
  } catch (error) {
    logAuthEvent("sso_callback_failed", { cause: error instanceof Error ? error.message : String(error) });
    return finish("/login?reason=sso");
  }
}
