// Which countries may have their name on the globe now: the large and well-known ones from far, the small ones from near. When a country
// is larger than the window, its name goes away softly. The list is made by tools/build-country-names.js.
import rows from "./countries.json";

// In a web map of zoom 0 the Earth is 256 pixels wide.
const DEGREES_AT_ZOOM_0 = 360 / 256;
// Our globe shows a name so many zooms later than a flat map does, because the blue dots stand there too.
const LATER = 0.2;
// A name that shows stays until it is so much too far for it.
const STAY = 0.15;
// The country as a part of the shorter side of the window, where its name begins to go, and where it is gone.
const FADE_FROM = 0.8;
const FADE_TO = 1.3;
// An island in the ocean keeps its name until the window is so small, in degrees.
const SMALLEST = 0.3;

export const COUNTRIES = rows.map(([name, latitude, longitude, zoom, size]) => ({
  name,
  latitude,
  longitude,
  zoom,
  size: Math.max(SMALLEST, size),
  isCountry: true,
}));

// How much of its name shows, from 0 to 1. windowSide: the shorter side of the window in pixels.
export function getCountryShare({ zoom, size }, degreesPerPixel, windowSide, isShown) {
  const zoomNow = Math.log2(DEGREES_AT_ZOOM_0 / degreesPerPixel) - LATER;
  if (zoomNow < zoom - (isShown ? STAY : 0)) {
    return 0;
  }
  const part = size / degreesPerPixel / windowSide;
  return Math.min(1, Math.max(0, (FADE_TO - part) / (FADE_TO - FADE_FROM)));
}
