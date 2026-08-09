<script>
  import { site } from "$lib/config.js";

  const RELEASES = [
    {
      title: "April 2026",
      changes: [
        "Bicycle mode — wider zoom, 5 km markers, longer videos",
        "Smarter camera on track loops (detects circles, holds steady)",
        "Added About, Tips, and Changelog pages",
        "Privacy note in footer",
      ],
    },
    {
      title: "Earlier",
      changes: [
        "Initial release — GPX upload, 3D replay, video recording",
        "Follow-me camera with smooth bearing interpolation",
        "Km markers with split times and toast notifications",
        "Satellite imagery toggle",
        "Portrait (9:16) mode for Stories/Reels",
        "Live pace, time, distance, elevation gain overlays",
        "Trail color picker (8 colors)",
        "Adjustable video duration with smart auto-calc",
        "Zoom-out bird's-eye ending",
        "MP4 recording (H.264) with WebM fallback",
      ],
    },
  ];
</script>

<svelte:head>
  <title>Changelog — {site.name}</title>
  <meta
    name="description"
    content="What's new in {site.name}. Recent updates and improvements to the GPX replay tool."
  />
</svelte:head>

<main class="mx-auto w-full max-w-2xl flex-1 px-6 py-12">
  <h1 class="mb-8 text-3xl font-bold">Changelog</h1>

  <div class="space-y-8">
    {#each RELEASES as release (release.title)}
      <article>
        <h2 class="text-lg font-semibold text-white">{release.title}</h2>
        <ul class="mt-2 list-inside list-disc space-y-1 text-gray-300">
          {#each release.changes as change (change)}
            <li>{change}</li>
          {/each}
        </ul>
      </article>
    {/each}
  </div>
</main>
