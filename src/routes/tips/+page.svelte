<script>
  import { site } from "$lib/config.js";
</script>

<svelte:head>
  <title>Tips — {site.name}</title>
  <meta
    name="description"
    content="Get better results from {site.name}. Tips on GPX sources, settings, and making your replay videos look great."
  />
</svelte:head>

<main class="mx-auto w-full max-w-2xl flex-1 px-6 py-12">
  <h1 class="mb-8 text-3xl font-bold">Tips for Better Replays</h1>

  <div class="space-y-6 leading-relaxed text-gray-300">
    <h2 class="text-xl font-semibold text-white">Getting your GPX file</h2>
    <ul class="list-inside list-disc space-y-2">
      <li>
        <strong>Garmin Connect:</strong> Open an activity → gear icon → Export to
        GPX
      </li>
      <li>
        <strong>Strava:</strong> Open an activity on the web → "…" menu → Export GPX
      </li>
      <li>
        <strong>Coros / Suunto / Polar:</strong> Most have a GPX export option in
        their web dashboard
      </li>
      <li>
        Higher GPS recording frequency (1s vs smart) gives smoother routes
      </li>
    </ul>

    <h2 class="pt-2 text-xl font-semibold text-white">City runs</h2>
    <p>
      These look the best. Streets and buildings give the map depth at the 3D
      pitch, and the camera follow mode works great on roads that go somewhere.
      Satellite mode adds a nice touch in areas with parks or water.
    </p>

    <h2 class="pt-2 text-xl font-semibold text-white">Track workouts</h2>
    <p>
      Running laps on a 300–400m track? The camera detects loops automatically
      and holds its angle instead of trying to chase every turn. It won't look
      as cinematic as a city run, but it stays stable. Satellite view helps here
      since you can see the track oval.
    </p>

    <h2 class="pt-2 text-xl font-semibold text-white">Cycling</h2>
    <p>
      Toggle <strong>Bicycle</strong> mode for a wider camera zoom, 5 km markers instead
      of 1 km, and longer video durations that match typical ride distances.
    </p>

    <h2 class="pt-2 text-xl font-semibold text-white">Settings that matter</h2>
    <ul class="list-inside list-disc space-y-2">
      <li>
        <strong>Follow Me</strong> makes or breaks the video. Off = static bird's-eye
        view. On = camera tracks you in 3D. Try both.
      </li>
      <li>
        <strong>Duration</strong> is auto-calculated from your distance but you can
        override it. Shorter = more dramatic, longer = easier to read the stats.
      </li>
      <li>
        <strong>Satellite</strong> is great for trails, parks, and coastal routes.
        In dense cities the regular map is usually cleaner.
      </li>
      <li>
        <strong>Trail color</strong> — pick something that contrasts your route. Cyan
        on dark map, Magenta on satellite, etc.
      </li>
    </ul>

    <h2 class="pt-2 text-xl font-semibold text-white">Sharing</h2>
    <p>
      The video is recorded in 9:16 portrait by default — made for Instagram
      Stories and Reels. If you want landscape for YouTube or Twitter, turn off
      Portrait mode. The file is an MP4 on most browsers (Safari falls back to
      WebM).
    </p>

    <h2 class="pt-2 text-xl font-semibold text-white">Image Creator</h2>
    <p>
      Switch to the <strong>Image</strong> tab after loading a GPX to generate a stats
      card instead of a video. A few tips:
    </p>
    <ul class="list-inside list-disc space-y-2">
      <li>
        <strong>Square (1:1)</strong> is great for Instagram feed posts and
        Twitter; <strong>Portrait (9:16)</strong> fills an Instagram Story.
      </li>
      <li>
        Add a custom <strong>Run Name</strong> (e.g. "Paris Marathon") — it becomes
        the headline of the card.
      </li>
      <li>
        Toggle <strong>Map Backdrop</strong> on to overlay your route on the card.
        It looks best with a dark background preset.
      </li>
      <li>
        Heart rate, cadence, and speed stats only appear when your GPX contains
        that data (Garmin and Coros exports usually do; Strava re-exports may
        strip it).
      </li>
      <li>
        Pick an accent colour that contrasts the background — Cyan on dark
        gradients, Orange or Pink on the Lava preset.
      </li>
    </ul>
  </div>
</main>
