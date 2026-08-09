<script>
  import "./layout.css";
  import favicon from "$lib/assets/favicon.svg";
  import { site } from "$lib/config.js";
  import Icon from "$lib/components/Icon.svelte";
  import Nav from "$lib/components/Nav.svelte";

  let { children } = $props();
</script>

<svelte:head><link rel="icon" href={favicon} /></svelte:head>

<div class="flex min-h-screen flex-col bg-gray-950 text-white">
  <header
    class="flex items-center justify-between border-b border-gray-800 px-6 py-4"
  >
    <a href="/" class="flex items-center gap-3 transition hover:opacity-80">
      <div
        class="flex h-8 w-8 items-center justify-center rounded-full bg-cyan-500 shadow-lg shadow-cyan-500/30"
      >
        <Icon name="bolt" class="h-4 w-4 text-white" />
      </div>
      <span class="text-xl font-bold tracking-tight">{site.name}</span>
    </a>
    <Nav compact />
  </header>

  {@render children()}

  <footer
    class="space-y-2 border-t border-gray-800 py-4 text-center text-xs text-gray-600"
  >
    <div class="flex justify-center">
      <Nav class="hover:text-gray-400" />
    </div>
    <p>
      Your data never leaves your browser. No uploads, no tracking, no cookies —
      all processing happens locally on your device.
    </p>
    <p>
      Map data ©
      <a
        href="https://www.openstreetmap.org/copyright"
        target="_blank"
        rel="noopener"
        class="transition hover:text-gray-400">OpenStreetMap</a
      >
      contributors · Satellite imagery © Esri
    </p>
  </footer>
</div>
