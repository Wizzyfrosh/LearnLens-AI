import { describe, expect, it } from "vitest";
import { cleanAiText } from "./ai-text";

describe("cleanAiText", () => {
  it("removes markdown headings and emphasis markers", () => {
    expect(cleanAiText("## Key idea\n\n**Photosynthesis** converts light energy into chemical energy."))
      .toBe("Key idea\n\nPhotosynthesis converts light energy into chemical energy.");
  });
  it("converts markdown bullets into clean bullet characters", () => {
    expect(cleanAiText("- First point\n* Second point")).toBe("• First point\n• Second point");
  });
  it("removes code fences and inline code markers", () => {
    expect(cleanAiText("```text\nUse `ATP` for energy.\n```")).toBe("Use ATP for energy.");
  });
  it("collapses excessive blank lines without flattening sections", () => {
    expect(cleanAiText("Overview\n\n\nDetails")).toBe("Overview\n\nDetails");
  });
});
