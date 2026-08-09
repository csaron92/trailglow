<script>
  import { CARD_SIZES, PREVIEW_SIZES, renderCard } from "$lib/card/render.js";
  import { BG_PRESETS, HEADING_FONTS, TRAIL_COLORS } from "$lib/theme.js";
  import ColorSwatches from "./ColorSwatches.svelte";
  import Icon from "./Icon.svelte";
  import Toggle from "./Toggle.svelte";

  /**
   * @type {{
   *   track: ReturnType<import('$lib/track.js').createTrack>,
   *   defaultName: string,
   * }}
   */
  let { track, defaultName } = $props();

  let canvas = $state(null);

  let format = $state("square");
  // Seeded once and then owned by the text field. The parent remounts this
  // component per file, so a new activity still gets its own suggested name.
  // svelte-ignore state_referenced_locally
  let runName = $state(defaultName);
  let font = $state(HEADING_FONTS[0].name);
  let bgIndex = $state(0);
  let accent = $state(TRAIL_COLORS[0].value);
  let showTrack = $state(true);
  let showMap = $state(false);
  let show = $state({
    time: true,
    pace: true,
    distance: true,
    elevGain: true,
    avgHR: true,
    maxHR: true,
    cadence: true,
    speed: true,
  });

  const stats = $derived(track.stats);

  /** Stat toggles are hidden when the GPX carries no such data. */
  const available = $derived({
    avgHR: stats.avgHR !== null,
    maxHR: stats.maxHR !== null,
    cadence: stats.avgCad !== null,
    speed: stats.avgSpeedKmh !== null,
  });

  const options = $derived({
    format,
    runName,
    font,
    bgIndex,
    accent,
    showTrack,
    showMap,
    show,
    track,
  });

  // Repaint the preview whenever any setting changes.
  $effect(() => {
    if (!canvas) return;
    const settings = { ...options, show: { ...show } };

    // Back the canvas at device resolution so the preview is not soft on
    // Retina displays, while CSS keeps it at its layout size.
    const preview = PREVIEW_SIZES[format];
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(preview.width * dpr);
    canvas.height = Math.round(preview.height * dpr);
    canvas.style.width = `${preview.width}px`;
    canvas.style.height = `${preview.height}px`;

    renderCard(canvas, settings);
  });

  async function download() {
    const size = CARD_SIZES[format];
    const exportCanvas = document.createElement("canvas");
    exportCanvas.width = size.width;
    exportCanvas.height = size.height;
    await renderCard(exportCanvas, { ...options, show: { ...show } });

    exportCanvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${runName || "run"}-${Date.now()}.png`;
      a.click();
      URL.revokeObjectURL(url);
    }, "image/png");
  }
</script>

<div class="flex flex-col items-start gap-6 xl:flex-row">
  <!-- Preview -->
  <div class="flex shrink-0 flex-col items-center gap-3">
    <canvas
      bind:this={canvas}
      class="block rounded-xl border border-gray-800 shadow-2xl"
    ></canvas>
    <button
      onclick={download}
      class="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-purple-600 px-6 py-2.5 text-sm font-semibold text-white shadow-lg shadow-purple-500/20 transition hover:bg-purple-500"
    >
      <Icon name="download" />
      Download 1080px PNG
    </button>
  </div>

  <!-- Settings -->
  <div class="flex min-w-0 flex-1 flex-col gap-5">
    <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <div class="flex flex-col gap-2">
        <span
          class="text-xs font-semibold tracking-widest text-gray-400 uppercase"
          >Format</span
        >
        <div class="flex gap-2">
          {#each [{ id: "portrait", glyph: "▯", ratio: "9:16" }, { id: "square", glyph: "□", ratio: "1:1" }] as option (option.id)}
            <button
              onclick={() => (format = option.id)}
              aria-pressed={format === option.id}
              class="flex-1 cursor-pointer rounded-lg border py-3 text-center text-sm font-medium transition {format ===
              option.id
                ? 'border-gray-500 bg-gray-700 text-white'
                : 'border-gray-700 bg-gray-900 text-gray-400 hover:text-white'}"
            >
              <span class="mb-0.5 block text-lg leading-none"
                >{option.glyph}</span
              >
              <span class="block text-xs">{option.ratio}</span>
            </button>
          {/each}
        </div>
      </div>

      <div class="flex flex-col gap-2">
        <label
          for="card-run-name"
          class="text-xs font-semibold tracking-widest text-gray-400 uppercase"
          >Run Name</label
        >
        <input
          id="card-run-name"
          type="text"
          bind:value={runName}
          placeholder="Morning Run"
          maxlength="40"
          class="w-full rounded-lg border border-gray-700 bg-gray-900 px-3 py-2 text-sm text-white placeholder-gray-600 transition focus:border-purple-500 focus:outline-none"
        />
      </div>
    </div>

    <div class="flex flex-col gap-2">
      <span
        class="text-xs font-semibold tracking-widest text-gray-400 uppercase"
        >Background</span
      >
      <div class="grid grid-cols-4 gap-2">
        {#each BG_PRESETS as preset, i (preset.name)}
          <button
            onclick={() => (bgIndex = i)}
            aria-pressed={bgIndex === i}
            class="group flex cursor-pointer flex-col items-center gap-1"
          >
            <div
              class="h-9 w-full rounded-lg border-2 transition {bgIndex === i
                ? 'scale-105 border-white'
                : 'border-transparent group-hover:border-gray-500'}"
              style="background: linear-gradient(135deg, {preset
                .stops[0]}, {preset.stops[preset.stops.length - 1]});"
            ></div>
            <span
              class="text-center text-[10px] leading-tight text-gray-500 transition group-hover:text-gray-300"
              >{preset.name}</span
            >
          </button>
        {/each}
      </div>
    </div>

    <div class="flex flex-col gap-2">
      <span
        class="text-xs font-semibold tracking-widest text-gray-400 uppercase"
        >Font</span
      >
      <div class="grid grid-cols-3 gap-2">
        {#each HEADING_FONTS as option (option.name)}
          <button
            onclick={() => (font = option.name)}
            aria-pressed={font === option.name}
            class="cursor-pointer rounded-lg border px-2 py-2.5 text-center text-sm transition {font ===
            option.name
              ? 'border-gray-500 bg-gray-700 text-white'
              : 'border-gray-700 bg-gray-900 text-gray-400 hover:text-white'}"
            style="font-family: '{option.name}', sans-serif; font-weight: {option.weight};"
          >
            {option.display}
          </button>
        {/each}
      </div>
    </div>

    <div class="flex flex-col gap-2">
      <span
        class="text-xs font-semibold tracking-widest text-gray-400 uppercase"
        >Accent Color</span
      >
      <ColorSwatches value={accent} onselect={(c) => (accent = c)} />
    </div>

    <div class="flex flex-col gap-2">
      <span
        class="text-xs font-semibold tracking-widest text-gray-400 uppercase"
        >Stats &amp; Overlays</span
      >
      <div class="grid grid-cols-2 gap-x-6 gap-y-2">
        <Toggle
          accent="purple"
          checked={showMap}
          onchange={() => (showMap = !showMap)}
          label="Map Backdrop"
        />
        <Toggle
          accent="purple"
          checked={showTrack}
          onchange={() => (showTrack = !showTrack)}
          label="Track Path"
        />
        <Toggle
          accent="purple"
          checked={show.time}
          onchange={() => (show.time = !show.time)}
          label="Total Time"
        />
        <Toggle
          accent="purple"
          checked={show.pace}
          onchange={() => (show.pace = !show.pace)}
          label="Avg Pace"
        />
        <Toggle
          accent="purple"
          checked={show.distance}
          onchange={() => (show.distance = !show.distance)}
          label="Distance"
        />
        <Toggle
          accent="purple"
          checked={show.elevGain}
          onchange={() => (show.elevGain = !show.elevGain)}
          label="Elev. Gain"
        />
        {#if available.avgHR}
          <Toggle
            accent="purple"
            checked={show.avgHR}
            onchange={() => (show.avgHR = !show.avgHR)}
            label="Avg HR"
          />
        {/if}
        {#if available.maxHR}
          <Toggle
            accent="purple"
            checked={show.maxHR}
            onchange={() => (show.maxHR = !show.maxHR)}
            label="Max HR"
          />
        {/if}
        {#if available.cadence}
          <Toggle
            accent="purple"
            checked={show.cadence}
            onchange={() => (show.cadence = !show.cadence)}
            label="Cadence"
          />
        {/if}
        {#if available.speed}
          <Toggle
            accent="purple"
            checked={show.speed}
            onchange={() => (show.speed = !show.speed)}
            label="Avg Speed"
          />
        {/if}
      </div>
    </div>
  </div>
</div>
