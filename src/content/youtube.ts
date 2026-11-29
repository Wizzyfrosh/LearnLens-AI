import type { TranscriptSegment } from "../shared/types";
import type { ExtensionMessage } from "../shared/messages";
import { readVisibleCaptionText, readYouTubeVideoContext, shouldEmitVisibleCaption } from "./youtube-context";
import {
  shouldAcceptCaptionForVideo,
  shouldStopCaptureAtVideoEnd,
  shouldStopCaptureForVideoChange
} from "./capture-lifecycle";
(() => {
  const isolatedWindow = window as Window & { __learnLensYouTubeContentScriptReady?: boolean };
  if (isolatedWindow.__learnLensYouTubeContentScriptReady) return;
  isolatedWindow.__learnLensYouTubeContentScriptReady = true;


let lastContextKey = "__initial__";
let refreshTimers: number[] = [];
let isCaptionCaptureActive = false;
let captionObserver: MutationObserver | null = null;
let captionDebounceTimer: number | null = null;
let captionPollTimer: number | null = null;
let lastCaptionText = "";
let captionSequence = 0;
let captureVideoId = "";
let hasCapturedCaption = false;
let observedVideoElement: HTMLVideoElement | null = null;
let quizOverlayHost: HTMLDivElement | null = null;

function send(message: ExtensionMessage): void {
  void chrome.runtime.sendMessage(message).catch(() => undefined);
}

function readCurrentContext() {
  const heading = document.querySelector("h1.ytd-watch-metadata")?.textContent ?? "";
  return readYouTubeVideoContext(window.location.href, document.title, heading);
}

function publishContext(): void {
  const context = readCurrentContext();
  const key = context
    ? [context.videoId, context.title, context.url].join("|")
    : "no-supported-video";

  if (key === lastContextKey) return;

  if (shouldStopCaptureForVideoChange(isCaptionCaptureActive, captureVideoId, context?.videoId ?? null)) {
    stopCaptionCapture("The YouTube lesson changed. Capture stopped. Start learning again to capture the new video.");
  }

  lastContextKey = key;
  send({ type: "LEARNLENS_VIDEO_CONTEXT", payload: context });
}

function clearRefreshTimers(): void {
  refreshTimers.forEach((timer) => window.clearTimeout(timer));
  refreshTimers = [];
}

function scheduleContextRefresh(): void {
  clearRefreshTimers();
  // YouTube updates URL, title and player metadata at slightly different times.
  // Retry briefly after SPA navigation instead of trusting the first stale DOM read.
  for (const delay of [0, 120, 400, 900]) {
    refreshTimers.push(window.setTimeout(publishContext, delay));
  }
}

function detachVideoEndedListener(): void {
  observedVideoElement?.removeEventListener("ended", handleVideoEnded);
  observedVideoElement = null;
}

function handleVideoEnded(): void {
  const endedContext = readCurrentContext();
  const endedVideoId = captureVideoId;
  if (!shouldStopCaptureAtVideoEnd(isCaptionCaptureActive, endedVideoId, endedContext?.videoId ?? "")) return;

  stopCaptionCapture(
    "This YouTube lesson has ended. Capture stopped automatically. Start learning again to capture the next video."
  );
  send({ type: "LEARNLENS_CAPTURE_FINISHED", videoId: endedVideoId });
}

function attachVideoEndedListener(): void {
  const currentVideo = document.querySelector("video");
  if (currentVideo === observedVideoElement) return;
  detachVideoEndedListener();
  if (!currentVideo) return;
  observedVideoElement = currentVideo;
  currentVideo.addEventListener("ended", handleVideoEnded);
}

function emitCaptureStatus(status: "idle" | "waiting_for_captions" | "capturing" | "unsupported" | "error", message: string): void {
  send({ type: "LEARNLENS_CAPTURE_STATUS", payload: { status, message } });
}

function disconnectCaptionObservers(): void {
  captionObserver?.disconnect();
  captionObserver = null;
  if (captionDebounceTimer !== null) {
    window.clearTimeout(captionDebounceTimer);
    captionDebounceTimer = null;
  }
  if (captionPollTimer !== null) {
    window.clearInterval(captionPollTimer);
    captionPollTimer = null;
  }
}

function publishVisibleCaption(): void {
  if (!isCaptionCaptureActive) return;
  const captionSegments = [...document.querySelectorAll(".ytp-caption-segment")]
    .map((element) => element.textContent ?? "");
  const captionContainerText = document.querySelector(".ytp-caption-window-container")?.textContent ?? "";
  const text = readVisibleCaptionText(captionSegments, captionContainerText);
  if (!text) {
    // The visible cue disappeared. A later identical phrase is a new cue.
    lastCaptionText = "";
    return;
  }
  if (!shouldEmitVisibleCaption(lastCaptionText, text)) return;

  const video = document.querySelector("video");
  const startSeconds = video?.currentTime ?? 0;

  const context = readCurrentContext();
  if (!context || !shouldAcceptCaptionForVideo(isCaptionCaptureActive, captureVideoId, context.videoId)) {
    stopCaptionCapture("The active lesson changed. Start learning again to continue.", false);
    return;
  }

  lastCaptionText = text;
  captionSequence += 1;
  const segment: TranscriptSegment = {
    id: `caption-${context.videoId}-${Math.round(startSeconds * 1000)}-${captionSequence}`,
    startSeconds,
    endSeconds: startSeconds + 1,
    hasTimestamp: true,
    text,
    source: "visible-captions"
  };
  send({ type: "LEARNLENS_CAPTION_SEGMENT", videoId: context.videoId, payload: segment });
  if (!hasCapturedCaption) {
    hasCapturedCaption = true;
    emitCaptureStatus("capturing", "Capturing captions currently rendered by YouTube.");
  }
}

function scheduleCaptionRead(): void {
  if (captionDebounceTimer !== null) window.clearTimeout(captionDebounceTimer);
  captionDebounceTimer = window.setTimeout(() => {
    captionDebounceTimer = null;
    publishVisibleCaption();
  }, 180);
}

function attachCaptionObserver(): boolean {
  // Observe the document root rather than #movie_player. YouTube can replace
  // the entire player subtree during SPA navigation, which would detach an
  // observer attached to the old player node.
  const observationRoot: Node = document.documentElement ?? document;
  if (!observationRoot) return false;

  captionObserver?.disconnect();
  captionObserver = new MutationObserver(scheduleCaptionRead);
  captionObserver.observe(observationRoot, {
    childList: true,
    subtree: true,
    characterData: true
  });

  emitCaptureStatus(
    "waiting_for_captions",
    "Checking the YouTube player for captions. Captions already enabled will be captured automatically."
  );
  // Read immediately as existing captions may not mutate after observer setup.
  scheduleCaptionRead();
  return true;
}

function startCaptionCapture(): void {
  const context = readCurrentContext();
  if (!context) {
    emitCaptureStatus("unsupported", "Open a supported YouTube watch page before starting a lesson.");
    return;
  }

  disconnectCaptionObservers();
  isCaptionCaptureActive = true;
  captureVideoId = context.videoId;
  lastCaptionText = "";
  captionSequence = 0;
  hasCapturedCaption = false;

  // YouTube replaces parts of its player during playback and SPA navigation.
  // A MutationObserver attached to the old player node can then become detached.
  // Keep the observer for fast updates, but also poll the current rendered caption
  // nodes while capture is active so player replacement cannot silently stall capture.
  attachVideoEndedListener();
  attachCaptionObserver();
  captionPollTimer = window.setInterval(() => {
    if (!isCaptionCaptureActive) return;
    attachVideoEndedListener();
    publishVisibleCaption();
  }, 500);
}

function stopCaptionCapture(message = "Lesson capture stopped.", flushFinalCaption = true): void {
  // A context switch may already have replaced the video DOM. Flush only while
  // the old video is still the active context; never recurse on a video mismatch.
  const stoppingVideoId = captureVideoId;
  if (flushFinalCaption && stoppingVideoId && readCurrentContext()?.videoId === stoppingVideoId) {
    publishVisibleCaption();
  }
  isCaptionCaptureActive = false;
  captureVideoId = "";
  hasCapturedCaption = false;
  disconnectCaptionObservers();
  detachVideoEndedListener();
  emitCaptureStatus("idle", message);
}

chrome.runtime.onMessage.addListener((message: ExtensionMessage) => {
  if (message.type === "LEARNLENS_CONTENT_START_CAPTION_CAPTURE") startCaptionCapture();
  if (message.type === "LEARNLENS_CONTENT_STOP_CAPTION_CAPTURE") stopCaptionCapture();
  if (message.type === "LEARNLENS_OPEN_QUIZ_OVERLAY") {
    if (!quizOverlayHost) {
      quizOverlayHost = document.createElement("div");
      quizOverlayHost.id = "learnlens-quiz-overlay-host";
      Object.assign(quizOverlayHost.style, {
        position: "fixed", inset: "0", width: "100vw", height: "100vh",
        zIndex: "2147483647", background: "#111821", margin: "0", padding: "0"
      });
      const frame = document.createElement("iframe");
      frame.title = "LearnLens full-screen quiz";
      frame.src = chrome.runtime.getURL("sidepanel.html?workspace=quiz&overlay=1");
      Object.assign(frame.style, { display: "block", width: "100%", height: "100%", border: "0", background: "#111821" });
      quizOverlayHost.appendChild(frame);
      document.documentElement.appendChild(quizOverlayHost);
      window.addEventListener("message", (event: MessageEvent) => {
        if (event.source === frame.contentWindow && event.data?.type === "LEARNLENS_CLOSE_OVERLAY") {
          quizOverlayHost?.remove();
          quizOverlayHost = null;
        }
      });
    }
  }
});

document.addEventListener("yt-navigate-finish", scheduleContextRefresh);
document.addEventListener("yt-page-data-updated", scheduleContextRefresh);
document.addEventListener("yt-navigate-start", () => {
  // Clear context immediately only when navigation leaves the supported watch route.
  if (!readYouTubeVideoContext(window.location.href, document.title)) publishContext();
});
window.addEventListener("popstate", scheduleContextRefresh);
window.addEventListener("hashchange", scheduleContextRefresh);

const titleElement = document.querySelector("title");
if (titleElement) {
  new MutationObserver(scheduleContextRefresh).observe(titleElement, {
    childList: true,
    characterData: true,
    subtree: true
  });
}

scheduleContextRefresh();

})();
