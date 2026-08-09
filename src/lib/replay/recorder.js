/**
 * Video capture.
 *
 * The map canvas alone would record without any of the stat overlays, so each
 * frame is composited — map first, then overlays — onto a second canvas, and
 * that canvas is what MediaRecorder streams.
 */
import { drawRecordingOverlays } from "./overlays.js";

/** 5 Mbps, tuned for 1080×1920. */
const BITRATE = 5_000_000;

/**
 * Container preferences, best first. MP4/H.264 plays everywhere — WhatsApp,
 * iOS, Instagram — so it is worth having, but Firefox only offers WebM.
 */
const CANDIDATE_TYPES = [
  { mimeType: "video/mp4;codecs=avc1", extension: "mp4" },
  { mimeType: "video/webm;codecs=h264", extension: "webm" },
  { mimeType: "video/webm;codecs=vp9", extension: "webm" },
];

/** The first container this browser can actually encode. */
function pickVideoType() {
  return (
    CANDIDATE_TYPES.find((c) => MediaRecorder.isTypeSupported(c.mimeType)) ??
    CANDIDATE_TYPES[CANDIDATE_TYPES.length - 1]
  );
}

/**
 * Start recording the replay. Call `captureFrame` once per animation frame,
 * then `stop()`.
 *
 * @param {{canvas: HTMLCanvasElement}} scene The replay map.
 * @param {number} fps
 */
export function startRecording(scene, fps) {
  const source = scene.canvas;
  // Match the map canvas exactly so the recording is framed like the preview.
  const composite = document.createElement("canvas");
  composite.width = source.width;
  composite.height = source.height;
  const ctx = composite.getContext("2d");

  const { mimeType, extension } = pickVideoType();
  const chunks = [];
  const recorder = new MediaRecorder(composite.captureStream(fps), {
    mimeType,
    videoBitsPerSecond: BITRATE,
  });
  recorder.ondataavailable = (e) => {
    if (e.data.size > 0) chunks.push(e.data);
  };
  recorder.start();

  return {
    extension,

    /**
     * Composite one frame: the map as it stands, plus the overlays.
     * @param {Parameters<typeof drawRecordingOverlays>[3]} frame
     */
    captureFrame(frame) {
      ctx.clearRect(0, 0, composite.width, composite.height);
      ctx.drawImage(scene.canvas, 0, 0, composite.width, composite.height);
      drawRecordingOverlays(ctx, composite.width, composite.height, frame);
    },

    /**
     * Finish and hand back an object URL for the video. The caller owns that
     * URL and should revoke it when done.
     * @returns {Promise<{url: string, extension: string}>}
     */
    stop() {
      return new Promise((resolve) => {
        recorder.onstop = () => {
          const blob = new Blob(chunks, { type: mimeType });
          resolve({ url: URL.createObjectURL(blob), extension });
        };
        // Give the final composited frame time to reach the stream.
        setTimeout(() => recorder.stop(), 200);
      });
    },

    /** Abandon the recording without producing a file. */
    cancel() {
      recorder.onstop = null;
      if (recorder.state !== "inactive") recorder.stop();
    },
  };
}
