import { describe, expect, it } from "vitest";
import { prepareSpeechText, splitSpeechText } from "./voice-utils";

describe("voice text preparation", () => {
  it("removes Markdown decoration while preserving the answer", () => {
    expect(prepareSpeechText("## Key idea\n\n**Photosynthesis** converts light into energy."))
      .toBe("Key idea. Photosynthesis converts light into energy.");
  });
  it("keeps every word when splitting long responses", () => {
    const value = "LearnLens explains this concept clearly. ".repeat(100);
    const chunks = splitSpeechText(value, 90);
    expect(chunks.length).toBeGreaterThan(1);
    expect(chunks.every((chunk) => chunk.length <= 90)).toBe(true);
    expect(chunks.join(" ")).toBe(prepareSpeechText(value));
  });
  it("returns no chunks for an empty answer", () => expect(splitSpeechText("   ")).toEqual([]));
});
