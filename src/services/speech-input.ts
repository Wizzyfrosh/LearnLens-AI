export type LocalSpeechAvailability = "available" | "downloadable" | "downloading" | "unavailable" | "unsupported" | "unknown";

interface RecognitionAlternativeLike { transcript: string; }
interface RecognitionResultLike { isFinal: boolean; length: number; 0?: RecognitionAlternativeLike; }
interface RecognitionResultsLike { length: number; [index: number]: RecognitionResultLike; }
interface RecognitionResultEventLike { results: RecognitionResultsLike; }
interface RecognitionErrorEventLike { error: string; message?: string; }

export interface LocalSpeechRecognitionCallbacks {
  onTranscript: (result: { finalText: string; interimText: string }) => void;
  onError: (errorCode: string, message?: string) => void;
  onEnd: () => void;
}
export interface LocalSpeechRecognitionController { stop: () => void; abort: () => void; }
export interface LocalSpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  processLocally: boolean;
  onresult: ((event: RecognitionResultEventLike) => void) | null;
  onerror: ((event: RecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}
export interface LocalSpeechRecognitionConstructor {
  new (): LocalSpeechRecognitionInstance;
  available: (options: { langs: string[]; processLocally: true; quality: "dictation" }) => Promise<LocalSpeechAvailability>;
  install: (options: { langs: string[]; processLocally: true; quality: "dictation" }) => Promise<boolean>;
}

function getRecognitionConstructor(): LocalSpeechRecognitionConstructor | null {
  if (typeof window === "undefined") return null;
  const scope = window as unknown as {
    SpeechRecognition?: LocalSpeechRecognitionConstructor;
    webkitSpeechRecognition?: LocalSpeechRecognitionConstructor;
  };
  const candidate = scope.SpeechRecognition ?? scope.webkitSpeechRecognition;
  if (typeof candidate !== "function" || typeof candidate.available !== "function" || typeof candidate.install !== "function") return null;
  return candidate;
}

export async function getLocalSpeechRecognitionAvailability(language: string): Promise<LocalSpeechAvailability> {
  const Recognition = getRecognitionConstructor();
  if (!Recognition) return "unsupported";
  try {
    return await Recognition.available({ langs: [language], processLocally: true, quality: "dictation" });
  } catch {
    return "unknown";
  }
}

/** Call only from an explicit user action. Installs a local pack, never a remote recognizer. */
export async function installLocalSpeechLanguagePack(language: string): Promise<boolean> {
  const Recognition = getRecognitionConstructor();
  if (!Recognition) throw new Error("Local speech recognition is not supported by this Chrome version.");
  // Start installation directly from the explicit click handler so user activation is preserved.
  // Chrome returns success for a pack that is already installed, without downloading it again.
  return Recognition.install({ langs: [language], processLocally: true, quality: "dictation" });
}

/** Starts recognition with processLocally=true. There is deliberately no cloud fallback. */
export function startLocalSpeechRecognition(
  language: string,
  callbacks: LocalSpeechRecognitionCallbacks
): LocalSpeechRecognitionController {
  const Recognition = getRecognitionConstructor();
  if (!Recognition) throw new Error("On-device speech recognition is not available in this Chrome profile.");
  const recognition = new Recognition();
  recognition.lang = language;
  recognition.continuous = true;
  recognition.interimResults = true;
  recognition.maxAlternatives = 1;
  recognition.processLocally = true;
  recognition.onresult = (event) => {
    const finalParts: string[] = [];
    const interimParts: string[] = [];
    for (let index = 0; index < event.results.length; index += 1) {
      const result = event.results[index];
      const transcript = result[0]?.transcript?.trim();
      if (!transcript) continue;
      if (result.isFinal) finalParts.push(transcript);
      else interimParts.push(transcript);
    }
    callbacks.onTranscript({ finalText: finalParts.join(" ").trim(), interimText: interimParts.join(" ").trim() });
  };
  recognition.onerror = (event) => callbacks.onError(event.error, event.message);
  recognition.onend = callbacks.onEnd;
  recognition.start();
  return { stop: () => recognition.stop(), abort: () => recognition.abort() };
}
