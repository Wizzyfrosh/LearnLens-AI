import { describe, expect, it } from "vitest";
import { readVisibleCaptionText, shouldEmitVisibleCaption } from "./youtube-context";

describe("readVisibleCaptionText", () => {
  it("joins visible caption segments and normalizes whitespace", () => {
    expect(readVisibleCaptionText(["The first part", "of the lesson"], "fallback"))
      .toBe("The first part of the lesson");
  });

  it("falls back to caption container text when segment nodes are unavailable", () => {
    expect(readVisibleCaptionText([], "  already   rendered captions  "))
      .toBe("already rendered captions");
  });
});

describe("visible caption duplicate suppression", () => {
  it("emits a visible cue only when its text changes", () => {
    expect(shouldEmitVisibleCaption("", "This is one caption.")).toBe(true);
    expect(shouldEmitVisibleCaption("This is one caption.", "This is one caption.")).toBe(false);
    expect(shouldEmitVisibleCaption("This is one caption.", "This is the next caption.")).toBe(true);
  });

  it("allows the same phrase again after the caption display clears", () => {
    expect(shouldEmitVisibleCaption("", "Yes.")).toBe(true);
  });

  it("does not emit empty caption text", () => {
    expect(shouldEmitVisibleCaption("Previous cue", "")).toBe(false);
  });
});
