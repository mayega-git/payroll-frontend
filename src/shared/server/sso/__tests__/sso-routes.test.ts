// @vitest-environment node
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const callKsm = vi.fn();
const completeLogin = vi.fn();

vi.mock("server-only", () => ({}));
vi.mock("@ksm/shared/env", () => ({
  serverEnv: {
    KSM_BASE_URL: "http://kernel.test",
    KSM_CLIENT_ID: "client",
    KSM_API_KEY: "key",
    SESSION_COOKIE_NAME: "app_session",
    NODE_ENV: "test",
    YOWAUTH_URL: "http://portal.test",
    YOWAUTH_REDIRECT_URI: "http://localhost:3002/auth/callback",
  },
}));
vi.mock("@ksm/shared/server/ksm/client", () => ({ callKsm }));
vi.mock("@ksm/shared/server/login-completion", () => ({ completeLogin }));
vi.mock("@ksm/shared/server/auth-flow", () => ({ logAuthEvent: vi.fn() }));

const { ssoStartRoute, ssoCallbackRoute } = await import("../sso-routes");

const cookie = `app_session_sso=${encodeURIComponent(JSON.stringify({ state: "s1", verifier: "v1" }))}`;
const callback = (state: string) =>
  new NextRequest(`http://internal/auth/callback?code=c1&state=${state}`, { headers: { cookie } });

const jwt = (claims: object) => `h.${Buffer.from(JSON.stringify(claims)).toString("base64url")}.s`;
const exp = Math.floor(Date.now() / 1000) + 900;
let accessToken = "";

describe("portal login", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    accessToken = jwt({ permissions: ["hrm:employee:read"], exp });
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        Response.json({ access_token: accessToken, refresh_token: "r1", tenant_id: "t1", organization_id: "o1", user_id: "u1" }),
      ),
    );
  });

  it("sends the browser to the portal and keeps the PKCE secret in an HttpOnly cookie", () => {
    const response = ssoStartRoute(new NextRequest("http://internal/api/auth/sso/start?prompt=create&organization_id=x"));
    const target = new URL(response.headers.get("location")!);

    expect(target.origin + target.pathname).toBe("http://portal.test/authorize");
    expect(target.searchParams.get("prompt")).toBe("create");
    expect(target.searchParams.has("organization_id")).toBe(false);
    expect(response.headers.get("set-cookie")).toMatch(/app_session_sso=.*Path=\/auth\/callback.*HttpOnly/i);
  });

  it("refuses a return whose state does not match, without calling the kernel", async () => {
    const response = await ssoCallbackRoute(callback("forged"));

    expect(response.headers.get("location")).toBe("http://localhost:3002/login?reason=sso");
    expect(fetch).not.toHaveBeenCalled();
    expect(completeLogin).not.toHaveBeenCalled();
  });

  it("opens the session with the profile from /api/users/me and the rights of the token", async () => {
    callKsm.mockResolvedValue({
      id: "u1",
      email: "a@b.c",
      organizations: [{ organizationId: "other" }, { organizationId: "o1" }],
    });

    const response = await ssoCallbackRoute(callback("s1"));

    expect(response.headers.get("location")).toBe("http://localhost:3002/dashboard");
    expect(callKsm).toHaveBeenCalledWith("/api/users/me", {
      headers: { Authorization: `Bearer ${accessToken}`, "X-Tenant-Id": "t1" },
    });
    const [contextual, options] = completeLogin.mock.calls[0]!;
    expect(contextual).toMatchObject({
      selectedTenantId: "t1",
      selectedOrganizationId: "o1",
      session: { id: "u1", accessToken, authorities: ["hrm:employee:read"] },
    });
    expect(contextual.session.organizations[0].organizationId).toBe("o1");
    expect(options).toMatchObject({ refreshToken: "r1" });
  });

  it("opens no session when the token carries no rights", async () => {
    accessToken = jwt({ exp });
    callKsm.mockResolvedValue({ id: "u1" });

    const response = await ssoCallbackRoute(callback("s1"));

    expect(response.headers.get("location")).toBe("http://localhost:3002/login?reason=sso");
    expect(completeLogin).not.toHaveBeenCalled();
  });
});
