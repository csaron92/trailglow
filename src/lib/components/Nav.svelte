<script>
  import { pages, site } from "$lib/config.js";

  /**
   * @type {{ class?: string, compact?: boolean }}
   * `compact` hides the links below the `sm` breakpoint, for the header.
   */
  let {
    class: linkClass = "text-sm text-gray-400 hover:text-white",
    compact = false,
  } = $props();

  const classes = $derived(
    `transition ${linkClass}${compact ? " hidden sm:inline" : ""}`,
  );
</script>

<nav class="flex items-center gap-4">
  {#each pages as page (page.href)}
    <a href={page.href} class={classes}>{page.label}</a>
  {/each}
  {#if site.feedbackUrl}
    <a href={site.feedbackUrl} target="_blank" rel="noopener" class={classes}>
      Feedback
    </a>
  {/if}
</nav>
