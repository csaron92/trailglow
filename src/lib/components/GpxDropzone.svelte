<script>
  import Icon from "./Icon.svelte";

  /** @type {{ onfile: (file: File) => void, error?: string|null }} */
  let { onfile, error = null } = $props();

  let input = $state(null);
  let dragging = $state(false);

  function handleDrop(e) {
    e.preventDefault();
    dragging = false;
    const file = e.dataTransfer?.files?.[0];
    if (file?.name.toLowerCase().endsWith(".gpx")) onfile(file);
  }

  function handleChange(e) {
    const file = e.target.files?.[0];
    if (file) onfile(file);
    // Clear it so re-picking the same file fires `change` again.
    e.target.value = "";
  }
</script>

<div
  class="w-full max-w-lg"
  role="region"
  ondrop={handleDrop}
  ondragover={(e) => {
    e.preventDefault();
    dragging = true;
  }}
  ondragleave={() => (dragging = false)}
>
  <label
    for="gpx-input"
    class="flex h-64 w-full cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed bg-gray-900/50 backdrop-blur transition-colors {dragging
      ? 'border-cyan-500'
      : 'border-gray-700 hover:border-cyan-500'}"
  >
    <div class="flex flex-col items-center gap-4 p-6">
      <div
        class="flex h-16 w-16 items-center justify-center rounded-full bg-gray-800"
      >
        <Icon name="upload" class="h-8 w-8 text-cyan-400" strokeWidth={1.5} />
      </div>
      <div class="text-center">
        <p class="text-lg font-medium text-gray-200">Drop your GPX file here</p>
        <p class="mt-1 text-sm text-gray-500">
          or click to browse • Garmin, Strava, etc.
        </p>
      </div>
    </div>
  </label>
  <input
    bind:this={input}
    id="gpx-input"
    type="file"
    accept=".gpx"
    class="hidden"
    onchange={handleChange}
  />
</div>

{#if error}
  <div
    class="mt-4 w-full max-w-lg rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-400"
  >
    {error}
  </div>
{/if}
