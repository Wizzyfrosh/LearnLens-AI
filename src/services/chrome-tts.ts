import { splitSpeechText } from "./voice-utils";

export type TutorSpeechState = "idle" | "speaking" | "paused" | "error";
let activeSpeechId = 0;

export function chooseLocalEnglishVoice(
  voices: chrome.tts.TtsVoice[],
  preferredLanguage = "en-US"
): chrome.tts.TtsVoice | null {
  // remote=true is a network-backed engine; undefined is not a sufficient
  // privacy guarantee, so only explicitly local voices are eligible.
  const localEnglishVoices = voices.filter((voice) =>
    voice.remote === false && /^en(?:-|$)/i.test(voice.lang ?? "")
  );
  if (!localEnglishVoices.length) return null;

  const preferred = localEnglishVoices.find((voice) =>
    voice.lang?.toLowerCase() === preferredLanguage.toLowerCase()
  );
  return preferred ?? localEnglishVoices.find((voice) => voice.lang?.toLowerCase() === "en-us") ?? localEnglishVoices[0];
}

function getLocalEnglishVoice(): Promise<chrome.tts.TtsVoice> {
  return new Promise((resolve, reject) => {
    if (typeof chrome === "undefined" || !chrome.tts) {
      reject(new Error("Chrome's local text-to-speech service is unavailable."));
      return;
    }
    chrome.tts.getVoices((voices) => {
      const lastError = chrome.runtime.lastError;
      if (lastError) {
        reject(new Error(lastError.message || "Could not list local speech voices."));
        return;
      }
      const preferredLanguage = typeof navigator !== "undefined" ? navigator.language : "en-US";
      const voice = chooseLocalEnglishVoice(voices, preferredLanguage);
      if (!voice) {
        reject(new Error("No local English speech voice is available in this Chrome profile. The answer is still available as text."));
        return;
      }
      resolve(voice);
    });
  });
}

export function stopTutorSpeech(): void {
  activeSpeechId += 1;
  if (typeof chrome !== "undefined" && chrome.tts) chrome.tts.stop();
}
export function pauseTutorSpeech(): void {
  if (typeof chrome !== "undefined" && chrome.tts) chrome.tts.pause();
}
export function resumeTutorSpeech(): void {
  if (typeof chrome !== "undefined" && chrome.tts) chrome.tts.resume();
}

export async function speakTutorResponse(
  text: string,
  rate: number,
  onState: (state: TutorSpeechState) => void,
  onError: (message: string) => void
): Promise<void> {
  const chunks = splitSpeechText(text);
  if (!chunks.length) throw new Error("There is no answer text to read.");
  const speechId = ++activeSpeechId;
  const voice = await getLocalEnglishVoice();
  if (speechId !== activeSpeechId) return;
  chrome.tts.stop();
  const clampedRate = Math.max(0.6, Math.min(2, rate));

  chunks.forEach((chunk, index) => {
    chrome.tts.speak(chunk, {
      voiceName: voice.voiceName,
      lang: voice.lang || "en-US",
      rate: clampedRate,
      enqueue: index > 0,
      onEvent: (event) => {
        if (speechId !== activeSpeechId) return;
        switch (event.type) {
          case "start":
          case "resume": onState("speaking"); break;
          case "pause": onState("paused"); break;
          case "end": if (index === chunks.length - 1) onState("idle"); break;
          case "interrupted":
          case "cancelled": onState("idle"); break;
          case "error":
            activeSpeechId += 1;
            chrome.tts.stop();
            onState("error");
            onError(event.errorMessage || "Chrome could not read this answer aloud.");
            break;
        }
      }
    }, () => {
      const lastError = chrome.runtime.lastError;
      if (lastError && speechId === activeSpeechId) {
        onState("error");
        onError(lastError.message || "Chrome could not start local speech playback.");
      }
    });
  });
}
