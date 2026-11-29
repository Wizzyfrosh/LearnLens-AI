import { describe, expect, it } from "vitest";
import {
  DEFAULT_QUIZ_QUESTION_COUNT,
  isValidQuizQuestionCount,
  MAX_QUIZ_QUESTION_COUNT,
  MIN_QUIZ_QUESTION_COUNT
} from "./quiz-limits";

describe("quiz question count limits", () => {
  it("defaults to ten questions", () => {
    expect(DEFAULT_QUIZ_QUESTION_COUNT).toBe(10);
  });

  it("accepts whole counts from three to thirty", () => {
    expect(isValidQuizQuestionCount(MIN_QUIZ_QUESTION_COUNT)).toBe(true);
    expect(isValidQuizQuestionCount(MAX_QUIZ_QUESTION_COUNT)).toBe(true);
    expect(isValidQuizQuestionCount(18)).toBe(true);
  });

  it("rejects out-of-range and fractional counts", () => {
    expect(isValidQuizQuestionCount(2)).toBe(false);
    expect(isValidQuizQuestionCount(31)).toBe(false);
    expect(isValidQuizQuestionCount(4.5)).toBe(false);
  });
});
