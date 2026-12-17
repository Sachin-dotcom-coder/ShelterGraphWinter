import { describe, expect, it, vi } from "vitest";
import { createSession } from "../../src/auth/session";

describe("mobile session", () => {
  it("shares one refresh and clears the refresh token on logout", async () => {
    const storage = {
      read: vi.fn().mockResolvedValue("test-refresh"),
      save: vi.fn().mockResolvedValue(undefined),
      clear: vi.fn().mockResolvedValue(undefined),
    };
    const refresh = vi.fn().mockResolvedValue({ access_token: "test-access", expires_in: 3600 });
    const session = createSession(storage, refresh);
    expect(await Promise.all([session.getAccessToken(), session.getAccessToken()])).toEqual([
      "test-access",
      "test-access",
    ]);
    expect(refresh).toHaveBeenCalledTimes(1);
    await session.logout();
    expect(storage.clear).toHaveBeenCalledOnce();
  });
});
