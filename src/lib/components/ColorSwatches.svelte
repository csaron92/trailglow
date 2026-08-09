<script>
  import { TRAIL_COLORS } from "$lib/theme.js";

  /** @type {{ value: string, onselect: (color: string) => void, label?: string }} */
  let { value, onselect, label = "" } = $props();
</script>

<div class="mt-1 flex flex-col gap-1">
  {#if label}
    <span class="text-sm text-gray-300">{label}</span>
  {/if}
  <div class="flex flex-wrap items-center gap-1.5">
    {#each TRAIL_COLORS as color (color.value)}
      <button
        onclick={() => onselect(color.value)}
        title={color.name}
        aria-label={color.name}
        aria-pressed={value === color.value}
        class="h-6 w-6 cursor-pointer rounded-full border-2 transition-transform hover:scale-110 {value ===
        color.value
          ? 'scale-110 border-white'
          : 'border-gray-600'}"
        style="background-color: {color.value};"
      ></button>
    {/each}
  </div>
</div>
