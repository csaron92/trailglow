<script>
  /** Inline icon set. Add a path here rather than pasting SVG into markup. */
  const PATHS = {
    bolt: "M13 10V3L4 14h7v7l9-11h-7z",
    upload:
      "M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12",
    download: "M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4",
  };

  /** Icons drawn with fills rather than strokes. */
  const FILLED = {
    file: "M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4z",
    play: "M6.3 2.841A1.5 1.5 0 004 4.11v11.78a1.5 1.5 0 002.3 1.269l9.344-5.89a1.5 1.5 0 000-2.538L6.3 2.84z",
  };

  let { name, class: className = "w-4 h-4", strokeWidth = 2 } = $props();
</script>

{#if name === "record"}
  <svg class={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <circle cx="12" cy="12" r="10" stroke-width="2" />
    <circle cx="12" cy="12" r="4" fill="currentColor" />
  </svg>
{:else if name === "stop"}
  <svg class={className} fill="currentColor" viewBox="0 0 20 20">
    <rect x="4" y="4" width="12" height="12" rx="1" />
  </svg>
{:else if FILLED[name]}
  <svg class={className} fill="currentColor" viewBox="0 0 20 20">
    <path d={FILLED[name]} />
  </svg>
{:else}
  <svg class={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path
      stroke-linecap="round"
      stroke-linejoin="round"
      stroke-width={strokeWidth}
      d={PATHS[name]}
    />
  </svg>
{/if}
