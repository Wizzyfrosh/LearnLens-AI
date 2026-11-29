const grantButton = document.getElementById("grant-microphone") as HTMLButtonElement | null;
const closeButton = document.getElementById("close-tab") as HTMLButtonElement | null;
const status = document.getElementById("permission-status");

function showStatus(message: string, isError = false): void {
  if (!status) return;
  status.textContent = message;
  status.classList.toggle("error", isError);
}

grantButton?.addEventListener("click", async () => {
  if (!navigator.mediaDevices?.getUserMedia) {
    const message = "This Chrome page cannot request microphone access. Check Chrome's microphone settings and try again.";
    showStatus(message, true);
    chrome.runtime.sendMessage({ type: "LEARNLENS_MIC_PERMISSION_RESULT", granted: false, message } satisfies import("./shared/messages").ExtensionMessage).catch(() => undefined);
    return;
  }

  grantButton.disabled = true;
  showStatus("Waiting for Chrome's microphone permission…");
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      video: false
    });
    stream.getTracks().forEach((track) => track.stop());
    const message = "Microphone permission granted. Return to LearnLens and press Speak again.";
    showStatus(message);
    chrome.runtime.sendMessage({ type: "LEARNLENS_MIC_PERMISSION_RESULT", granted: true } satisfies import("./shared/messages").ExtensionMessage).catch(() => undefined);
    grantButton.textContent = "Permission granted";
  } catch (cause) {
    const message = cause instanceof DOMException && cause.name === "NotAllowedError"
      ? "Microphone access was denied or blocked. Allow microphone access for LearnLens in Chrome site settings, then try again."
      : "Chrome could not grant microphone access. " + (cause instanceof Error ? cause.message : "Try again.");
    showStatus(message, true);
    chrome.runtime.sendMessage({ type: "LEARNLENS_MIC_PERMISSION_RESULT", granted: false, message } satisfies import("./shared/messages").ExtensionMessage).catch(() => undefined);
    grantButton.disabled = false;
  }
});

closeButton?.addEventListener("click", () => {
  chrome.tabs.getCurrent((tab) => {
    if (tab?.id !== undefined) chrome.tabs.remove(tab.id);
    else window.close();
  });
});
