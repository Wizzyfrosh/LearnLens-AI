import type { ExtensionMessage, ActiveContextResponse } from "../shared/messages";
import type { VideoContext } from "../shared/types";
import {
  shouldAcceptCaptionForVideo,
  shouldStopCaptureAtVideoEnd,
  shouldStopCaptureForVideoChange
} from "../content/capture-lifecycle";

let activeContext: VideoContext | null = null;
let contextSyncVersion = 0;
let publishQueue: Promise<void> = Promise.resolve();
let captionCaptureTabId: number | null = null;
let captionCaptureVideoId = "";
const captionStateReady = chrome.storage.session.get(["captionCaptureTabId", "captionCaptureVideoId"]).then((stored) => {
  captionCaptureTabId = typeof stored.captionCaptureTabId === "number" ? stored.captionCaptureTabId : null;
  captionCaptureVideoId = typeof stored.captionCaptureVideoId === "string" ? stored.captionCaptureVideoId : "";
}).catch(() => undefined);

function videoIdFromUrl(value?: string): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.hostname === "www.youtube.com" && url.pathname === "/watch"
      ? url.searchParams.get("v")
      : null;
  } catch {
    return null;
  }
}

function broadcast(message: ExtensionMessage): void {
  void chrome.runtime.sendMessage(message).catch(() => undefined);
}

function publishActiveContext(context: VideoContext | null, version: number): Promise<void> {
  activeContext = context;
  // Serialize storage writes so a slow older write cannot become the final value.
  publishQueue = publishQueue.then(async () => {
    if (version !== contextSyncVersion) return;
    await chrome.storage.session.set({ activeVideoContext: context });
    if (version !== contextSyncVersion) return;
    broadcast({ type: "LEARNLENS_ACTIVE_CONTEXT_CHANGED", payload: context });
  }).catch(() => undefined);
  return publishQueue;
}

async function syncActiveTabContext(tabId: number): Promise<void> {
  const version = ++contextSyncVersion;
  try {
    const [activeTab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
    if (version !== contextSyncVersion || activeTab?.id !== tabId) return;

    const tab = await chrome.tabs.get(tabId);
    if (version !== contextSyncVersion) return;
    const videoId = videoIdFromUrl(tab.url);
    const context: VideoContext | null = videoId
      ? {
          videoId,
          title: tab.title?.replace(/\s+-\s+YouTube\s*$/i, "").trim() || "YouTube video",
          url: tab.url ?? "",
          platform: "youtube"
        }
      : null;
    await publishActiveContext(context, version);
  } catch {
    // Tabs can disappear between activation/update events; ignore stale events.
  }
}

async function stopCaptionCapture(tabId: number, message: string, expectedVideoId?: string): Promise<void> {
  await captionStateReady;
  if (captionCaptureTabId !== tabId) return;
  if (expectedVideoId && captionCaptureVideoId !== expectedVideoId) return;

  try {
    await chrome.tabs.sendMessage(tabId, { type: "LEARNLENS_CONTENT_STOP_CAPTION_CAPTURE" } satisfies ExtensionMessage);
  } catch {
    // The tab may have navigated away or closed.
  }

  if (captionCaptureTabId === tabId && (!expectedVideoId || captionCaptureVideoId === expectedVideoId)) {
    captionCaptureTabId = null;
    captionCaptureVideoId = "";
    await chrome.storage.session.remove(["captionCaptureTabId", "captionCaptureVideoId"]).catch(() => undefined);
    broadcast({ type: "LEARNLENS_CAPTURE_STATUS", payload: { status: "idle", message } });
  }
}

async function startCaptionCapture(tabId: number): Promise<void> {
  await captionStateReady;
  const [activeTab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
  if (activeTab?.id !== tabId) {
    broadcast({ type: "LEARNLENS_CAPTURE_STATUS", payload: { status: "error", message: "Switch to the lesson tab before starting capture." } });
    return;
  }

  const tab = await chrome.tabs.get(tabId);
  const videoId = videoIdFromUrl(tab.url);
  if (!videoId) {
    broadcast({ type: "LEARNLENS_CAPTURE_STATUS", payload: { status: "unsupported", message: "Open a YouTube watch page before starting lesson capture." } });
    return;
  }

  if (captionCaptureTabId !== null && captionCaptureTabId !== tabId) {
    await stopCaptionCapture(captionCaptureTabId, "Previous lesson capture stopped.");
  }

  captionCaptureTabId = tabId;
  captionCaptureVideoId = videoId;
  // A service worker may be suspended between caption updates. Persist both
  // the tab and YouTube video identity before attaching the content script.
  await chrome.storage.session.set({ captionCaptureTabId, captionCaptureVideoId });
  try {
    await chrome.tabs.sendMessage(tabId, { type: "LEARNLENS_CONTENT_START_CAPTION_CAPTURE" } satisfies ExtensionMessage);
  } catch {
    // A tab that was already open when the extension was installed/updated may
    // not have received the static content script. Inject it once on demand.
    try {
      await chrome.scripting.executeScript({
        target: { tabId },
        files: ["assets/youtube.js"]
      });
      await chrome.tabs.sendMessage(tabId, { type: "LEARNLENS_CONTENT_START_CAPTION_CAPTURE" } satisfies ExtensionMessage);
    } catch {
      captionCaptureTabId = null;
      captionCaptureVideoId = "";
      await chrome.storage.session.remove(["captionCaptureTabId", "captionCaptureVideoId"]).catch(() => undefined);
      broadcast({ type: "LEARNLENS_CAPTURE_STATUS", payload: { status: "error", message: "LearnLens could not attach its YouTube caption reader. Reload the lesson tab and retry." } });
    }
  }
}


chrome.runtime.onMessage.addListener((message: ExtensionMessage, sender, sendResponse) => {
  if (message.type === "LEARNLENS_VIDEO_CONTEXT") {
    const senderTabId = sender.tab?.id;
    if (senderTabId === undefined) return;
    if (senderTabId === captionCaptureTabId && shouldStopCaptureForVideoChange(true, captionCaptureVideoId, message.payload?.videoId ?? null)) {
      void stopCaptionCapture(senderTabId, "Capture stopped because YouTube moved to another video. Start it again when ready.", captionCaptureVideoId);
    }
    void (async () => {
      const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
      if (tab?.id !== senderTabId) return;
      const tabVideoId = videoIdFromUrl(tab.url);
      if (message.payload?.videoId !== (tabVideoId ?? undefined)) {
        if (message.payload !== null || tabVideoId !== null) return;
      }
      const version = ++contextSyncVersion;
      await publishActiveContext(message.payload, version);
    })().catch(() => undefined);
    return;
  }

  if (message.type === "LEARNLENS_START_CAPTION_CAPTURE") {
    void startCaptionCapture(message.tabId).catch(() => {
      broadcast({ type: "LEARNLENS_CAPTURE_STATUS", payload: { status: "error", message: "Could not start lesson capture." } });
    });
    return;
  }

  if (message.type === "LEARNLENS_STOP_CAPTION_CAPTURE") {
    void stopCaptionCapture(message.tabId, "Lesson capture stopped.");
    return;
  }

  if (message.type === "LEARNLENS_CAPTURE_FINISHED") {
    const senderTabId = sender.tab?.id;
    if (senderTabId === undefined) return;
    void captionStateReady.then(() => {
      if (!shouldStopCaptureAtVideoEnd(captionCaptureTabId === senderTabId, captionCaptureVideoId, message.videoId)) return;
      return stopCaptionCapture(
        senderTabId,
        "This YouTube lesson has ended. Capture stopped automatically. Start again for the next video.",
        message.videoId
      );
    }).catch(() => undefined);
    return;
  }

  if (message.type === "LEARNLENS_CAPTURE_STATUS" || message.type === "LEARNLENS_CAPTION_SEGMENT") {
    void captionStateReady.then(() => {
      const senderTabId = sender.tab?.id;
      if (senderTabId === undefined || senderTabId !== captionCaptureTabId) return;
      if (message.type === "LEARNLENS_CAPTION_SEGMENT" &&
        !shouldAcceptCaptionForVideo(true, captionCaptureVideoId, message.videoId)) return;
      broadcast(message);
    });
    return;
  }

  if (message.type === "LEARNLENS_GET_ACTIVE_CONTEXT") {
    chrome.storage.session.get("activeVideoContext", (result) => {
      const response: ActiveContextResponse = {
        context: Object.prototype.hasOwnProperty.call(result, "activeVideoContext")
          ? (result.activeVideoContext as VideoContext | null)
          : activeContext
      };
      sendResponse(response);
    });
    return true;
  }
});

// Chrome's supported toolbar-click integration is the built-in side-panel
// behavior. Calling sidePanel.open() from action.onClicked is unreliable here:
// Chrome may not dispatch that event when the side-panel action owns the click.
// Configure it at worker startup and after installation/update so a normal
// left-click on the extension icon always opens LearnLens.
function configureSidePanelAction(): void {
  void chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true }).catch((error: unknown) => {
    console.error("LearnLens could not enable toolbar side-panel behavior.", error);
  });
}

chrome.runtime.onInstalled.addListener(configureSidePanelAction);
configureSidePanelAction();

function isMicrophonePermissionTabUrl(url: string | undefined): boolean {
  return Boolean(url && url.startsWith(chrome.runtime.getURL("microphone-permission.html")));
}

chrome.tabs.onActivated.addListener(({ tabId }) => {
  // The temporary permission page is part of the active Tutor interaction.
  // Do not switch lesson context or stop a YouTube capture just because it opens.
  void captionStateReady.then(() => chrome.tabs.get(tabId)).then((tab) => {
    if (isMicrophonePermissionTabUrl(tab.url)) return;
    if (captionCaptureTabId !== null && captionCaptureTabId !== tabId) {
      void stopCaptionCapture(captionCaptureTabId, "Capture paused because you switched to another tab.");
    }
    void syncActiveTabContext(tabId);
  }).catch(() => undefined);
});

chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (isMicrophonePermissionTabUrl(changeInfo.url ?? tab.url)) return;
  if (changeInfo.url) {
    void captionStateReady.then(() => {
      const nextVideoId = videoIdFromUrl(changeInfo.url) ?? "";
      if (captionCaptureTabId === tabId &&
        shouldStopCaptureForVideoChange(true, captionCaptureVideoId, nextVideoId || null)) {
        void stopCaptionCapture(tabId, "Capture stopped because the YouTube video changed. Start again to capture the next lesson.", captionCaptureVideoId);
      }
    });
  }
  if (tab.active && (changeInfo.url || changeInfo.title || changeInfo.status === "complete")) {
    void syncActiveTabContext(tabId);
  }
});

chrome.tabs.onRemoved.addListener((tabId) => {
  void captionStateReady.then(async () => {
    if (captionCaptureTabId !== tabId) return;
    captionCaptureTabId = null;
    captionCaptureVideoId = "";
    await chrome.storage.session.remove(["captionCaptureTabId", "captionCaptureVideoId"]).catch(() => undefined);
    broadcast({ type: "LEARNLENS_CAPTURE_STATUS", payload: { status: "idle", message: "Capture stopped because the lesson tab was closed." } });
  });
});

chrome.windows.onFocusChanged.addListener((windowId) => {
  if (windowId === chrome.windows.WINDOW_ID_NONE) return;
  void chrome.tabs.query({ active: true, windowId }).then(([tab]) => {
    if (tab?.id !== undefined && !isMicrophonePermissionTabUrl(tab.url)) {
      void syncActiveTabContext(tab.id);
    }
  }).catch(() => undefined);
});
