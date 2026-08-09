# TrailGlow

Turn a GPX file into a cinematic 3D replay video or a shareable stats card —
entirely in your browser.

Drop in an export from Garmin, Strava, Coros or anything else that speaks GPX.
TrailGlow plots the route on a 3D map, animates an orb along it with a chase
camera, burns your live stats over the top, and records the result as an MP4
you can post to Instagram, Strava or wherever. Or skip the video and generate a
stats card instead.

**No upload, no account, no server.** Parsing, rendering and video encoding all
happen on your device — the GPX file never leaves the browser.

## Features

**Video replay**

- 3D map with a follow-me chase camera that eases into turns
- Loop detection — on a running track the camera holds its angle instead of
  spinning once per lap
- Live overlays: elapsed time, distance, elevation gain, current pace
- Km markers pinned to the route with split times, plus a toast as you pass each
- Portrait 9:16 for Stories and Reels, or landscape
- Satellite imagery toggle, eight trail colours, adjustable duration
- Bicycle mode: wider camera, 5 km markers, longer videos
- Records to MP4/H.264 where supported, WebM elsewhere

**Image card**

- Square (1:1) or portrait (9:16), exported at 1080px
- Route drawn as a glowing path, with an optional faint OpenStreetMap backdrop
- Per-kilometre split column that adapts its layout to the activity's length
- Stats read from the GPX: time, pace, distance, elevation gain, heart rate,
  max HR, cadence, average speed — anything the file doesn't carry is hidden
- Eight background gradients and six display fonts

## Running it locally

Requires Node 20 or newer.

```bash
npm install
npm run dev
```

Then open http://localhost:5173 and drop in a GPX file.
`static/sample-run.gpx` is a synthetic 4.5 km activity (complete with heart
rate and cadence) if you don't have one to hand — it's generated, not a real
recording.

### Scripts

| Command           | What it does                       |
| ----------------- | ---------------------------------- |
| `npm run dev`     | Dev server with hot reload         |
| `npm run build`   | Production build                   |
| `npm run preview` | Serve the production build locally |
| `npm run check`   | Type-check with `svelte-check`     |
| `npm run format`  | Format everything with Prettier    |
| `npm run lint`    | Check formatting without writing   |

## How it works

The interesting part is that everything runs client-side. The replay is a fixed
sequence of frames — `duration × 60` of them — rather than a wall-clock
animation, so the preview and the recording are frame-for-frame identical. Each
frame moves the orb, extends the trail, updates the camera and, while
recording, composites the map canvas plus the stat overlays onto a second
canvas that `MediaRecorder` streams.

```
src/lib/
  track.js          Activity model: cumulative distance/time/elevation, and
                    interpolation of position, pace and splits by fraction of
                    the route. Everything derived from a GPX lives here.
  gpx.js            GPX parsing, and nothing else.
  format.js         Time, distance, pace and split formatting.
  theme.js          Colour palettes and font choices.
  config.js         Branding — see "Making it yours" below.

  replay/
    map.js          The MapLibre scene: sources, layers, trail, orb, markers.
    camera.js       The chase camera, including loop detection.
    replay.js       The animation loop and duration heuristics.
    recorder.js     Frame compositing and MediaRecorder.
    overlays.js     Stat overlays painted into the recording.
    overlay-stats.js Shared stat list, so the live overlay and the recorded
                    one can never disagree.

  card/
    render.js       Composes the image card.
    geometry.js     Fitting a route into a rectangle.
    track-path.js   The glowing route line.
    backdrop.js     OpenStreetMap tile backdrop.
    splits-list.js  The adaptive per-km split column.
    stats-grid.js   The stat grid.

  components/       Svelte UI. ReplayStudio and CardStudio are the two tabs.
```

## Making it yours

Fork-friendly by design — the parts that are specific to this deployment are
isolated:

- **Branding** lives in [`src/lib/config.js`](src/lib/config.js): app name,
  domain shown in the watermark, feedback link (leave it empty to drop the
  Feedback links entirely), repo URL.
- **Deployment** uses `@sveltejs/adapter-vercel`. Swap it in
  `svelte.config.js` for any other SvelteKit adapter — the app is entirely
  client-side, so a static adapter works fine.

## Browser support

Video recording needs `MediaRecorder` with canvas capture. Chrome and Edge
produce MP4/H.264; Firefox and Safari fall back to WebM. Everything else —
parsing, the map, the image card — works anywhere WebGL does.

## Attribution

- Map tiles from [OpenFreeMap](https://openfreemap.org), built on
  [OpenStreetMap](https://www.openstreetmap.org/copyright) data (ODbL)
- Satellite imagery © Esri, Maxar, Earthstar Geographics
- 3D rendering by [MapLibre GL JS](https://maplibre.org)
- Card backdrop tiles from the
  [OpenStreetMap tile server](https://operations.osmfoundation.org/policies/tiles/)

If you deploy a fork at any real volume, please point the backdrop tiles in
`src/lib/card/backdrop.js` at your own tile source rather than OSM's donated
infrastructure.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

MIT — see [LICENSE](LICENSE).
