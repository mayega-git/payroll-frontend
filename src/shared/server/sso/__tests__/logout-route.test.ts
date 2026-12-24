// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

const callKsm = vi.fn();
const readSession = vi.fn();
const destroySession = vi.fn();
const portal = "http://portal.test/logout";

vi.mock("server-only", () => ({}));
vi.mock("@ksm/shared/server/api-response", () => ({ handleRoute: (run: () => unknown) => run() }));
vi.mock("@ksm/shared/server/ksm/client", () => ({ callKsm }));
vi.mock("@ksm/shared/server/session", () => ({ readSession, destroySession }));
vi.mock("@ksm/shared/server/auth-flow", () => ({ logAuthEvent: vi.fn() }));
vi.mock("@ksm/shared/server/sso/sso-routes", () => ({ ssoLogoutUrl: () => portal }));

const { POST } = await import("../../../../app/api/auth/logout/route");

const logout = async () => (await (await POST()).json()) as { data: { logoutUrl: string | null } };

describe("logout", () => {
  beforeEach(() => vi.clearAllMocks());

  it("revokes the token and sends a portal session to the portal", async () => {
    const session = { user: { userId: "u1" }, refreshToken: "r1" };
    readSession.mockResolvedValue(session);
    callKsm.mockResolvedValue(undefined);

    expect((await logout()).data.logoutUrl).toBe(portal);
    expect(callKsm).toHaveBeenCalledWith("/api/auth/logout", { method: "POST", body: { refreshToken: "r1" } }, { session });
    expect(destroySession).toHaveBeenCalled();
  });

  it("still closes the local session when the kernel refuses the revocation", async () => {
    readSession.mockResolvedValue({ user: { userId: "u1" }, refreshToken: "r1" });
    callKsm.mockRejectedValue(new Error("boom"));

    expect((await logout()).data.logoutUrl).toBe(portal);
    expect(destroySession).toHaveBeenCalled();
  });

  it("closes the portal session even without a token to revoke", async () => {
    readSession.mockResolvedValue({ user: { userId: "u1" } });

    expect((await logout()).data.logoutUrl).toBe(portal);
    expect(callKsm).not.toHaveBeenCalled();
    expect(destroySession).toHaveBeenCalled();
  });
});
