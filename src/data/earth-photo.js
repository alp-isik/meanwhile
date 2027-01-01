// The newest photo of the whole Earth, from NASA GIBS (free, no key): the satellite NOAA-20 takes it each day, at about 13:30
// everywhere. It flies from east to west, and its strips come some hours later. So the newest day has a part of the Earth, and the day
// before it shows softly in the rest. A day is 15 tiles, about 800 KB, and only the tiles that show are loaded.
// Where both days have a hole the photo is see-through, and the clean Earth shows: the north in winter, where it is dark all day, and
// tiles that did not come.
// NASA forbids the browser to keep the tiles, so the page keeps them itself for the day (see openTileStore).

const LAYER = "VIIRS_NOAA20_CorrectedReflectance_TrueColor";
const LEVEL = 2;
const COLUMNS = 5;
const ROWS = 3;
const TILE_SIZE = 512;
// The tiles go over the edges of the map to the east and to the south: that part is not on the photo.
const WIDTH = 2560;
const HEIGHT = 1280;
const PLACES = Array.from({ length: ROWS * COLUMNS }, (_, i) => ({
  row: Math.floor(i / COLUMNS),
  column: i % COLUMNS,
}));
const TILE_SECONDS = 60;
const MS_PER_HOUR = 3600 * 1000;
const MS_PER_DAY = 24 * MS_PER_HOUR;
// The satellite is over the east edge of the map at 1:30 UTC of a day, and over the west edge a day later.
const EAST_EDGE_HOUR = 1.5;
const HOURS_PER_COLUMN = 24 / COLUMNS;
// Half a strip lies to the east of the satellite, and NASA needs an hour or two. After this many more hours a tile is finished.
const LATE_HOURS = 4;
// A tile that is not finished is asked again after this time.
const UNFINISHED_MS = MS_PER_HOUR;
const ASKED_AT = "asked-at";
const IS_FINISHED = "is-finished";
// The last strip of a day lies over the Pacific, in this tile. It comes some hours after midnight UTC.
const LAST_TILE = PLACES.find(({ row, column }) => row === 1 && column === 0);
// The holes are looked for in cells of 16 x 16 pixels.
const CELL = 16;
const TILE_CELLS = TILE_SIZE / CELL;
const MAP_CELLS = { width: WIDTH / CELL, height: HEIGHT / CELL };
// Red, green and blue together. The darkest sea has more.
const BLACK = 12;
// A photo fades out over this many cells before a hole.
const HOLE_FADE_CELLS = 4;
// Less than this part of the map is not worth a change of the photo. One strip is about 0.07.
const CLEARLY_MORE = 0.02;
const STORE = "earth-photo ";
// The left edge of one day is almost a day newer than its right edge. Over this many pixels they go over into each other.
const SEAM = 32;

function getDayName(ms) {
  return new Date(ms).toISOString().slice(0, 10);
}

// Today in UTC, yesterday, and the day before.
export function getPhotoDays(now) {
  return [0, 1, 2].map((days) => getDayName(now - days * MS_PER_DAY));
}

// Says the days short: "2026-12-25 and 26", and "2026-12-31 and 2027-01-01".
export function sayDays(older, newer) {
  const same = [8, 5, 0].find((length) => newer.startsWith(older.slice(0, length)));
  return `${older} and ${newer.slice(same)}`;
}

// The satellite comes to a tile and leaves it: the times when its first strip can be here, and when the last one surely is.
export function getTileTimes(day, { column }) {
  const start = Date.parse(day) + EAST_EDGE_HOUR * MS_PER_HOUR;
  const flight = HOURS_PER_COLUMN * MS_PER_HOUR;
  const first = start + (COLUMNS - 1 - column) * flight;
  return { first, last: first + flight + LATE_HOURS * MS_PER_HOUR };
}

export function getTileAddress(day, { row, column }) {
  return `https://gibs.earthdata.nasa.gov/wmts/epsg4326/best/${LAYER}/default/${day}/250m/${LEVEL}/${row}/${column}.jpg`;
}

// The tiles of this day of the calendar. The ones of an older day go. null where the browser has no such store.
async function openTileStore(now) {
  try {
    const name = STORE + getDayName(now);
    const olds = (await caches.keys()).filter((key) => key.startsWith(STORE) && key !== name);
    await Promise.all(olds.map((old) => caches.delete(old)));
    return await caches.open(name);
  } catch {
    return null;
  }
}

// The kept tile, or null when there is none, or when more of it can be here by now.
async function findKept(store, day, place, now) {
  const kept = await store?.match(getTileAddress(day, place));
  if (!kept) {
    return null;
  }
  const isYoung = now - Number(kept.headers.get(ASKED_AT)) < UNFINISHED_MS;
  return isYoung || kept.headers.get(IS_FINISHED) === "true" ? kept : null;
}

// A tile is finished when it is late enough. NASA can be later than that, so the last tile must be whole too.
function isFinished(tile, day, place, now) {
  return now >= getTileTimes(day, place).last && (place !== LAST_TILE || isComplete(tile));
}

// A tile as a picture, or null when it did not come.
async function readTile(store, day, place, now) {
  try {
    const kept = await findKept(store, day, place, now);
    if (kept !== null) {
      return await createImageBitmap(await kept.blob());
    }
    const address = getTileAddress(day, place);
    const answer = await fetch(address, {
      signal: AbortSignal.timeout(TILE_SECONDS * 1000),
      // A camera that somebody opens goes first.
      priority: "low",
    });
    if (!answer.ok) {
      return null;
    }
    const file = await answer.blob();
    const tile = await createImageBitmap(file);
    const headers = { [ASKED_AT]: now, [IS_FINISHED]: isFinished(tile, day, place, now) };
    // A full store must not stop the photo.
    await store?.put(address, new Response(file, { headers })).catch(() => {});
    return tile;
  } catch {
    return null;
  }
}

function makeCanvas(width, height) {
  const canvas = Object.assign(document.createElement("canvas"), { width, height });
  return [canvas, canvas.getContext("2d", { willReadFrequently: width < WIDTH })];
}

// Gives how much of the photo shows in each cell, from 0 to 1: nothing in and beside a hole, and softly more away from it.
// pixels: 4 bytes for each cell, as from getImageData. goesAround: a hole at one side of the map counts for the other side too.
export function getPhotoShares(pixels, width, height, goesAround = true) {
  // How many cells the next hole is away: first along the rows, then down the columns, there and back.
  const away = new Float32Array(width * height);
  for (let i = 0; i < away.length; i++) {
    const light = pixels[i * 4] + pixels[i * 4 + 1] + pixels[i * 4 + 2];
    away[i] = light < BLACK ? 0 : HOLE_FADE_CELLS + 1;
  }
  const come = (at, from) => (away[at] = Math.min(away[at], away[from] + 1));
  for (let row = 0; row < height; row++) {
    const start = row * width;
    for (let step = 1; step < (goesAround ? 2 : 1) * width; step++) {
      come(start + (step % width), start + ((step - 1) % width));
      // The first step back goes over the edge of the map.
      if (goesAround || step > 1) {
        come(start + ((2 * width - step) % width), start + ((2 * width - step + 1) % width));
      }
    }
  }
  for (let i = width; i < away.length; i++) {
    come(i, i - width);
    come(away.length - 1 - i, away.length - 1 - i + width);
  }
  return away.map((cells) => Math.min(1, Math.max(0, cells - 1) / HOLE_FADE_CELLS));
}

// Draws a tile with one pixel for each cell.
function drawSmall(pen, tile, x, y) {
  pen.imageSmoothingQuality = "high";
  pen.drawImage(tile, x, y, TILE_CELLS, TILE_CELLS);
}

// A day is complete when its last strip is there.
function isComplete(tile) {
  const [, pen] = makeCanvas(TILE_CELLS, TILE_CELLS);
  drawSmall(pen, tile, 0, 0);
  const { data } = pen.getImageData(0, 0, TILE_CELLS, TILE_CELLS);
  return getPhotoShares(data, TILE_CELLS, TILE_CELLS).every((share) => share > 0);
}

// The newest day and the one under it: today over yesterday, or yesterday over the day before while its last strip is not here.
async function pickDays(store, now) {
  const [today, yesterday, before] = getPhotoDays(now);
  const tile = await readTile(store, yesterday, LAST_TILE, now);
  return tile !== null && isComplete(tile) ? [today, yesterday] : [yesterday, before];
}

// Gives the tiles of these places on one canvas, in cells the light of each cell, and in tiles how many came. The cells come from the
// tiles and not from the large canvas: to read that one stops the page for 50 ms.
async function loadDay(store, day, places, now) {
  const [picture, pen] = makeCanvas(WIDTH, HEIGHT);
  const { width, height } = MAP_CELLS;
  const [, smallPen] = makeCanvas(width, height);
  const tiles = await Promise.all(places.map((place) => readTile(store, day, place, now)));
  tiles.forEach((tile, i) => {
    if (tile !== null) {
      const { row, column } = places[i];
      pen.drawImage(tile, column * TILE_SIZE, row * TILE_SIZE);
      drawSmall(smallPen, tile, column * TILE_CELLS, row * TILE_CELLS);
      tile.close();
    }
  });
  const cells = smallPen.getImageData(0, 0, width, height).data;
  return { picture, pen, cells, tiles: tiles.filter((tile) => tile !== null).length };
}

// Does the older day show in this tile? The shares are soft between the cells, so the next cells count too.
function hasOlder(shares, { row, column }) {
  const [left, top] = [column * TILE_CELLS, row * TILE_CELLS];
  return shares.some((share, i) => {
    const [x, y] = [i % MAP_CELLS.width, Math.floor(i / MAP_CELLS.width)];
    const isNear = x >= left - 1 && x <= left + TILE_CELLS && y >= top - 1 && y <= top + TILE_CELLS;
    return isNear && share < 1;
  });
}

// Makes a picture see-through: shares says how much of it stays in each cell.
function cutOut(pen, shares, { width, height }, [toWidth, toHeight]) {
  const [mask, maskPen] = makeCanvas(width, height);
  const cells = maskPen.createImageData(width, height);
  shares.forEach((share, i) => (cells.data[i * 4 + 3] = share * 255));
  maskPen.putImageData(cells, 0, 0);
  pen.globalCompositeOperation = "destination-in";
  pen.imageSmoothingQuality = "high";
  pen.drawImage(mask, 0, 0, toWidth, toHeight);
}

// How much each row needs its seam closed. Where the newest day is at the right side and the older one at the left side, both are
// from the same hour, and there is no seam.
function getSeamRows(shares) {
  const { width, height } = MAP_CELLS;
  return Array.from({ length: height }, (_, row) => {
    const [left, right] = [shares[row * width], shares[(row + 1) * width - 1]];
    return 1 - Math.max(0, right - left);
  });
}

// Lays the edge of one side over the other one as in a mirror, half at the seam and then less, so both sides meet in the same
// picture.
function closeSeam(pen, picture, rows) {
  const strips = [0, WIDTH - SEAM].map((x) => {
    const [strip, stripPen] = makeCanvas(SEAM, HEIGHT);
    stripPen.translate(SEAM, 0);
    stripPen.scale(-1, 1);
    stripPen.drawImage(picture, x, 0, SEAM, HEIGHT, 0, 0, SEAM, HEIGHT);
    stripPen.resetTransform();
    const [from, to] = x === 0 ? [SEAM, 0] : [0, SEAM];
    const fade = stripPen.createLinearGradient(from, 0, to, 0);
    fade.addColorStop(0, "rgb(0 0 0 / 0.5)");
    fade.addColorStop(1, "transparent");
    stripPen.globalCompositeOperation = "destination-in";
    stripPen.fillStyle = fade;
    stripPen.fillRect(0, 0, SEAM, HEIGHT);
    cutOut(stripPen, rows, { width: 1, height: rows.length }, [SEAM, HEIGHT]);
    return strip;
  });
  pen.drawImage(strips[0], WIDTH - SEAM, 0);
  pen.drawImage(strips[1], 0, 0);
}

// Gives { days, picture, newness }: the days in words, and the photo on a canvas, see-through in its holes. newness grows by 1 with
// each day that covers the whole Earth. null when there is not clearly more than in the photo with shownNewness.
export async function loadEarthPhoto(now, shownNewness = null) {
  const store = await openTileStore(now);
  const [newer, older] = await pickDays(store, now);
  const canBeHere = PLACES.filter((place) => now >= getTileTimes(newer, place).first);
  const top = await loadDay(store, newer, canBeHere, now);
  // Its right side is from the same hour as the left side of the older day, so it needs no fade there.
  const { width, height } = MAP_CELLS;
  const shares = getPhotoShares(top.cells, width, height, false);
  const covered = shares.reduce((sum, share) => sum + share, 0) / shares.length;
  const newness = Date.parse(older) / MS_PER_DAY + covered;
  if (shownNewness !== null && newness < shownNewness + CLEARLY_MORE) {
    return null;
  }
  const places = PLACES.filter((place) => hasOlder(shares, place));
  const under = await loadDay(store, older, places, now);
  if (under.tiles + top.tiles === 0) {
    throw new Error("NASA GIBS gave no photo of " + older);
  }
  // The clouds that show are better than new ones with a hole.
  if (shownNewness !== null && under.tiles < places.length) {
    return null;
  }
  const { picture, pen } = under;
  cutOut(top.pen, shares, MAP_CELLS, [WIDTH, HEIGHT]);
  pen.drawImage(top.picture, 0, 0);
  closeSeam(pen, picture, getSeamRows(shares));
  // What is a hole in both days.
  const cells = under.cells.map((light, i) => {
    const share = shares[Math.floor(i / 4)];
    return light * (1 - share) + top.cells[i] * share;
  });
  cutOut(pen, getPhotoShares(cells, width, height), MAP_CELLS, [WIDTH, HEIGHT]);
  return { days: covered < CLEARLY_MORE ? older : sayDays(older, newer), picture, newness };
}
