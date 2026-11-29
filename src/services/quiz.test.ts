import { describe, expect, it } from "vitest";
import { getQuizFeedbackSegments, parseShortAnswerFeedback, scoreObjectiveAnswers, validateQuizResponse } from "./quiz";
import type { TranscriptSegment } from "../shared/types";

const segments: TranscriptSegment[] = [
  { id: "1", startSeconds: 0, endSeconds: 5, hasTimestamp: true, text: "Mitochondria produce ATP through cellular respiration.", source: "visible-captions" },
  { id: "2", startSeconds: 5, endSeconds: 10, hasTimestamp: true, text: "Chlorophyll absorbs light energy during photosynthesis.", source: "visible-captions" }
];

const payload = {
  questions: [
    { id: "q1", type: "multiple_choice", prompt: "What do mitochondria produce?", options: ["ATP", "Glucose", "Oxygen", "Water"], correctAnswer: "ATP", explanation: "The lesson states that mitochondria produce ATP.", topic: "Cellular respiration", evidence: "Mitochondria produce ATP" },
    { id: "q2", type: "true_false", prompt: "Chlorophyll absorbs light energy.", options: ["True", "False"], correctAnswer: "true", explanation: "Chlorophyll absorbs light energy.", topic: "Photosynthesis", evidence: "Chlorophyll absorbs light energy" },
    { id: "q3", type: "short_answer", prompt: "What process is associated with ATP production in this lesson?", options: [], correctAnswer: "Cellular respiration", explanation: "The lesson links ATP production to cellular respiration.", topic: "Cellular respiration", evidence: "through cellular respiration" }
  ]
};

describe("lesson quiz validation and scoring", () => {
  it("keeps short-answer feedback inside the quiz time range", () => {
    const quiz = {
      id: "quiz-1",
      sessionId: "session-1",
      title: "Lesson quiz",
      scope: "time_range" as const,
      scopeLabel: "From 00:00 to 00:04",
      rangeStartSeconds: 0,
      rangeEndSeconds: 4,
      createdAt: 1,
      questions: []
    };
    expect(getQuizFeedbackSegments(quiz, segments).map((segment) => segment.id)).toEqual(["1"]);
  });

  it("does not widen a time-range quiz to the full transcript when range metadata is missing", () => {
    const quiz = {
      id: "quiz-legacy",
      sessionId: "session-1",
      title: "Legacy quiz",
      scope: "time_range" as const,
      scopeLabel: "From 00:00 to 00:05",
      createdAt: 1,
      questions: []
    };
    expect(getQuizFeedbackSegments(quiz, segments)).toEqual([]);
  });

  it("accepts a valid quiz with transcript-grounded evidence", () => {
    const questions = validateQuizResponse(JSON.stringify(payload), segments, 3);
    expect(questions).toHaveLength(3);
    expect(questions[0].type).toBe("multiple_choice");
  });

  it("accepts JSON wrapped in a markdown code fence", () => {
    expect(validateQuizResponse("```json\n" + JSON.stringify(payload) + "\n```", segments, 3)).toHaveLength(3);
  });

  it("rejects a response that does not match the requested question count", () => {
    expect(() => validateQuizResponse(JSON.stringify(payload), segments, 5)).toThrow(/exactly 5 questions/i);
  });

  it("accepts a fully grounded ten-question quiz", () => {
    const questions = Array.from({ length: 10 }, (_, index) => ({
      ...payload.questions[index % payload.questions.length],
      id: "ten-q" + (index + 1)
    }));
    expect(validateQuizResponse(JSON.stringify({ questions }), segments, 10)).toHaveLength(10);
  });

  it("accepts a fully grounded thirty-question custom quiz", () => {
    const questions = Array.from({ length: 30 }, (_, index) => ({
      ...payload.questions[index % payload.questions.length],
      id: "custom-q" + (index + 1)
    }));
    expect(validateQuizResponse(JSON.stringify({ questions }), segments, 30)).toHaveLength(30);
  });

  it("rejects a custom amount above thirty", () => {
    const questions = Array.from({ length: 31 }, (_, index) => ({
      ...payload.questions[index % payload.questions.length],
      id: "over-limit-q" + (index + 1)
    }));
    expect(() => validateQuizResponse(JSON.stringify({ questions }), segments, 31)).toThrow(/between 3 and 30/i);
  });

  it("matches timestamped evidence despite timestamp labels and punctuation differences", () => {
    const timestamped = structuredClone(payload);
    timestamped.questions[1].evidence = "[00:05] Chlorophyll absorbs light energy!";
    expect(validateQuizResponse(JSON.stringify(timestamped), segments, 3)).toHaveLength(3);
  });
  it("rejects malformed JSON and unsupported question types", () => {
    expect(() => validateQuizResponse("{not json}", segments, 3)).toThrow(/malformed/i);
    const invalid = structuredClone(payload);
    (invalid.questions[0] as { type: string }).type = "essay";
    expect(() => validateQuizResponse(JSON.stringify(invalid), segments, 3)).toThrow(/unsupported type/i);
  });

  it("rejects unsupported evidence and invalid correct options", () => {
    const unsupported = structuredClone(payload);
    unsupported.questions[0].evidence = "The sun is made of cheese";
    expect(() => validateQuizResponse(JSON.stringify(unsupported), segments, 3)).toThrow(/not present/i);
    const wrongAnswer = structuredClone(payload);
    wrongAnswer.questions[0].correctAnswer = "Not an option";
    expect(() => validateQuizResponse(JSON.stringify(wrongAnswer), segments, 3)).toThrow(/match one of its options/i);
  });

  it("rejects a correct answer that is not stated in the lesson transcript", () => {
    const unsupported = structuredClone(payload);
    unsupported.questions[0].correctAnswer = "Glucose";
    expect(() => validateQuizResponse(JSON.stringify(unsupported), segments, 3)).toThrow(/not explicitly supported/i);
  });

  it("rejects true/false questions with invalid option labels", () => {
    const invalid = structuredClone(payload);
    invalid.questions[1].options = ["Yes", "No"];
    expect(() => validateQuizResponse(JSON.stringify(invalid), segments, 3)).toThrow(/True\/False options/i);
  });

  it("scores objective questions and leaves short answers outside objective scoring", () => {
    const questions = validateQuizResponse(JSON.stringify(payload), segments, 3);
    const result = scoreObjectiveAnswers(questions, { q1: "ATP", q2: "false", q3: "cell respiration" });
    expect(result.score).toBe(1);
    expect(result.total).toBe(2);
    expect(result.topicsToReview).toEqual(["Photosynthesis"]);
    expect(result.results[2].correct).toBeNull();
    expect(result.results[2].feedback).toMatch(/AI feedback/i);
  });

  it("validates short-answer feedback and ignores unknown question IDs", () => {
    const feedback = parseShortAnswerFeedback(JSON.stringify({ feedback: [
      { questionId: "q3", feedback: "Partly correct. Explain the process more clearly." },
      { questionId: "other", feedback: "Ignore this unrelated entry." }
    ] }), ["q3"]);
    expect(feedback.q3).toMatch(/Partly correct/);
    expect(feedback.other).toBeUndefined();
    expect(() => parseShortAnswerFeedback("not json", ["q3"])).toThrow(/invalid/i);
  });

  it("requires at least three questions and unique IDs", () => {
    const tooFew = { questions: payload.questions.slice(0, 2) };
    expect(() => validateQuizResponse(JSON.stringify(tooFew), segments, 3)).toThrow(/exactly 3 questions/i);
    const duplicate = structuredClone(payload);
    duplicate.questions[1].id = "q1";
    expect(() => validateQuizResponse(JSON.stringify(duplicate), segments, 3)).toThrow(/unique/i);
  });
});
