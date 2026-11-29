export const MIN_QUIZ_QUESTION_COUNT = 3;
export const MAX_QUIZ_QUESTION_COUNT = 30;
export const DEFAULT_QUIZ_QUESTION_COUNT = 10;

export function isValidQuizQuestionCount(value: number): boolean {
  return Number.isInteger(value) &&
    value >= MIN_QUIZ_QUESTION_COUNT &&
    value <= MAX_QUIZ_QUESTION_COUNT;
}
