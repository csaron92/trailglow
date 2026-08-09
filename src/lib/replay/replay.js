/**
 * The replay animation.
 *
 * Drives the map for a fixed number of frames: the orb runs the route, the
 * trail draws itself behind, km markers appear as they are passed, and the
 * camera follows. Recording is the same loop with each frame composited to a
 * video stream, so the preview and the export can never drift apart.
 */
import {
  formatTime,
  formatDistance,
  formatElevation,
  formatPace,
} from "../format.js";
import { createFollowCamera } from "./camera.js";
import { overlayStats } from "./overlay-stats.js";
import { startRecording } from "./recorder.js";

export const FPS = 60;

/** Zoom held while following, tighter on foot than on a bike. */
const FOLLOW_ZOOM = { run: 15.5, bike: 14.0 };

/** Seconds spent pulling back to the bird's-eye view once the route is done. */
const ZOOM_OUT_SECONDS = 3;

/** How long a km toast stays up, and how much of that is held at full opacity. */
const TOAST_FRAMES = FPS;
const TOAST_HOLD = 0.5;

/** Pace is noisy frame to frame; this exponential average calms it down. */
const PACE_SMOOTHING = 0.05;

/** Below this fraction the pace reading is not yet meaningful. */
const PACE_START_FRACTION = 0.005;

/**
 * Suggested video length for a route, in seconds.
 *
 * Long routes need longer videos, but not proportionally — a marathon at the
 * same seconds-per-km as a 5k would run for minutes. The log curve gives
 * roughly 20s/5km, 30s/10km, 50s/42km on foot, and a longer, wider-ranging
 * curve for rides.
 *
 * @param {number} totalMeters
 * @param {boolean} bicycle
 */
export function suggestedDuration(totalMeters, bicycle) {
  const km = totalMeters / 1000;
  if (!km) return 30;
  if (bicycle) {
    return Math.round(clamp(20 + 18 * Math.log(km / 10 + 1), 20, 90));
  }
  return Math.round(clamp(15 + 15 * Math.log(km / 5 + 1), 15, 60));
}

/**
 * Play the replay, optionally recording it.
 *
 * @param {object} args
 * @param {ReturnType<import('./map.js').createReplayMap>} args.scene
 * @param {ReturnType<import('../track.js').createTrack>} args.track
 * @param {object} args.options
 * @param {number} args.options.durationSeconds
 * @param {boolean} args.options.follow
 * @param {boolean} args.options.bicycle
 * @param {boolean} args.options.record
 * @param {boolean} args.options.branding
 * @param {boolean} args.options.kmMarkers
 * @param {{time: boolean, distance: boolean, elevGain: boolean, pace: boolean}} args.options.show
 * @param {(state: {progress: number, values: object, toast: {text: string, opacity: number}}) => void} args.onFrame
 * @param {(result: {url: string, extension: string}|null) => void} args.onDone
 * @returns {{stop: () => void}} Call `stop` to abandon the replay early.
 */
export function startReplay({ scene, track, options, onFrame, onDone }) {
  const replayFrames = Math.round(options.durationSeconds * FPS);
  const zoomOutFrames = options.follow ? ZOOM_OUT_SECONDS * FPS : 0;
  const totalFrames = replayFrames + zoomOutFrames;
  const followZoom = options.bicycle ? FOLLOW_ZOOM.bike : FOLLOW_ZOOM.run;
  const intervalKm = options.bicycle ? 5 : 1;

  scene.reset();

  const splits = options.kmMarkers ? track.splits(intervalKm) : [];
  const camera = options.follow
    ? createFollowCamera(track, {
        followZoom,
        // Measuring both framings up front means the zoom ramp has fixed
        // endpoints instead of re-fitting the bounds every frame.
        overviewZoom: scene.fitTrack(),
        birdsEyeZoom: scene.fitTrack({ pitch: 0, bearing: 0 }),
        replayFrames,
        zoomOutFrames,
      })
    : null;
  if (camera) scene.fitTrack(); // restore the opening view

  const recorder = options.record ? startRecording(scene, FPS) : null;

  const trail = [];
  const values = {
    time: "",
    distance: "",
    elevGain: "",
    pace: "",
    paceLabel: "Pace",
  };
  let toast = { text: "", opacity: 0 };
  let toastFrame = 0;
  let revealed = 0;
  let smoothedPace = 0;
  let frame = 0;
  let animationId = null;
  let stopped = false;

  function tick() {
    frame++;
    const routeFraction = Math.min(frame / replayFrames, 1);
    const position = track.positionAt(routeFraction);

    if (frame <= replayFrames) trail.push([position.lng, position.lat]);

    updateValues(routeFraction);
    scene.setOrb(position);
    scene.setTrail([...trail]);

    if (options.kmMarkers) updateSplits(routeFraction);

    if (camera) scene.applyPose(camera.step(frame, routeFraction, position));

    // Copy so the consumer sees a new object each frame — `values` is mutated
    // in place to avoid allocating five strings sixty times a second.
    onFrame({
      progress: Math.min(frame / totalFrames, 1),
      values: { ...values },
      toast,
    });

    recorder?.captureFrame({
      branding: options.branding,
      toast,
      stats: overlayStats(options.show, values),
    });

    if (frame < totalFrames) {
      animationId = requestAnimationFrame(tick);
    } else {
      finish();
    }
  }

  function updateValues(routeFraction) {
    if (options.show.time) {
      values.time = formatTime(track.timeAt(routeFraction));
    }
    if (options.show.distance) {
      values.distance = formatDistance(routeFraction * track.totalDistance);
    }
    if (options.show.elevGain) {
      values.elevGain = formatElevation(track.elevGainAt(routeFraction));
    }
    if (options.show.pace && routeFraction > PACE_START_FRACTION) {
      const raw = track.paceAt(routeFraction);
      if (raw > 0 && raw < 3600) {
        smoothedPace =
          smoothedPace > 0
            ? smoothedPace + PACE_SMOOTHING * (raw - smoothedPace)
            : raw;
        values.pace = formatPace(smoothedPace);
      }
    }
  }

  /** Reveal any milestone the runner has now passed, and fade the last toast. */
  function updateSplits(routeFraction) {
    const covered = routeFraction * track.totalDistance;
    const reached = splits.filter((s) => s.distance <= covered).length;

    if (reached > revealed) {
      revealed = reached;
      const split = splits[revealed - 1];
      const pace =
        split.secPerKm === null ? "" : ` — ${formatPace(split.secPerKm)}`;
      toast = { text: `KM ${split.km}${pace}`, opacity: 1 };
      toastFrame = frame;
      scene.setSplits(splits.slice(0, revealed), formatPace);
    }

    if (toast.opacity > 0) {
      toast = { ...toast, opacity: toastOpacity(frame - toastFrame) };
    }
  }

  function finish() {
    // The route is over, so a live pace reading no longer means anything —
    // leave the average on screen instead.
    if (options.show.pace) {
      const { avgSecPerKm } = track.stats;
      if (avgSecPerKm) {
        values.pace = formatPace(avgSecPerKm);
        values.paceLabel = "Avg Pace";
        onFrame({ progress: 1, values: { ...values }, toast });
      }
    }
    if (recorder) {
      recorder.stop().then((result) => onDone(result));
    } else {
      onDone(null);
    }
  }

  animationId = requestAnimationFrame(tick);

  return {
    stop() {
      if (stopped) return;
      stopped = true;
      if (animationId) cancelAnimationFrame(animationId);
      recorder?.cancel();
      scene.reset();
    },
  };
}

/** Full opacity for the first half of the toast's life, then a linear fade. */
function toastOpacity(elapsedFrames) {
  if (elapsedFrames >= TOAST_FRAMES) return 0;
  const hold = Math.round(TOAST_FRAMES * TOAST_HOLD);
  if (elapsedFrames <= hold) return 1;
  return 1 - (elapsedFrames - hold) / (TOAST_FRAMES - hold);
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}
