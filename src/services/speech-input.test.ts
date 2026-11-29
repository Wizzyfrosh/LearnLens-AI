import { afterEach, describe, expect, it, vi } from "vitest";
import { getLocalSpeechRecognitionAvailability, installLocalSpeechLanguagePack, startLocalSpeechRecognition } from "./speech-input";

afterEach(() => vi.unstubAllGlobals());

describe("local speech recognition privacy boundary", () => {
  it("reports unsupported when the on-device API is absent", async () => {
    vi.stubGlobal("window", {});
    await expect(getLocalSpeechRecognitionAvailability("en-US")).resolves.toBe("unsupported");
  });

  it("checks language availability with processLocally enabled", async () => {
    const available = vi.fn().mockResolvedValue("available");
    class FakeRecognition {
      static available = available;
      static install = vi.fn();
    }
    vi.stubGlobal("window", { SpeechRecognition: FakeRecognition });
    await expect(getLocalSpeechRecognitionAvailability("en-US")).resolves.toBe("available");
    expect(available).toHaveBeenCalledWith({ langs: ["en-US"], processLocally: true, quality: "dictation" });
  });

  it("installs language packs using local processing only", async () => {
    const available = vi.fn().mockResolvedValue("downloadable");
    const install = vi.fn().mockResolvedValue(true);
    class FakeRecognition {
      static available = available;
      static install = install;
    }
    vi.stubGlobal("window", { SpeechRecognition: FakeRecognition });
    await expect(installLocalSpeechLanguagePack("en-GB")).resolves.toBe(true);
    expect(install).toHaveBeenCalledWith({ langs: ["en-GB"], processLocally: true, quality: "dictation" });
  });

  it("sets local processing before starting recognition", () => {
    const instance = {
      start: vi.fn(), stop: vi.fn(), abort: vi.fn(), lang: "", continuous: false,
      interimResults: false, maxAlternatives: 1, processLocally: false,
      onresult: null, onerror: null, onend: null
    };
    const FakeRecognition = Object.assign(
      function FakeRecognition() { return instance; },
      {
        available: vi.fn().mockResolvedValue("available"),
        install: vi.fn().mockResolvedValue(true)
      }
    );
    vi.stubGlobal("window", { SpeechRecognition: FakeRecognition });
    const controller = startLocalSpeechRecognition("en-US", { onTranscript: vi.fn(), onError: vi.fn(), onEnd: vi.fn() });
    expect(instance.processLocally).toBe(true);
    expect(instance.start).toHaveBeenCalledOnce();
    controller.abort();
    expect(instance.abort).toHaveBeenCalledOnce();
  });
});
