import { describe, expect, it, vi } from "vitest";
import { roleHome } from "../../src/auth/roleRouting";
import { prepareRequestLocation } from "../../src/location/consent";
import { getForegroundFix } from "../../src/location/foreground";
import * as Location from "expo-location";

vi.mock("expo-location", () => ({
  Accuracy: { Balanced: 1 },
  requestForegroundPermissionsAsync: vi.fn(),
  hasServicesEnabledAsync: vi.fn(),
  getCurrentPositionAsync: vi.fn(),
}));

describe("location and membership boundaries", () => {
  it("allows manual input if foreground permission is denied", async () => {
    vi.mocked(Location.requestForegroundPermissionsAsync).mockResolvedValue({
      granted: false,
    } as never);
    expect(await getForegroundFix()).toEqual({ status: "denied" });
    expect(prepareRequestLocation("SELF", { lat: 28.641234, lng: 77.210123 })).toEqual({
      coarseCoordinates: { lat: 28.64, lng: 77.21 },
    });
    expect(Location.getCurrentPositionAsync).not.toHaveBeenCalled();
  });

  it("includes precise coordinates only for a consented self-report", () => {
    const location = { lat: 28.641234, lng: 77.210123 };
    const consent = "2026-12-17T00:00:00Z";
    expect(prepareRequestLocation("COMMUNITY", location, consent)).not.toHaveProperty("pickup");
    expect(prepareRequestLocation("SELF", location, consent)).toMatchObject({
      pickup: { preciseCoordinates: location, consentAt: consent },
    });
    expect(() => prepareRequestLocation("SELF", location, "bad-time")).toThrow();
  });

  it("routes users by their server-resolved roles", () => {
    expect(roleHome("COMMUNITY")).toBe("/community");
    expect(roleHome("COORDINATOR")).toBe("/coordinator");
    expect(roleHome("RESPONDER")).toBe("/responder");
    expect(roleHome(undefined)).toBeUndefined();
  });
});
