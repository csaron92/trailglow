<script>
  import { site } from "$lib/config.js";
  import { parseGPX } from "$lib/gpx.js";
  import { createTrack } from "$lib/track.js";
  import CardStudio from "$lib/components/CardStudio.svelte";
  import GpxDropzone from "$lib/components/GpxDropzone.svelte";
  import Icon from "$lib/components/Icon.svelte";
  import ReplayStudio from "$lib/components/ReplayStudio.svelte";

  let track = $state(null);
  let fileName = $state("");
  let error = $state(null);
  let activeTab = $state("image");

  /**
   * Remounts the studios when a new file is loaded, so neither has to
   * unpick the previous activity's map layers and canvas state.
   */
  let loadCount = $state(0);

  const runName = $derived(track ? suggestRunName(track.points[0]?.time) : "");

  async function loadFile(file) {
    error = null;
    try {
      const parsed = parseGPX(await file.text());
      track = createTrack(parsed.points, parsed.bounds);
      fileName = file.name;
      loadCount++;
    } catch (err) {
      error = `Failed to parse GPX: ${err.message}`;
    }
  }

  function reset() {
    track = null;
    fileName = "";
    error = null;
    activeTab = "image";
  }

  /** "Morning Run", "Evening Run", … from the activity's start time. */
  function suggestRunName(isoTime) {
    if (!isoTime) return "";
    const hour = new Date(isoTime).getHours();
    if (hour >= 5 && hour < 12) return "Morning Run";
    if (hour >= 12 && hour < 17) return "Afternoon Run";
    if (hour >= 17 && hour < 21) return "Evening Run";
    return "Night Run";
  }
</script>

<svelte:head>
  <title>{site.name} — {site.tagline}</title>
  <meta
    name="description"
    content="Turn a GPX file into a 3D replay video or a shareable stats card. Runs entirely in your browser — nothing is uploaded."
  />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link
    href="https://fonts.googleapis.com/css2?family=Anton&family=Barlow+Condensed:wght@900&family=Bebas+Neue&family=Black+Han+Sans&family=Inter:ital,opsz,wght@0,14..32,400;0,14..32,500;0,14..32,600;0,14..32,700;0,14..32,900;1,14..32,400;1,14..32,700;1,14..32,900&family=Oswald:wght@600;700&family=Russo+One&display=swap"
    rel="stylesheet"
  />
</svelte:head>

<main class="flex flex-1 flex-col items-center justify-center p-4">
  {#if !track}
    <GpxDropzone onfile={loadFile} {error} />
  {:else}
    <div class="flex w-full max-w-6xl flex-col gap-4">
      <div class="flex items-center justify-between text-sm text-gray-400">
        <span class="flex items-center gap-2">
          <Icon name="file" class="h-4 w-4 text-cyan-500" />
          {fileName}
          <span class="text-gray-600">•</span>
          <span>{track.points.length.toLocaleString()} track points</span>
        </span>
        <button
          onclick={reset}
          class="cursor-pointer text-sm text-gray-400 transition hover:text-white"
        >
          ← New file
        </button>
      </div>

      <div class="flex justify-center">
        <div
          class="flex gap-1 rounded-xl border border-gray-800 bg-gray-900/60 p-1"
        >
          {#each [{ id: "video", label: "🎬 Video" }, { id: "image", label: "🖼 Image" }] as tab (tab.id)}
            <button
              onclick={() => (activeTab = tab.id)}
              aria-pressed={activeTab === tab.id}
              class="cursor-pointer rounded-lg px-5 py-2 text-sm font-semibold transition {activeTab ===
              tab.id
                ? 'bg-gray-700 text-white shadow'
                : 'text-gray-400 hover:text-white'}"
            >
              {tab.label}
            </button>
          {/each}
        </div>
      </div>

      <!-- Kept mounted while hidden: tearing the map down and rebuilding it on
           every tab switch would drop the user's settings and cost a reload. -->
      <div style:display={activeTab === "video" ? "" : "none"}>
        {#key loadCount}
          <ReplayStudio {track} visible={activeTab === "video"} />
        {/key}
      </div>

      {#if activeTab === "image"}
        {#key loadCount}
          <CardStudio {track} defaultName={runName} />
        {/key}
      {/if}
    </div>
  {/if}
</main>
