export function cleanAiText(value: string): string {
  return value
    .replace(/^\s*```(?:[a-z0-9_-]+)?\s*$/gim, "")
    .replace(/^\s*#{1,6}\s*/gm, "")
    .replace(/\*\*(.*?)\*\*/gs, "$1")
    .replace(/__(.*?)__/gs, "$1")
    .replace(/\*([^\n*]+)\*/g, "$1")
    .replace(/_([^\n_]+)_/g, "$1")
    .replace(/`([^`\n]+)`/g, "$1")
    .replace(/^\s*[-*]\s+/gm, "• ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
