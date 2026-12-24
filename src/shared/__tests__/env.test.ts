// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";

const base = { SESSION_SECRET: "x".repeat(32), NEXT_PUBLIC_APP_URL: "http://app.test" };
const none = { KERNEL_BASE_URL: "", KERNEL_CLIENT_ID: "", KERNEL_API_KEY: "" };
const ksm = { KSM_BASE_URL: "http://ksm.test", KSM_CLIENT_ID: "ksm-id", KSM_API_KEY: "ksm-key" };
const platform = {
  KERNEL_BASE_URL: "http://platform.test",
  KERNEL_CLIENT_ID: "plat-id",
  KERNEL_API_KEY: "plat-key",
};

async function kernelOf(vars: Record<string, string>) {
  vi.resetModules();
  for (const [name, value] of Object.entries({ ...base, ...none, ...vars })) vi.stubEnv(name, value);
  const { serverEnv } = await import("../env");
  return [serverEnv?.KSM_BASE_URL, serverEnv?.KSM_CLIENT_ID, serverEnv?.KSM_API_KEY];
}

describe("kernel variables", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("reads KSM_* when the platform names are empty", async () => {
    expect(await kernelOf(ksm)).toEqual(["http://ksm.test", "ksm-id", "ksm-key"]);
  });

  it("prefers KERNEL_* when they are set", async () => {
    expect(await kernelOf({ ...ksm, ...platform })).toEqual(["http://platform.test", "plat-id", "plat-key"]);
  });

  it("never pairs the client id of one set with the key of the other", async () => {
    expect(await kernelOf({ ...ksm, KERNEL_CLIENT_ID: "plat-id" })).toEqual(["http://ksm.test", "ksm-id", "ksm-key"]);
    vi.spyOn(console, "error").mockImplementation(() => {});
    await expect(kernelOf({ ...ksm, KERNEL_API_KEY: "plat-key" })).rejects.toThrow("Invalid server environment");
  });
});
