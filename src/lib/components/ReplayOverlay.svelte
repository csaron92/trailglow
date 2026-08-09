<script>
  import { site } from "$lib/config.js";

  /**
   * The live overlay drawn over the map during a replay.
   *
   * Deliberately mirrors `lib/replay/overlays.js`, which paints the same
   * things onto the recording canvas — they read from the same stat list so
   * the preview matches the exported video.
   *
   * @type {{
   *   stats: Array<{key: string, label: string, value: string, suffix?: string}>,
   *   toast: {text: string, opacity: number},
   *   branding: boolean,
   *   grid: boolean,
   *   showToast: boolean,
   * }}
   */
  let { stats, toast, branding, grid, showToast } = $props();

  const compact = $derived(stats.length >= 3);
  const valueSize = $derived(compact ? "text-2xl" : "text-4xl");
  const labelSize = $derived(compact ? "text-[8px]" : "text-[10px]");
  const useGrid = $derived(grid && stats.length >= 4);

  const SHADOW_LABEL =
    "text-shadow: 0 2px 8px rgba(0,0,0,0.8), 0 0 4px rgba(0,0,0,0.5);";
  const SHADOW_VALUE =
    "text-shadow: 0 2px 12px rgba(0,0,0,0.7), 0 0 4px rgba(0,0,0,0.5);";
</script>

{#if showToast && toast.opacity > 0}
  <div
    class="pointer-events-none absolute top-12 right-0 left-0 flex justify-center"
    style="opacity: {toast.opacity}; font-family: 'Inter', sans-serif; transition: opacity 0.05s linear;"
  >
    <span
      class="rounded-xl bg-black/50 px-4 py-2 text-lg font-black tracking-tight text-white italic backdrop-blur-sm"
      style="text-shadow: 0 2px 8px rgba(0,0,0,0.6);">{toast.text}</span
    >
  </div>
{/if}

{#if branding}
  <div
    class="pointer-events-none absolute top-4 right-4 flex flex-col items-end"
    style="font-family: 'Inter', sans-serif;"
  >
    <span
      class="text-[9px] font-medium tracking-widest text-white/40 uppercase italic"
      style="text-shadow: 0 1px 6px rgba(0,0,0,0.8);">created with</span
    >
    <span
      class="text-sm leading-tight font-black tracking-tight text-white/70 italic"
      style="text-shadow: 0 1px 8px rgba(0,0,0,0.7), 0 0 4px rgba(0,212,255,0.3);"
      >{site.name}</span
    >
    <span
      class="text-[8px] font-medium text-white"
      style="text-shadow: 0 1px 4px rgba(0,0,0,0.8);">{site.domain}</span
    >
  </div>
{/if}

{#if stats.length > 0}
  <div
    class="pointer-events-none absolute right-0 bottom-6 left-0 {useGrid
      ? 'grid grid-cols-2 gap-x-2 gap-y-3 px-6'
      : 'flex justify-evenly'}"
    style="font-family: 'Inter', sans-serif;"
  >
    {#each stats as stat (stat.key)}
      <div class="flex flex-col items-center">
        <span
          class="{labelSize} font-bold tracking-widest text-white uppercase italic"
          style={SHADOW_LABEL}>{stat.label}</span
        >
        <span
          class="{valueSize} font-black text-white italic tabular-nums"
          style={SHADOW_VALUE}
          >{stat.value}{#if stat.suffix}<span
              class="{labelSize} align-super font-bold">{stat.suffix}</span
            >{/if}</span
        >
      </div>
    {/each}
  </div>
{/if}
