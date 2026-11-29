import { describe, expect, it } from "vitest";
import {
  shouldAcceptCaptionForVideo,
  shouldStopCaptureAtVideoEnd,
  shouldStopCaptureForVideoChange
} from "./capture-lifecycle";

describe("YouTube capture session boundaries", () => {
  it("stops an active session when the YouTube video ID changes", () => {
    expect(shouldStopCaptureForVideoChange(true, "lesson-a", "lesson-b")).toBe(true);
    expect(shouldStopCaptureForVideoChange(true, "lesson-a", null)).toBe(true);
  });

  it("does not stop an active session for the same video", () => {
    expect(shouldStopCaptureForVideoChange(true, "lesson-a", "lesson-a")).toBe(false);
  });

  it("accepts captions only from the video the learner started capturing", () => {
    expect(shouldAcceptCaptionForVideo(true, "lesson-a", "lesson-a")).toBe(true);
    expect(shouldAcceptCaptionForVideo(true, "lesson-a", "lesson-b")).toBe(false);
    expect(shouldAcceptCaptionForVideo(false, "lesson-a", "lesson-a")).toBe(false);
  });

  it("treats the ended event as a stop only for the captured video", () => {
    expect(shouldStopCaptureAtVideoEnd(true, "lesson-a", "lesson-a")).toBe(true);
    expect(shouldStopCaptureAtVideoEnd(true, "lesson-a", "lesson-b")).toBe(false);
    expect(shouldStopCaptureAtVideoEnd(false, "lesson-a", "lesson-a")).toBe(false);
  });
});
