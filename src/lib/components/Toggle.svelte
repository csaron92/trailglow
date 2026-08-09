<script>
  /**
   * A labelled on/off switch.
   *
   * @type {{
   *   checked: boolean,
   *   onchange: () => void,
   *   label: string,
   *   description?: string,
   *   accent?: "cyan" | "purple",
   * }}
   */
  let {
    checked,
    onchange,
    label,
    description = "",
    accent = "cyan",
  } = $props();

  // Spelled out so Tailwind sees both class names at build time.
  const onColor = $derived(
    accent === "purple" ? "bg-purple-500" : "bg-cyan-500",
  );
</script>

<label class="group flex cursor-pointer items-center gap-2 select-none">
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={label}
    onclick={onchange}
    class="relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 {checked
      ? onColor
      : 'bg-gray-700'}"
  >
    <span
      class="pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 {checked
        ? 'translate-x-4'
        : 'translate-x-0'}"
    ></span>
  </button>
  <div class="flex flex-col">
    <span
      class="text-sm leading-tight text-gray-300 transition group-hover:text-white"
      >{label}</span
    >
    {#if description}
      <span class="text-[11px] leading-tight text-gray-600">{description}</span>
    {/if}
  </div>
</label>
