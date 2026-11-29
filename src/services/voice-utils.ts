import { cleanAiText } from "../shared/ai-text";

export function prepareSpeechText(value: string): string {
  return cleanAiText(value)
    .replace(/[•▪◦]/g, "")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{2,}/g, ". ")
    .replace(/\n/g, " ")
    .replace(/\s+([,.!?;:])/g, "$1")
    .trim();
}

export function splitSpeechText(value: string, maxCharacters = 2_800): string[] {
  const text = prepareSpeechText(value);
  if (!text) return [];
  if (text.length <= maxCharacters) return [text];
  const chunks: string[] = [];
  let remaining = text;
  while (remaining.length > maxCharacters) {
    let splitAt = remaining.lastIndexOf(" ", maxCharacters);
    if (splitAt < Math.floor(maxCharacters * 0.55)) splitAt = maxCharacters;
    const chunk = remaining.slice(0, splitAt).trim();
    if (!chunk) break;
    chunks.push(chunk);
    remaining = remaining.slice(splitAt).trim();
  }
  if (remaining) chunks.push(remaining);
  return chunks;
}
