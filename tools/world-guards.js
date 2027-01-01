// The guards of the files about the world (tools/refresh-world.js): is a new file still like the old one? Each guard gives the reasons
// why the new file may not come in, and none when it may. A country that splits or gets a new name is a small change, half a file is not.

// Every limit is a part of the old file. "lost" is what the old file has and the new one has not, "added" the other way around.
export const LIMITS = {
  // The border of a new country such as South Sudan is about 1% of all. The largest dispute is 23% of the length of all disputes.
  agreedLost: 0.05,
  agreedAdded: 0.12,
  disputedLost: 0.35,
  disputedAdded: 0.5,
  // 239 countries: 11 of them may get a new name, a new point or a new size at once.
  countriesChanged: 0.05,
  // 66,000 places. New cameras bring their towns: 220 of them added 0.4% at once.
  placesLost: 0.03,
  placesAdded: 0.1,
  placesInOtherCountry: 0.03,
  // Of the largest places, that everybody knows and that show from far.
  largestChanged: 0.03,
  people: 0.1,
  zonesLost: 0.03,
  capitals: 0.03,
  moreNames: 0.1,
  codesChanged: 0.05,
};
// A border is at the same place when it is so near, in degrees. Two maps of one border leave out other points.
const CELL = 0.1;
const STEP = CELL / 2;
// The name of a country may move so far, and a place, in degrees.
const COUNTRY_MOVE = 3;
const PLACE_MOVE = 0.5;
const LARGEST = 150;
const COUNTRY_CODE = /^[A-Z]{2}$/;
const ZONE = /^[A-Z]\w+(\/[\w+-]+)+$/;

const toPercent = (part) => `${(part * 100).toFixed(1)}%`;
const sayTooMuch = (what, part, limit) =>
  part > limit ? [`${what}: ${toPercent(part)}, and the limit is ${toPercent(limit)}`] : [];
const getShare = (list, isTrue) =>
  list.length === 0 ? 1 : list.filter(isTrue).length / list.length;
const getChange = (old, fresh) => Math.abs(fresh - old) / old;
const isNumber = (value) => Number.isFinite(value);
const isPlace = (latitude, longitude) =>
  isNumber(latitude) &&
  isNumber(longitude) &&
  Math.abs(latitude) <= 90 &&
  Math.abs(longitude) <= 180;

// Points along each line, near to each other, as the cells of a grid.
function toCells(lines, parts) {
  const cells = [];
  for (const [startX, startY, ...steps] of lines) {
    let [x, y] = [startX / parts, startY / parts];
    for (let i = 0; i < steps.length; i += 2) {
      const [east, north] = [steps[i] / parts, steps[i + 1] / parts];
      const count = Math.max(1, Math.ceil(Math.hypot(east, north) / STEP));
      for (let turn = 0; turn < count; turn++) {
        const share = turn / count;
        cells.push([Math.floor((x + east * share) / CELL), Math.floor((y + north * share) / CELL)]);
      }
      x += east;
      y += north;
    }
  }
  return cells;
}

const AROUND = [-1, 0, 1].flatMap((east) => [-1, 0, 1].map((north) => [east, north]));

// The part of the cells that has none of the others beside it.
function getPartAlone(cells, others) {
  const known = new Set(others.map(String));
  return getShare(
    cells,
    ([x, y]) => !AROUND.some(([east, north]) => known.has(`${x + east},${y + north}`)),
  );
}

function isLines(lines) {
  return (
    Array.isArray(lines) &&
    lines.every((line) => line.length >= 4 && line.length % 2 === 0 && line.every(isNumber))
  );
}

export function checkBorders(old, fresh) {
  if (fresh.parts !== old.parts || !isLines(fresh.agreed) || !isLines(fresh.disputed)) {
    return ["the file has another shape"];
  }
  return ["agreed", "disputed"].flatMap((kind) => {
    const [before, after] = [old, fresh].map((file) => toCells(file[kind], file.parts));
    const lost = getPartAlone(before, after);
    const added = getPartAlone(after, before);
    return [
      ...sayTooMuch(`${kind} borders that are gone`, lost, LIMITS[`${kind}Lost`]),
      ...sayTooMuch(`${kind} borders that are new`, added, LIMITS[`${kind}Added`]),
    ];
  });
}

const isCountryRow = ([name, latitude, longitude, zoom, size, ...more]) =>
  typeof name === "string" &&
  /\p{L}/u.test(name) &&
  isPlace(latitude, longitude) &&
  isNumber(zoom) &&
  size > 0 &&
  more.length === 0;

export function checkCountries(old, fresh) {
  if (!Array.isArray(fresh) || !fresh.every((row) => Array.isArray(row) && isCountryRow(row))) {
    return ["the file has another shape"];
  }
  const isIn = (rows) => {
    const byName = new Map(rows.map((row) => [row[0], row]));
    return ([name, latitude, longitude, , size]) => {
      const other = byName.get(name);
      return (
        other !== undefined &&
        Math.abs(other[1] - latitude) <= COUNTRY_MOVE &&
        Math.abs(other[2] - longitude) <= COUNTRY_MOVE &&
        Math.max(other[4] / size, size / other[4]) <= 2
      );
    };
  };
  const lost = 1 - getShare(old, isIn(fresh));
  const added = 1 - getShare(fresh, isIn(old));
  return [
    ...sayTooMuch("countries that are gone or changed", lost, LIMITS.countriesChanged),
    ...sayTooMuch("countries that are new or changed", added, LIMITS.countriesChanged),
  ];
}

export function checkCodes(old, fresh) {
  const codes = Object.keys(fresh);
  if (!codes.every((code) => COUNTRY_CODE.test(code) && /\p{L}/u.test(fresh[code]))) {
    return ["the file has another shape"];
  }
  const lost = getShare(Object.keys(old), (code) => !(code in fresh));
  const added = getShare(codes, (code) => !(code in old));
  return [
    ...sayTooMuch("codes that are gone", lost, LIMITS.codesChanged),
    ...sayTooMuch("codes that are new", added, LIMITS.codesChanged),
  ];
}

const isIndex = (list) => (index) => Number.isInteger(index) && index >= 0 && index < list.length;

function isColumns({ regions, names, latitudes, longitudes, regionNumbers, thousands, capitals }) {
  return (
    [latitudes, longitudes, regionNumbers, thousands].every(
      (column) => column.length === names.length,
    ) &&
    names.every((name) => typeof name === "string" && name !== "") &&
    latitudes.every((latitude, index) => isPlace(latitude, longitudes[index])) &&
    thousands.every((people) => people >= 0) &&
    regionNumbers.every(isIndex(regions)) &&
    capitals.every(isIndex(names)) &&
    regions.every(([zone, country]) => ZONE.test(zone) && COUNTRY_CODE.test(country))
  );
}

const toPlaces = ({ regions, names, latitudes, longitudes, regionNumbers }) =>
  names.map((name, index) => ({
    name,
    latitude: latitudes[index],
    longitude: longitudes[index],
    country: regions[regionNumbers[index]][1],
  }));

// The part of the places that the other list has not at the same spot, and the part that lies in another country there.
function comparePlaces(places, others) {
  const byName = Map.groupBy(others, ({ name }) => name);
  const pairs = places.map((place) => {
    const same = byName
      .get(place.name)
      ?.filter(
        ({ latitude, longitude }) =>
          Math.abs(latitude - place.latitude) <= PLACE_MOVE &&
          Math.abs(longitude - place.longitude) <= PLACE_MOVE,
      );
    return [place, same ?? []];
  });
  return {
    lost: getShare(pairs, ([, same]) => same.length === 0),
    inOtherCountry: getShare(
      pairs,
      ([{ country }, same]) => same.length > 0 && !same.some((other) => other.country === country),
    ),
  };
}

export function checkPlaces(old, fresh) {
  if (!isColumns(fresh)) {
    return ["the file has another shape"];
  }
  const [before, after] = [old, fresh].map(toPlaces);
  const { lost, inOtherCountry } = comparePlaces(before, after);
  const added = comparePlaces(after, before).lost;
  const largestLost = comparePlaces(before.slice(0, LARGEST), after).lost;
  const largestAdded = comparePlaces(after.slice(0, LARGEST), before).lost;
  const [zonesBefore, zonesAfter] = [old, fresh].map((file) => new Set(file.regions.map(String)));
  const zonesLost = getShare([...zonesBefore], (zone) => !zonesAfter.has(zone));
  const sum = ({ thousands }) => thousands.reduce((all, one) => all + one, 0);
  // The small places have no capitals.
  const capitals =
    old.capitals.length === 0 ? 0 : getChange(old.capitals.length, fresh.capitals.length);
  return [
    ...sayTooMuch("places that are gone", lost, LIMITS.placesLost),
    ...sayTooMuch("places that are new", added, LIMITS.placesAdded),
    ...sayTooMuch("largest places that are gone", largestLost, LIMITS.largestChanged),
    ...sayTooMuch("largest places that are new", largestAdded, LIMITS.largestChanged),
    ...sayTooMuch("places in another country", inOtherCountry, LIMITS.placesInOtherCountry),
    ...sayTooMuch("time zones that are gone", zonesLost, LIMITS.zonesLost),
    ...sayTooMuch("more or fewer people", getChange(sum(old), sum(fresh)), LIMITS.people),
    ...sayTooMuch("more or fewer capitals", capitals, LIMITS.capitals),
  ];
}

// count: how many places the two lists have, because each number here is a place in them.
export function checkMoreNames(old, fresh, count) {
  const { named, secondNames, states, alike, stateNumbers } = fresh;
  const isRight =
    named.length === secondNames.length &&
    alike.length === stateNumbers.length &&
    [...named, ...alike].every(isIndex({ length: count })) &&
    stateNumbers.every(isIndex(states)) &&
    secondNames.every((names) => names.length > 0 && names.every((name) => name !== "")) &&
    states.every((name) => typeof name === "string" && name !== "");
  if (!isRight) {
    return ["the file has another shape"];
  }
  return ["named", "alike", "states"].flatMap((key) =>
    sayTooMuch(
      `more or fewer in "${key}"`,
      getChange(old[key].length, fresh[key].length),
      LIMITS.moreNames,
    ),
  );
}
