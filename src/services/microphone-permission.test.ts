import { afterEach, describe, expect, it, vi } from "vitest";
import { getMicrophonePermissionState } from "./microphone-permission";

afterEach(() => vi.unstubAllGlobals());

describe("microphone permission status", () => {
  it("returns unsupported when the Permissions API is unavailable", async () => {
    vi.stubGlobal("navigator", {});
    await expect(getMicrophonePermissionState()).resolves.toBe("unsupported");
  });
});
