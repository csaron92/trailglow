/**
 * The MapLibre scene used for the replay.
 *
 * Wraps a map instance so the rest of the app never handles layer or source
 * IDs: callers set a trail, an orb position and some km markers, and this
 * module knows which of the eight layers that touches.
 */

const BASE_STYLE = "https://tiles.openfreemap.org/styles/liberty";

const SATELLITE_TILES =
  "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}";
const SATELLITE_ATTRIBUTION = "Esri, Maxar, Earthstar Geographics";

const SOURCE = {
  orb: "orb-source",
  trail: "trail-source",
  km: "km-markers-source",
  kmSplit: "km-splits-source",
  satellite: "satellite-source",
};

const LAYER = {
  satellite: "satellite-layer",
  trailGlow: "trail-glow",
  trailLine: "trail-line",
  orbGlow: "orb-glow",
  orbCore: "orb-core",
  kmCircle: "km-marker-circle",
  kmLabel: "km-marker-label",
  kmSplit: "km-split-label",
};

/** Paint properties that follow the user's chosen trail colour. */
const TINTED = [
  [LAYER.trailGlow, "line-color"],
  [LAYER.trailLine, "line-color"],
  [LAYER.orbGlow, "circle-color"],
  [LAYER.orbCore, "circle-stroke-color"],
  [LAYER.kmCircle, "circle-stroke-color"],
  [LAYER.kmLabel, "text-color"],
];

const FIT_PADDING = 80;
const PITCH = 60;

const emptyLine = {
  type: "Feature",
  geometry: { type: "LineString", coordinates: [] },
};
const emptyCollection = { type: "FeatureCollection", features: [] };

const point = (lng, lat) => ({
  type: "Feature",
  geometry: { type: "Point", coordinates: [lng, lat] },
});

/**
 * Create the map and add every layer the replay needs.
 *
 * @param {HTMLElement} container
 * @param {ReturnType<import('../track.js').createTrack>} track
 * @param {{trailColor: string, satellite: boolean}} options
 */
export async function createReplayMap(container, track, options) {
  const maplibregl = (await import("maplibre-gl")).default;

  const map = new maplibregl.Map({
    container,
    style: BASE_STYLE,
    center: track.center,
    zoom: 13,
    pitch: PITCH,
    bearing: 0,
    antialias: true,
    preserveDrawingBuffer: true, // needed to read frames back for video capture
    attributionControl: false,
  });

  await new Promise((resolve) => map.on("load", resolve));

  const satellite = addSatelliteLayer(map, options.satellite);
  addTrackLayers(map, track, options.trailColor);

  const scene = {
    /** The underlying MapLibre map, for the few things this wrapper does not cover. */
    raw: map,
    satelliteSupported: satellite.supported,

    get canvas() {
      return map.getCanvas();
    },

    /**
     * Frame the whole route. Returns the zoom level that required, which the
     * camera uses as the start and end of its zoom ramp.
     * @param {{pitch?: number, bearing?: number}} [view]
     */
    fitTrack(view = {}) {
      map.fitBounds(track.boundingBox, {
        padding: FIT_PADDING,
        pitch: view.pitch ?? PITCH,
        ...(view.bearing !== undefined && { bearing: view.bearing }),
        duration: 0,
      });
      return map.getZoom();
    },

    /** @param {{center: [number, number], zoom: number, pitch?: number, bearing: number}} pose */
    applyPose(pose) {
      map.jumpTo(pose);
    },

    /** @param {Array<[number, number]>} coordinates */
    setTrail(coordinates) {
      map.getSource(SOURCE.trail)?.setData({
        type: "Feature",
        geometry: { type: "LineString", coordinates },
      });
    },

    /** @param {{lat: number, lng: number}} position */
    setOrb(position) {
      map.getSource(SOURCE.orb)?.setData(point(position.lng, position.lat));
    },

    /**
     * Pin the km milestones reached so far. Untimed splits get a numbered
     * marker but no time label beside it.
     *
     * @param {ReturnType<ReturnType<import('../track.js').createTrack>['splits']>} splits
     * @param {(secPerKm: number) => string} formatSplit
     */
    setSplits(splits, formatSplit) {
      map.getSource(SOURCE.km)?.setData({
        type: "FeatureCollection",
        features: splits.map((s) => ({
          ...point(s.position.lng, s.position.lat),
          properties: { label: `${s.km}` },
        })),
      });
      map.getSource(SOURCE.kmSplit)?.setData({
        type: "FeatureCollection",
        features: splits
          .filter((s) => s.secPerKm !== null)
          .map((s) => ({
            ...point(s.position.lng, s.position.lat),
            properties: { split: formatSplit(s.secPerKm) },
          })),
      });
    },

    /** Reset the trail, orb and markers to the start of the route. */
    reset() {
      map.getSource(SOURCE.trail)?.setData(emptyLine);
      map.getSource(SOURCE.km)?.setData(emptyCollection);
      map.getSource(SOURCE.kmSplit)?.setData(emptyCollection);
      scene.setOrb(track.points[0]);
    },

    /** @param {string} color */
    setTrailColor(color) {
      for (const [layer, property] of TINTED) {
        if (map.getLayer(layer)) map.setPaintProperty(layer, property, color);
      }
    },

    /**
     * Satellite imagery replaces the base map's fills and lines but keeps its
     * labels, so place names stay readable over the photography.
     * @param {boolean} on
     */
    setSatellite(on) {
      if (!satellite.supported) return;
      const visibility = on ? "visible" : "none";
      if (map.getLayer(LAYER.satellite)) {
        map.setLayoutProperty(LAYER.satellite, "visibility", visibility);
      }
      for (const id of satellite.baseLayers) {
        if (map.getLayer(id)) {
          map.setLayoutProperty(id, "visibility", on ? "none" : "visible");
        }
      }
    },

    resize() {
      map.resize();
    },

    destroy() {
      map.remove();
    },
  };

  scene.fitTrack();
  return scene;
}

/**
 * Add the satellite raster beneath the base style's labels.
 * Returns whether it worked — a style without symbol layers, or a blocked
 * tile host, leaves the toggle hidden rather than showing a broken switch.
 */
function addSatelliteLayer(map, visible) {
  try {
    map.addSource(SOURCE.satellite, {
      type: "raster",
      tiles: [SATELLITE_TILES],
      tileSize: 256,
      maxzoom: 19,
      attribution: SATELLITE_ATTRIBUTION,
    });

    // Everything that is not a label gets hidden while satellite is on.
    const layers = map.getStyle().layers || [];
    const baseLayers = layers
      .filter((l) => l.type !== "symbol")
      .map((l) => l.id);
    const firstSymbolId = layers.find((l) => l.type === "symbol")?.id;

    map.addLayer(
      {
        id: LAYER.satellite,
        type: "raster",
        source: SOURCE.satellite,
        paint: { "raster-opacity": 1 },
      },
      firstSymbolId,
    );
    map.setLayoutProperty(
      LAYER.satellite,
      "visibility",
      visible ? "visible" : "none",
    );
    return { supported: true, baseLayers };
  } catch {
    return { supported: false, baseLayers: [] };
  }
}

/** The trail, the orb chasing along it, and the km milestones. */
function addTrackLayers(map, track, trailColor) {
  map.addSource(SOURCE.trail, { type: "geojson", data: emptyLine });

  map.addLayer({
    id: LAYER.trailGlow,
    type: "line",
    source: SOURCE.trail,
    paint: {
      "line-color": trailColor,
      "line-width": 8,
      "line-opacity": 0.3,
      "line-blur": 6,
    },
  });

  map.addLayer({
    id: LAYER.trailLine,
    type: "line",
    source: SOURCE.trail,
    paint: { "line-color": trailColor, "line-width": 3, "line-opacity": 0.9 },
  });

  const start = track.points[0];
  map.addSource(SOURCE.orb, {
    type: "geojson",
    data: point(start.lng, start.lat),
  });

  map.addLayer({
    id: LAYER.orbGlow,
    type: "circle",
    source: SOURCE.orb,
    paint: {
      "circle-radius": 14,
      "circle-color": trailColor,
      "circle-opacity": 0.25,
      "circle-blur": 1,
    },
  });

  map.addLayer({
    id: LAYER.orbCore,
    type: "circle",
    source: SOURCE.orb,
    paint: {
      "circle-radius": 6,
      "circle-color": "#ffffff",
      "circle-opacity": 1,
      "circle-stroke-width": 2,
      "circle-stroke-color": trailColor,
    },
  });

  map.addSource(SOURCE.km, { type: "geojson", data: emptyCollection });

  map.addLayer({
    id: LAYER.kmCircle,
    type: "circle",
    source: SOURCE.km,
    paint: {
      "circle-radius": 10,
      "circle-color": "#111827",
      "circle-opacity": 0.85,
      "circle-stroke-width": 2,
      "circle-stroke-color": trailColor,
    },
  });

  map.addLayer({
    id: LAYER.kmLabel,
    type: "symbol",
    source: SOURCE.km,
    layout: {
      "text-field": ["get", "label"],
      "text-size": 11,
      "text-font": ["Open Sans Bold"],
      "text-allow-overlap": true,
      "text-ignore-placement": true,
    },
    paint: {
      "text-color": trailColor,
      "text-halo-color": "#000000",
      "text-halo-width": 1,
    },
  });

  // Split times share the marker positions but render offset to the right.
  map.addSource(SOURCE.kmSplit, { type: "geojson", data: emptyCollection });

  map.addLayer({
    id: LAYER.kmSplit,
    type: "symbol",
    source: SOURCE.kmSplit,
    layout: {
      "text-field": ["get", "split"],
      "text-size": 10,
      "text-font": ["Open Sans Bold"],
      "text-allow-overlap": true,
      "text-ignore-placement": true,
      "text-anchor": "left",
      "text-offset": [1.3, 0],
    },
    paint: {
      "text-color": "#ffffff",
      "text-halo-color": "#000000",
      "text-halo-width": 1.5,
    },
  });
}
