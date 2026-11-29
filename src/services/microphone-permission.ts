export type MicrophonePermissionState = "granted" | "prompt" | "denied" | "unsupported";

export async function getMicrophonePermissionState(): Promise<MicrophonePermissionState> {
  if (typeof navigator === "undefined" || !navigator.permissions?.query) return "unsupported";
  try {
    const descriptor = { name: "microphone" } as PermissionDescriptor;
    const result = await navigator.permissions.query(descriptor);
    return result.state;
  } catch {
    return "unsupported";
  }
}

export async function openMicrophonePermissionTab(): Promise<void> {
  if (typeof chrome === "undefined" || !chrome.tabs || !chrome.runtime?.getURL) {
    throw new Error("Chrome could not open the microphone permission tab.");
  }
  await chrome.tabs.create({ url: chrome.runtime.getURL("microphone-permission.html"), active: true });
}
