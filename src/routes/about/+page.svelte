<script>
  import { site } from "$lib/config.js";

  const linkClass = "text-cyan-400 hover:underline";
</script>

<svelte:head>
  <title>About — {site.name}</title>
  <meta
    name="description"
    content="{site.name} turns your GPX files into cinematic 3D replay videos. Free, private, runs entirely in your browser."
  />
</svelte:head>

<main class="mx-auto w-full max-w-2xl flex-1 px-6 py-12">
  <h1 class="mb-8 text-3xl font-bold">About {site.name}</h1>

  <div class="space-y-6 leading-relaxed text-gray-300">
    <p>
      {site.name} takes a GPX file from your running watch or cycling computer and
      turns it into a short 3D replay video you can share on Instagram, Strava, or
      wherever.
    </p>

    <h2 class="pt-2 text-xl font-semibold text-white">How it works</h2>
    <ol class="list-inside list-decimal space-y-2">
      <li>Drop in a GPX file (exported from Garmin, Strava, Coros, etc.)</li>
      <li>
        The app plots your route on a 3D map and animates an orb along the path
      </li>
      <li>Tweak the look — trail color, overlays, satellite view, duration</li>
      <li>Hit record and get an MP4/WebM video ready to download</li>
      <li>
        Or switch to <strong>Image</strong> mode to generate a shareable stats card
        — square (1:1) or portrait (9:16) — as a 1080px PNG
      </li>
    </ol>

    <h2 class="pt-2 text-xl font-semibold text-white">Image Creator</h2>
    <p>
      Don't need a video? The Image tab turns your GPX into a stylised stats
      card you can post directly to Instagram, Twitter, or anywhere else. Pick a
      background gradient, font, accent colour, and choose which stats to show —
      distance, pace, time, elevation gain, heart rate, cadence, and more. A map
      backdrop with your route drawn on it is optional. Downloads as a
      high-resolution PNG in one click.
    </p>

    <h2 class="pt-2 text-xl font-semibold text-white">Privacy</h2>
    <p>
      Your GPX file never leaves your device. There's no server upload, no
      account, no cookies storing your data. The entire thing — parsing,
      rendering, video encoding — runs in your browser. We literally can't see
      your routes even if we wanted to.
    </p>
    <p>
      There's no analytics either — no tracking script, no page view counts, no
      cookies. The only outbound requests are for map tiles and web fonts, and
      neither carries anything about you or your activity.
    </p>

    <h2 class="pt-2 text-xl font-semibold text-white">Maps</h2>
    <p>
      Map tiles come from <a
        href="https://openfreemap.org"
        target="_blank"
        rel="noopener"
        class={linkClass}>OpenFreeMap</a
      >
      and
      <a
        href="https://www.openstreetmap.org/copyright"
        target="_blank"
        rel="noopener"
        class={linkClass}>OpenStreetMap</a
      >
      contributors. Satellite imagery is from Esri. The 3D rendering uses
      <a
        href="https://maplibre.org"
        target="_blank"
        rel="noopener"
        class={linkClass}>MapLibre GL</a
      >.
    </p>

    <h2 class="pt-2 text-xl font-semibold text-white">Open source</h2>
    <p>
      Built by a runner who wanted a quick way to make route videos without
      uploading data to yet another service. {site.name} is MIT-licensed and the source
      is on
      <a href={site.repoUrl} target="_blank" rel="noopener" class={linkClass}
        >GitLab</a
      > — issues and merge requests welcome.
    </p>
  </div>
</main>
