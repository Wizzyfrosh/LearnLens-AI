export function shouldStopCaptureForVideoChange(
  captureActive: boolean,
  capturedVideoId: string,
  nextVideoId: string | null
): boolean {
  return captureActive && capturedVideoId.length > 0 && nextVideoId !== capturedVideoId;
}

export function shouldAcceptCaptionForVideo(
  captureActive: boolean,
  capturedVideoId: string,
  captionVideoId: string
): boolean {
  return captureActive && capturedVideoId.length > 0 && capturedVideoId === captionVideoId;
}

export function shouldStopCaptureAtVideoEnd(
  captureActive: boolean,
  capturedVideoId: string,
  endedVideoId: string
): boolean {
  return shouldAcceptCaptionForVideo(captureActive, capturedVideoId, endedVideoId);
}
