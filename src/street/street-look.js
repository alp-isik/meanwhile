// How the street map looks: our night, calm and with few words. The names of towns come from the globe, so here only parts of a town and
// streets have one. The tiles have the layers of OpenMapTiles (https://openmaptiles.org/schema/).
const LAND = "#0d1527";
const WATER = "#030713";
const GREEN = "#0e1f29";
const TOWN = "#111b30";
const HOUSE = "#18243b";
const [LANE, STREET, ROAD, MOTORWAY] = ["#202d48", "#2a3a5a", "#374b70", "#4a608a"];
const BORDER = "#5d6f8f";
const WORDS = "#8b9ab1";

// Pairs of a level and a number, and the map goes evenly between them.
const byLevel = (...pairs) => ["interpolate", ["exponential", 1.4], ["zoom"], ...pairs.flat()];
const isClass = (...names) => ["match", ["get", "class"], names, true, false];
const NAME = ["coalesce", ["get", "name:latin"], ["get", "name"]];

const layer = (id, type, from, more) => ({
  id,
  type,
  source: "streets",
  "source-layer": from,
  ...more,
});

const road = (id, names, minzoom, color, width) =>
  layer(id, "line", "transportation", {
    minzoom,
    filter: isClass(...names),
    layout: { "line-cap": "round", "line-join": "round" },
    paint: {
      "line-color": color,
      "line-width": byLevel(...width),
      "line-opacity": byLevel([minzoom, 0], [minzoom + 1, 1]),
    },
  });

const words = (size) => ({
  layout: {
    "text-field": NAME,
    "text-font": ["Noto Sans Regular"],
    "text-size": size,
    "text-max-width": 8,
    "text-padding": 12,
  },
  paint: { "text-color": WORDS, "text-halo-color": LAND, "text-halo-width": 1.4 },
});

const streetName = words(11);

// One clear pixel: what lies there has a dot of ours, so no name may.
export const NO_PICTURE = { width: 1, height: 1, data: new Uint8Array(4) };

export const STREET_LOOK = {
  version: 8,
  // A ball as our Earth, so both lie on each other. Close to the ground the map makes it flat by itself.
  projection: { type: "globe" },
  glyphs: "https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf",
  sources: {
    streets: { type: "vector", url: "https://tiles.openfreemap.org/planet" },
    // The dots of our cameras (keepFree() of street-map.js).
    dots: { type: "geojson", data: { type: "FeatureCollection", features: [] } },
  },
  layers: [
    { id: "land", type: "background", paint: { "background-color": LAND } },
    layer("town", "fill", "landuse", {
      filter: isClass("residential", "commercial", "industrial", "retail"),
      paint: { "fill-color": TOWN },
    }),
    layer("wood", "fill", "landcover", {
      filter: isClass("wood", "grass"),
      paint: { "fill-color": GREEN, "fill-opacity": 0.7 },
    }),
    layer("park", "fill", "park", { paint: { "fill-color": GREEN, "fill-opacity": 0.7 } }),
    layer("water", "fill", "water", { paint: { "fill-color": WATER } }),
    layer("river", "line", "waterway", {
      minzoom: 9,
      paint: { "line-color": WATER, "line-width": byLevel([9, 0.6], [16, 5]) },
    }),
    layer("house", "fill", "building", {
      minzoom: 13,
      paint: { "fill-color": HOUSE, "fill-opacity": byLevel([13, 0], [15, 1]) },
    }),
    road("rail", ["rail", "transit"], 11, LANE, [
      [11, 0.5],
      [17, 2],
    ]),
    road("lane", ["track", "service"], 14, LANE, [
      [14, 0.5],
      [18, 5],
    ]),
    road("street", ["minor"], 11.5, STREET, [
      [12, 0.6],
      [15, 3],
      [18, 14],
    ]),
    road("middle", ["secondary", "tertiary"], 8.5, STREET, [
      [9, 0.6],
      [14, 3],
      [18, 18],
    ]),
    road("large", ["trunk", "primary"], 6.5, ROAD, [
      [7, 0.7],
      [14, 4],
      [18, 22],
    ]),
    road("motorway", ["motorway"], 5, MOTORWAY, [
      [6, 0.8],
      [10, 1.6],
      [14, 5],
      [18, 26],
    ]),
    layer("border", "line", "boundary", {
      filter: ["all", ["==", ["get", "admin_level"], 2], ["!=", ["get", "maritime"], 1]],
      paint: { "line-color": BORDER, "line-width": 1, "line-opacity": 0.7 },
    }),
    layer("street-name", "symbol", "transportation_name", {
      minzoom: 14.5,
      layout: { ...streetName.layout, "symbol-placement": "line", "symbol-spacing": 400 },
      paint: streetName.paint,
    }),
    layer("part-of-town", "symbol", "place", {
      minzoom: 11.5,
      maxzoom: 16,
      filter: isClass("suburb", "quarter", "neighbourhood"),
      ...words(12),
    }),
    // The last layer has its room before all others.
    {
      id: "dots",
      type: "symbol",
      source: "dots",
      layout: { "icon-image": "none", "icon-allow-overlap": true, "icon-padding": 7 },
    },
  ],
};
