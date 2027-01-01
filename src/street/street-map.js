// The street map itself: MapLibre, with the free tiles of OpenFreeMap. It only draws. It hears no mouse and no key.
import { Map as StreetMap, setWorkerUrl } from "maplibre-gl";
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?url";
import "maplibre-gl/dist/maplibre-gl.css";
import { VIEW_DEGREES } from "../globe/seat.js";
import { NO_PICTURE, STREET_LOOK } from "./street-look.js";

const MOST_PIXELS = 2;
// The first tiles must be here in this time, also on a slow line. The globe stays as it is until then.
const WAIT_MS = 60000;
// So long after a tile that failed the missing ones are asked again.
const RETRY_MS = 6000;

setWorkerUrl(workerUrl);

function createHandle(map, onNews) {
  let retry = null;
  let keptFree = "";
  // By name, the tiles that did not come: { x, y, z }.
  const missing = new Map();

  const hasAnything = () => map.queryRenderedFeatures().length > 0;

  map.on("error", ({ error, tile }) => {
    console.error(error);
    if (tile === undefined) {
      return;
    }
    const { x, y, z } = tile.tileID.canonical;
    missing.set(`${z}/${x}/${y}`, { x, y, z });
    retry ??= setTimeout(() => {
      retry = null;
      map.refreshTiles("streets", [...missing.values()]);
      missing.clear();
      onNews();
    }, RETRY_MS);
    onNews();
  });
  map.on("sourcedata", onNews);

  return {
    // camera: { center, zoom, padding }.
    move(camera) {
      map.jumpTo(camera);
      // Now, not in its own next frame: else the streets would run behind the dots.
      map.redraw();
    },
    // places: a longitude and a latitude each. No name of the map lies there.
    keepFree(places) {
      const next = places.join();
      if (next === keptFree) {
        return;
      }
      keptFree = next;
      map.getSource("dots").setData({
        type: "Feature",
        properties: {},
        geometry: { type: "MultiPoint", coordinates: places },
      });
    },
    // "here": all of the window has its streets. "loading": some are on their way. "broken": a part did not come. "empty": nothing came.
    getState() {
      if (!map.areTilesLoaded()) {
        return "loading";
      }
      if (missing.size > 0) {
        return hasAnything() ? "broken" : "empty";
      }
      return "here";
    },
  };
}

// camera: { center, zoom, padding }. onNews(): a tile came, or did not come. Gives the map when its first tiles stand.
export function createStreetMap(container, camera, onNews) {
  return new Promise((resolve, reject) => {
    const map = new StreetMap({
      container,
      style: STREET_LOOK,
      ...camera,
      interactive: false,
      // Our own line of credits names the sources.
      attributionControl: false,
      pixelRatio: Math.min(devicePixelRatio, MOST_PIXELS),
      maxZoom: 20,
      fadeDuration: 200,
    });
    map.setVerticalFieldOfView(VIEW_DEGREES);
    const giveUp = (error) => {
      clearTimeout(timer);
      map.remove();
      reject(error);
    };
    const timer = setTimeout(() => giveUp(new Error("The street map did not come.")), WAIT_MS);
    // Without this an empty map would say that it is ready, also with no network.
    const failFirst = ({ error }) => giveUp(error);
    map.once("error", failFirst);
    map.once("load", () => {
      clearTimeout(timer);
      map.off("error", failFirst);
      map.addImage("none", NO_PICTURE);
      resolve(createHandle(map, onNews));
    });
  });
}
