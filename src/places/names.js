// The names of countries and places on the globe, as text over it. In each frame they only move: nothing asks the page for a size.
import { Vector3 } from "three";
import { toPoints } from "../globe/sphere.js";
import { NEAREST } from "../globe/view.js";
import { GAP_PIXELS, chooseNames, getBoxes } from "./choose-names.js";
import { COUNTRIES, getCountryShare } from "./country-names.js";

const FAR_CITIES = 12;
const NEAR_CITIES = 55;
// A phone has less room: one city for so many pixels of the window.
const PIXELS_PER_CITY = 45000;
// From far two cities stand so far from each other, as a part of the shorter side of the window. From near they only do not touch.
const FAR_APART = 0.15;
// A name fades in on the way from the edge of the Earth (0) to its middle (1).
const FADE_START = 0.1;
const FADE_END = 0.4;
// No name is cut in half at the upper or the lower edge of the window.
const EDGE_PIXELS = 14;
// The names of the countries fade in later: they stand around their point, so near the edge half of one would lie in space.
const COUNTRY_FADE_START = 0.22;
// From far only so many of the largest cities have a turn, so no small town fills a gap. From near all have one.
const FAR_LARGEST = 150;
// So many of the places in sight are asked, the most important first.
const ASKED_PER_CITY = 12;
// A name that shows counts as so much more important: only a much larger place takes its room, so a slow turn does not flicker.
const SHOWN_WEIGHT = 0.4;
// The letters of a country stand apart, in parts of their size. globe.css has the same number.
const COUNTRY_SPACING = 0.14;

// The white point of a name gives way to the dot of a camera that is so near.
const DOT_PIXELS = 7;

// getTaken: gives the boxes of the window where no name may lie. getCameraWay(place): how far the nearest camera is, in degrees.
export function createNames(layer, globe, places, getTaken, getCameraWay = () => Infinity) {
  const pen = document.createElement("canvas").getContext("2d");
  const letters = getComputedStyle(layer);
  pen.font = letters.font;
  const spacing = COUNTRY_SPACING * parseFloat(letters.fontSize);
  const countryPoints = toPoints(COUNTRIES);
  const widths = new Map();
  // By country or place, the names on the page, and the elements that wait for a new one.
  const shown = new Map();
  const free = [];
  const spot = new Vector3();

  function getWidth(place) {
    if (!widths.has(place)) {
      const space = place.isCountry ? spacing * place.name.length : 0;
      widths.set(place, Math.ceil(pen.measureText(place.name).width + space));
    }
    return widths.get(place);
  }

  // The ones on the side of the Earth that we see, with their point in the window and how much of them shows.
  // last: only the places before this one are asked. getShare(place): how much of the name shows at this height, or 0.
  function findSpots(all, points, { most, last, fadeStart, getShare }) {
    const eye = globe.camera.position;
    const { distance } = globe.view;
    const { width, height } = globe.size;
    const edge = 1 / distance;
    const spots = [];
    for (let index = 0; index < last && spots.length < most; index++) {
      const at = index * 3;
      const facing =
        (points[at] * eye.x + points[at + 1] * eye.y + points[at + 2] * eye.z) / distance;
      const share = ((facing - edge) / (1 - edge) - fadeStart) / (FADE_END - fadeStart);
      if (share <= 0) {
        continue;
      }
      const place = all[index];
      const shareHere = getShare(place);
      if (shareHere === 0) {
        continue;
      }
      spot.set(points[at], points[at + 1], points[at + 2]).project(globe.camera);
      const x = ((spot.x + 1) / 2) * width;
      const y = ((1 - spot.y) / 2) * height;
      const nameWidth = getWidth(place);
      const left = place.isCountry ? x - nameWidth / 2 : x;
      const right = place.isCountry ? x + nameWidth / 2 : x + GAP_PIXELS + nameWidth;
      if (left > 0 && right < width && y > EDGE_PIXELS && y < height - EDGE_PIXELS) {
        const isShown = shown.has(place);
        spots.push({
          place,
          turn: isShown ? index * SHOWN_WEIGHT : index,
          x,
          y,
          width: nameWidth,
          share: Math.min(1, share) * shareHere,
          isCountry: place.isCountry === true,
          isShown,
        });
      }
    }
    return spots.sort((a, b) => a.turn - b.turn);
  }

  function addName(place) {
    // The one that waits the longest: the last one still fades away.
    const element = free.shift() ?? layer.appendChild(document.createElement("span"));
    element.textContent = place.name;
    element.className = place.isCountry ? "is-country" : "";
    shown.set(place, element);
    return element;
  }

  function takeAway(place) {
    const element = shown.get(place);
    element.style.opacity = 0;
    shown.delete(place);
    free.push(element);
  }

  // The countries first, and the cities in the room between them.
  function choose() {
    const { view, size } = globe;
    const degreesPerPixel = globe.getDegreesPerPixel();
    const side = Math.min(size.width, size.height);
    const nearness =
      1 - Math.min(1, Math.max(0, view.distance - NEAREST) / (globe.getHomeDistance() - NEAREST));
    const taken = getTaken();
    const countrySpots = findSpots(COUNTRIES, countryPoints, {
      most: Infinity,
      last: COUNTRIES.length,
      fadeStart: COUNTRY_FADE_START,
      getShare: (country) => getCountryShare(country, degreesPerPixel, side, shown.has(country)),
    });
    const countries = chooseNames(countrySpots, Infinity, taken);

    const most = Math.min(
      Math.round(FAR_CITIES + (NEAR_CITIES - FAR_CITIES) * nearness),
      Math.round((size.width * size.height) / PIXELS_PER_CITY),
    );
    const apart = FAR_APART * side * (1 - nearness);
    const citySpots = findSpots(places.all, places.points, {
      most: most * ASKED_PER_CITY,
      last: Math.min(places.all.length, FAR_LARGEST / (1 - nearness) ** 3),
      fadeStart: FADE_START,
      getShare: () => 1,
    });
    const cities = chooseNames(citySpots, most, [...taken, ...getBoxes(countries)], apart);
    return [...countries, ...cities];
  }

  globe.onFrame(() => {
    const chosen = choose();
    const wanted = new Set(chosen.map(({ place }) => place));
    for (const place of [...shown.keys()]) {
      if (!wanted.has(place)) {
        takeAway(place);
      }
    }
    for (const { place, x, y, share, isCountry } of chosen) {
      const element = shown.get(place) ?? addName(place);
      const { style } = element;
      const isAtDot = !isCountry && getCameraWay(place) < DOT_PIXELS * globe.getDegreesPerPixel();
      element.classList.toggle("is-at-dot", isAtDot);
      style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)${isCountry ? " translateX(-50%)" : ""}`;
      style.opacity = share.toFixed(2);
    }
  });
  layer.style.setProperty("--gap", `${GAP_PIXELS}px`);
  globe.requestDraw();
}
