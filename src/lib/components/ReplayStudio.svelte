<script>
  import { onMount } from "svelte";
  // Bundled rather than pulled from a CDN, so the stylesheet can never drift
  // out of step with the maplibre-gl version in package.json.
  import "maplibre-gl/dist/maplibre-gl.css";
  import { TRAIL_COLORS } from "$lib/theme.js";
  import { createReplayMap } from "$lib/replay/map.js";
  import { startReplay, suggestedDuration } from "$lib/replay/replay.js";
  import {
    overlayStats,
    PLACEHOLDER_VALUES,
  } from "$lib/replay/overlay-stats.js";
  import ColorSwatches from "./ColorSwatches.svelte";
  import Icon from "./Icon.svelte";
  import ReplayOverlay from "./ReplayOverlay.svelte";
  import Toggle from "./Toggle.svelte";

  /**
   * @type {{
   *   track: ReturnType<import('$lib/track.js').createTrack>,
   *   visible: boolean,
   * }}
   */
  let { track, visible } = $props();

  /** Portrait preview width in CSS pixels; the overlay sizes assume it. */
  const PREVIEW_WIDTH = 338;

  const DURATION_STEP = 5;
  const DURATION_MIN = 15;

  let mapContainer = $state(null);
  let scene = $state(null);
  let satelliteSupported = $state(false);

  /** idle → ready → playing | recording → done */
  let phase = $state("idle");
  let running = null;

  let progress = $state(0);
  let values = $state({ ...PLACEHOLDER_VALUES });
  let toast = $state({ text: "", opacity: 0 });
  let video = $state(null);

  let follow = $state(true);
  let portrait = $state(true);
  let bicycle = $state(false);
  let satellite = $state(false);
  let branding = $state(true);
  let kmMarkers = $state(true);
  let show = $state({
    time: true,
    distance: true,
    elevGain: true,
    pace: true,
  });
  let trailColor = $state(TRAIL_COLORS[0].value);

  /** null means "follow the suggestion"; a number is the user's override. */
  let durationOverride = $state(null);

  const durationMax = $derived(bicycle ? 90 : 60);
  const duration = $derived(
    durationOverride ?? suggestedDuration(track.totalDistance, bicycle),
  );

  const idle = $derived(phase === "idle");
  const animating = $derived(phase === "playing" || phase === "recording");

  /** Placeholder numbers until a replay has actually run. */
  const displayed = $derived(phase === "ready" ? PLACEHOLDER_VALUES : values);
  const stats = $derived(overlayStats(show, displayed));

  onMount(() => {
    let cancelled = false;
    createReplayMap(mapContainer, track, { trailColor, satellite }).then(
      (s) => {
        if (cancelled) {
          s.destroy();
          return;
        }
        scene = s;
        satelliteSupported = s.satelliteSupported;
        phase = "ready";
      },
    );

    return () => {
      cancelled = true;
      running?.stop();
      scene?.destroy();
      if (video) URL.revokeObjectURL(video.url);
    };
  });

  // MapLibre sizes itself to a container it can measure, and this one starts
  // hidden behind the other tab — so it has to be told once it is on screen.
  // Re-framing the route matters as much as the resize: a fit computed against
  // a zero-sized container leaves the whole city in view instead of the run.
  $effect(() => {
    if (!visible || !scene) return;
    const id = setTimeout(() => {
      scene.resize();
      // Only when idle; mid-replay the camera owns the view.
      if (phase === "ready") scene.fitTrack();
    }, 50);
    return () => clearTimeout(id);
  });

  function play(record) {
    if (!scene) return;
    running?.stop();

    if (video) {
      URL.revokeObjectURL(video.url);
      video = null;
    }
    progress = 0;
    values = {
      time: "",
      distance: "",
      elevGain: "",
      pace: "",
      paceLabel: "Pace",
    };
    toast = { text: "", opacity: 0 };
    phase = record ? "recording" : "playing";

    running = startReplay({
      scene,
      track,
      options: {
        durationSeconds: duration,
        follow,
        bicycle,
        record,
        branding,
        kmMarkers,
        show,
      },
      onFrame(state) {
        progress = state.progress;
        values = state.values;
        toast = state.toast;
      },
      onDone(result) {
        running = null;
        video = result;
        phase = "done";
      },
    });
  }

  function stop() {
    running?.stop();
    running = null;
    phase = "ready";
    progress = 0;
    values = { ...PLACEHOLDER_VALUES };
    toast = { text: "", opacity: 0 };
  }

  function download() {
    if (!video) return;
    const a = document.createElement("a");
    a.href = video.url;
    a.download = `run-replay-${Date.now()}.${video.extension}`;
    a.click();
  }

  function setTrailColor(color) {
    trailColor = color;
    scene?.setTrailColor(color);
  }

  function toggleSatellite() {
    satellite = !satellite;
    scene?.setSatellite(satellite);
  }

  function togglePortrait() {
    portrait = !portrait;
    setTimeout(() => scene?.resize(), 50);
  }
</script>

<div class="flex flex-col gap-4">
  <div class="flex flex-col gap-4 lg:flex-row">
    <!-- Map -->
    <div
      class="relative overflow-hidden rounded-xl border border-gray-800 shadow-2xl {portrait
        ? 'mx-auto shrink-0'
        : 'min-w-0 flex-1'}"
      style={portrait ? `width: ${PREVIEW_WIDTH}px; max-width: 100%;` : ""}
    >
      <div
        bind:this={mapContainer}
        class={portrait ? "" : "w-full"}
        style={portrait
          ? "aspect-ratio: 9 / 16; width: 100%;"
          : "height: 540px;"}
      ></div>

      {#if animating}
        <div class="absolute right-0 bottom-0 left-0 h-1 bg-gray-800">
          <div
            class="h-full bg-cyan-500 transition-all duration-100"
            style="width: {progress * 100}%"
          ></div>
        </div>
      {/if}

      {#if phase === "recording"}
        <div
          class="absolute top-4 right-4 flex items-center gap-2 rounded-full border border-red-500/40 bg-red-500/20 px-3 py-1.5 text-xs font-medium text-red-400"
        >
          <span class="h-2 w-2 animate-pulse rounded-full bg-red-500"></span>
          Recording…
        </div>
      {/if}

      {#if !idle}
        <ReplayOverlay
          {stats}
          {toast}
          {branding}
          grid={portrait}
          showToast={animating}
        />
      {/if}
    </div>

    <!-- Settings -->
    {#if !idle}
      <div class="flex shrink-0 flex-col gap-3 pt-2 lg:w-56 lg:pt-0">
        {#if satelliteSupported}
          <Toggle
            checked={satellite}
            onchange={toggleSatellite}
            label="Satellite"
            description="Satellite imagery"
          />
        {/if}
        <Toggle
          checked={bicycle}
          onchange={() => (bicycle = !bicycle)}
          label="Bicycle"
          description="5km markers, wider view"
        />
        <Toggle
          checked={portrait}
          onchange={togglePortrait}
          label="Portrait 9:16"
          description="Story format"
        />
        <Toggle
          checked={follow}
          onchange={() => (follow = !follow)}
          label="Follow Me"
          description="Camera tracks runner"
        />
        <Toggle
          checked={show.time}
          onchange={() => (show.time = !show.time)}
          label="Show Time"
          description="Elapsed time overlay"
        />
        <Toggle
          checked={show.distance}
          onchange={() => (show.distance = !show.distance)}
          label="Show Distance"
          description="Distance overlay"
        />
        <Toggle
          checked={show.elevGain}
          onchange={() => (show.elevGain = !show.elevGain)}
          label="Elev. Gain"
          description="Cumulative elevation"
        />
        <Toggle
          checked={show.pace}
          onchange={() => (show.pace = !show.pace)}
          label="Current Pace"
          description="Live min/km pace"
        />
        <Toggle
          checked={kmMarkers}
          onchange={() => (kmMarkers = !kmMarkers)}
          label="Km Markers"
          description="Pin with split time"
        />
        <Toggle
          checked={branding}
          onchange={() => (branding = !branding)}
          label="Watermark"
          description="Branding on the video"
        />

        <ColorSwatches
          value={trailColor}
          onselect={setTrailColor}
          label="Trail Color"
        />

        <div class="mt-1 flex flex-col gap-1">
          <span class="text-sm text-gray-300">
            Duration: <span class="font-medium text-white">{duration}s</span>
          </span>
          <div class="flex items-center gap-2">
            <input
              type="range"
              min={DURATION_MIN}
              max={durationMax}
              step={DURATION_STEP}
              value={duration}
              aria-label="Video duration in seconds"
              oninput={(e) => (durationOverride = Number(e.target.value))}
              class="flex-1 cursor-pointer accent-cyan-500"
            />
            {#if durationOverride !== null}
              <button
                onclick={() => (durationOverride = null)}
                class="cursor-pointer text-xs whitespace-nowrap text-cyan-400 transition hover:text-cyan-300"
                >Auto</button
              >
            {/if}
          </div>
        </div>
      </div>
    {/if}
  </div>

  <!-- Controls -->
  <div class="flex flex-wrap items-center justify-center gap-3">
    {#if !idle}
      <button
        onclick={() => play(false)}
        class="flex cursor-pointer items-center gap-2 rounded-lg bg-gray-800 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-gray-700"
      >
        <Icon name="play" />
        Preview
      </button>
      <button
        onclick={() => play(true)}
        class="flex cursor-pointer items-center gap-2 rounded-lg bg-cyan-600 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-cyan-500"
      >
        <Icon name="record" />
        Record {duration}s Video
      </button>
    {/if}

    {#if animating}
      <button
        onclick={stop}
        class="flex cursor-pointer items-center gap-2 rounded-lg bg-red-600 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-red-500"
      >
        <Icon name="stop" />
        Stop
      </button>
    {/if}

    {#if video}
      <button
        onclick={download}
        class="flex cursor-pointer items-center gap-2 rounded-lg bg-green-600 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-green-500"
      >
        <Icon name="download" />
        Download Video
      </button>
    {/if}
  </div>

  {#if video}
    <div class="mt-2 flex flex-col items-center gap-2">
      <p class="text-sm text-gray-500">Video preview</p>
      <!-- svelte-ignore a11y_media_has_caption -->
      <video
        src={video.url}
        controls
        class="rounded-lg border border-gray-800 {portrait
          ? 'mx-auto'
          : 'w-full max-w-2xl'}"
        style={portrait
          ? "max-height: 70vh; aspect-ratio: 9/16;"
          : "max-height: 400px;"}
      ></video>
    </div>
  {/if}
</div>
