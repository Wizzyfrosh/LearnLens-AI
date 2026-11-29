import { describe, expect, it } from "vitest";
import { chooseLocalEnglishVoice } from "./chrome-tts";

describe("local Tutor speech voice selection", () => {
  it("excludes remote and unknown voice engines", () => {
    const voices = [
      { voiceName: "Remote English", lang: "en-US", remote: true },
      { voiceName: "Unknown English", lang: "en-GB" },
      { voiceName: "Local English UK", lang: "en-GB", remote: false }
    ] as chrome.tts.TtsVoice[];
    expect(chooseLocalEnglishVoice(voices, "en-GB")?.voiceName).toBe("Local English UK");
  });

  it("returns no voice when Chrome exposes only remote voices", () => {
    const voices = [{ voiceName: "Network voice", lang: "en-US", remote: true }] as chrome.tts.TtsVoice[];
    expect(chooseLocalEnglishVoice(voices)).toBeNull();
  });

  it("prefers the requested local language when available", () => {
    const voices = [
      { voiceName: "Local US", lang: "en-US", remote: false },
      { voiceName: "Local UK", lang: "en-GB", remote: false }
    ] as chrome.tts.TtsVoice[];
    expect(chooseLocalEnglishVoice(voices, "en-GB")?.voiceName).toBe("Local UK");
  });
});
