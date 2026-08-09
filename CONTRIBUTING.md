# Contributing

Issues and merge requests are welcome.

## Getting set up

```bash
npm install
npm run dev
```

`static/sample-run.gpx` is a synthetic activity you can drop into the app to
test with. It has heart rate and cadence data, so it exercises the optional
stats too. If you're testing a specific case — an untimed export, a track
workout, a long ride — a real GPX is better, but **don't commit one**: GPX
files are location histories, and a route that starts at your front door is
personal data.

## Before opening a merge request

```bash
npm run format
npm run check
npm run build
```

Prettier settles all formatting questions, so there's nothing to argue about
there. `npm run check` must be clean.

## Things worth knowing

- **Svelte 5 runes** are enforced project-wide (`svelte.config.js`), so it's
  `$state` / `$derived` / `$props`, not the Svelte 4 store syntax.
- **`src/lib/track.js` is the model.** If you find yourself indexing into
  parallel arrays of distances or timestamps in a component, the logic probably
  belongs on the track instead.
- **The replay is frame-based, not time-based.** `startReplay` runs for exactly
  `duration × 60` frames. This is what keeps the preview and the recording
  identical, so please don't make it depend on wall-clock time.
- **Overlays exist twice** — once as HTML over the map, once painted onto the
  recording canvas. They read the same list from
  `src/lib/replay/overlay-stats.js`. If you add a stat, add it there and both
  renderings pick it up.
- **No telemetry, and no uploads.** There is no analytics script and no
  server. The only outbound requests are for map tiles and fonts. The privacy
  promise on the About page is the whole point of the project — anything that
  phones home is out of scope.

## Testing the video path

Recording depends on `MediaRecorder`, which behaves differently per browser
(MP4 on Chrome, WebM elsewhere). If you touch `src/lib/replay/recorder.js`,
please check at least one Chromium browser and one of Firefox or Safari.

Note that `requestAnimationFrame` is throttled in background tabs, so a replay
will crawl if the window isn't focused. That's expected, not a bug.
