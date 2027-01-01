// The things that people search for, such as "beach" or "trains", and the cameras that show them, the best first.
import { isLiveVideo } from "../cameras/camera-kind.js";
import { getHappening } from "../cameras/happenings.js";
import { isWorthALook } from "../cameras/round.js";
import { getSunHeight } from "../globe/sky/sun.js";
import { isOneMistakeAway } from "./mistakes.js";

// words: what people type for it, and what the line of a camera says of it, all as fold() writes them (match.js). typed: what only people
// type, and seen: what only the line of a camera says. kind: of ../cameras/happenings.js. needs: "dark" or "winter", what the place needs now to show it.
const THINGS = [
  {
    words: "volcano volcanoes volcanos vulkan vulkaner vulkane volcan volcanes vulcano lava",
    seen: "crater",
    kind: "volcanoes",
  },
  // "playa" and "praia" begin the names of many towns, such as Playa del Carmen.
  { words: "beach beaches strand plage plages spiaggia plaj", seen: "playa praia", kind: "waves" },
  { words: "wave waves surf surfing surfer surfers", kind: "waves" },
  {
    words: "harbor harbors harbour harbours hafen havn puertos marina marinas ports",
    seen: "port quay dock",
    kind: "ships",
  },
  { words: "ship ships boat boats ferry ferries", seen: "cruise", kind: "ships" },
  { words: "train trains railway railways railroad railroads", seen: "freight", kind: "trains" },
  {
    words: "airport airports plane planes runway runways airplane airplanes flughafen",
    seen: "airfield",
    kind: "planes",
  },
  { words: "animal animals wildlife zoo", kind: "animals" },
  {
    words: "bird birds",
    seen: "stork storks eagle eagles falcon falcons osprey ospreys pelicans vultures hummingbirds penguins albatross owl owls",
  },
  { words: "cat cats kitten kittens katze katzen katt katter gato gatos kedi" },
  { words: "penguin penguins" },
  { words: "bear bears" },
  { words: "monkey monkeys" },
  { words: "ski skiing skier skiers piste pistes", seen: "slope slopes", needs: "winter" },
  { words: "snow", typed: "winter schnee", seen: "ski slope slopes", needs: "winter" },
  { words: "castle castles schloss castillo chateau", seen: "fortress" },
  { words: "bridge bridges" },
  { words: "lighthouse lighthouses" },
  { words: "waterfall waterfalls" },
  { words: "mountain mountains", seen: "peak peaks summit" },
  { words: "lake lakes" },
  { words: "river rivers" },
  { words: "desert deserts" },
  {
    words: ["northern lights", "northern light", "aurora borealis", "polar lights"],
    typed: "aurora nordlys nordlicht",
  },
  {
    words: ["city lights", "skyline", "skylines"],
    seen: "downtown skyscrapers",
    needs: "dark",
  },
].map(({ words, typed = "", seen = "", ...thing }) => {
  const both = Array.isArray(words) ? words : words.split(" ");
  const add = (more) => [...both, ...more.split(" ").filter(Boolean)];
  return { ...thing, words: add(typed), seen: add(seen) };
});

// What an empty search offers. Each one is a word of a thing.
export const OFFERS = [
  "Volcanoes",
  "Beaches",
  "Animals",
  "Harbors",
  "Trains",
  "City lights",
  "Snow",
];

const DARK_DEGREES = -6;
const SHORTEST_WITH_MISTAKE = 5;

const hasWhole = (text, word) => ` ${text} `.includes(` ${word} `);

// "beaches in spain" without its small words gives { thing, rest: "spain" }, or null when it names no thing. In "harbor bridge" the last
// word is the thing.
export function findThing(typed) {
  const found = THINGS.flatMap((thing) =>
    thing.words
      .filter((word) => hasWhole(typed, word))
      .map((word) => ({ thing, word, at: ` ${typed} `.lastIndexOf(` ${word} `) })),
  ).sort((a, b) => b.at - a.at)[0];
  if (found === undefined) {
    return null;
  }
  const rest = ` ${typed} `.replace(` ${found.word} `, " ").trim();
  return { thing: found.thing, rest };
}

// "vulcanoes" names a thing too.
export function findThingWithMistake(typed) {
  const thing = THINGS.find(({ words }) =>
    words.some((word) => word.length >= SHORTEST_WITH_MISTAKE && isOneMistakeAway(typed, word)),
  );
  return thing === undefined ? null : { thing, rest: "" };
}

// entry: of entries.js.
export const showsThing = ({ kind, seen }, { camera, moreKey }) =>
  camera !== undefined &&
  !camera.isInSpace &&
  ((kind !== undefined && getHappening(camera.id) === kind) ||
    seen.some((word) => hasWhole(moreKey, word)));

// From November to April in the north, and the other half of the year in the south.
const isWinter = (date, { latitude }) => (date.getUTCMonth() + 2) % 12 < 6 === latitude > 0;

function showsItNow({ needs }, camera, date) {
  if (needs === "dark") {
    return camera.isGoodAtNight === true && getSunHeight(date, camera) < DARK_DEGREES;
  }
  return isWorthALook(camera, date) && (needs !== "winter" || isWinter(date, camera));
}

// What shows something now comes first, then what was chosen by eye, and then the live ones.
function weigh(thing, { camera, moreKey }, date) {
  const happening = getHappening(camera.id);
  const isOfKind = happening !== null && happening === thing.kind;
  const saysIt = thing.words.some((word) => hasWhole(moreKey, word));
  return (
    (showsItNow(thing, camera, date) ? 8 : 0) +
    (saysIt ? 3 : 0) +
    (camera.isGood || isOfKind ? 2 : 0) +
    (isOfKind ? 1 : 0) +
    (isLiveVideo(camera) ? 1 : 0)
  );
}

// entries: cameras that show the thing. The best first, and one of each town before a second one of it.
export function sortByThing(thing, entries, date) {
  const sorted = entries
    .map((entry) => ({ entry, weight: weigh(thing, entry, date) }))
    .sort((a, b) => b.weight - a.weight)
    .map(({ entry }) => entry);
  const towns = new Set();
  const isFirst = ({ key }) => !towns.has(key) && towns.add(key);
  const first = new Set(sorted.filter(isFirst));
  return [...first, ...sorted.filter((entry) => !first.has(entry))];
}
