// How well an entry fits what someone typed. It forgives accents, other letters and small typing mistakes.
import { countMistakes, isOneMistakeAway } from "./mistakes.js";
import { findThing, findThingWithMistake, showsThing, sortByThing } from "./things.js";

// Letters that are not a plain letter with a mark on it.
const LETTERS = {
  æ: "ae",
  đ: "d",
  ð: "d",
  ħ: "h",
  ı: "i",
  ł: "l",
  ø: "o",
  œ: "oe",
  ß: "ss",
  þ: "th",
};
const PLAIN = /^[a-z0-9 ]*$/;

// How much more a good fit counts. The size of a place counts too: 1 for each ten times as many people.
const SAME = 1.5;
// "san" is all of the first word of San Diego, and only a part of Santiago. For cameras it counts nothing: they keep the order of their
// list, the best first.
const WHOLE_WORD = 0.5;
// Not the start of the name in the line: a later word of it, its country, or a second name that the line does not show.
const NOT_THE_START = -2;
const WITH_MISTAKE = -3;
// With fewer good fits than this, the name of a place ten times as big and one mistake away comes first: "barcelone" is Barcelona, and not
// Barceloneta.
const FEW = 3;
const MUCH_BIGGER = 1;
// So many guesses, and only when nothing fits.
const MOST_GUESSES = 3;
// Mistakes are forgiven only for places of 10,000 people and more. So each key stays fast.
const LEAST_WEIGHT_WITH_MISTAKE = 1;
// So many lines stay for cameras, or "square" would find only towns.
const CAMERA_LINES = 2;
// So many letters may be wrong, for a text of so many letters or more.
const MISTAKES = [
  { letters: 8, allowed: 2 },
  { letters: 4, allowed: 1 },
];
// In a shorter text a guess begins with the same letter.
const LONG_ENOUGH = 6;
// Behind the cameras of a thing: a place with just this name, or one of 200,000 people that someone may still be typing ("cat",
// Catania).
const PLACES_AFTER_THING = 2;
const WEIGHT_OF_START = 2.3;

// The short forms that stand before a name, and the word for a lake in other languages: "mt fuji", "st moritz", "lago di como".
const SHORT_FORMS = [
  [/\b(mt|mont) (?=\S)/g, "mount "],
  [/\bst (?=\S)/g, "saint "],
  [/\b(lago|lac) (?=\S)/g, "lake "],
];
// They say nothing about what someone looks for: "webcam in tokyo".
const SMALL_WORDS = new Set(
  "the a in of at on near to from live cam cams webcam webcams camera cameras video videos view".split(
    " ",
  ),
);

// "Tromsø" gives "tromso", and "Xi’an" gives "xian".
export function fold(text) {
  const lower = text.toLowerCase();
  if (PLAIN.test(lower)) {
    return lower.trim();
  }
  return lower
    .normalize("NFD")
    .replace(/[\p{Mark}'’‘ʻʼʿʾ`]/gu, "")
    .replace(/[^\p{Letter}\p{Number}]+/gu, " ")
    .replace(/[æđðħıłøœßþ]/g, (letter) => LETTERS[letter])
    .trim();
}

// How a name and a typed text meet: "Mt. Fuji" and "mount fuji" are the same key.
export const toKey = (text) =>
  SHORT_FORMS.reduce((key, [short, long]) => key.replace(short, long), fold(text));

// A start of a word is { first: "paris", later: " paris" }.
const hasWord = (text, { first, later }) => text.startsWith(first) || text.includes(later);
const toStart = (word) => ({ first: word, later: ` ${word}` });

// "as norway": the whole name, and then only words of what stands next to it.
function isNameAndMore(key, moreKey, typed) {
  return (
    typed.startsWith(`${key} `) &&
    splitWords(typed.slice(key.length + 1)).every((word) => hasWord(moreKey, word))
  );
}

// typed: all of the text as one start. words: each word of it.
function scoreFit({ key, moreKey, camera }, typed, words) {
  // "paris france": each word starts one of the name or of what stands next to it. Every fit has that, so it leaves out most entries first.
  if (!words.every((word) => hasWord(key, word) || hasWord(moreKey, word))) {
    return null;
  }
  if (key === typed.first || (camera === undefined && isNameAndMore(key, moreKey, typed.first))) {
    return SAME;
  }
  const isStart = key.startsWith(typed.first);
  const all = ` ${key} ${moreKey} `;
  const isWhole = camera === undefined && words.every(({ later }) => all.includes(`${later} `));
  return (isStart ? 0 : NOT_THE_START) + (isWhole ? WHOLE_WORD : 0);
}

// Typed in full, a second name counts as much as the one in the line. Before that it counts less, because the line does not say it.
function scoreSecond(names, typed, words) {
  const fit = scoreFit(names, typed, words);
  return fit === null || fit === SAME ? fit : NOT_THE_START;
}

const getKeys = ({ key, secondKeys = [] }) => [key, ...secondKeys];

// The best fit of all names of an entry, or null.
function scoreNames(entry, typed, words) {
  const fit = scoreFit(entry, typed, words);
  if (entry.secondKeys === undefined) {
    return fit;
  }
  const { secondKeys, moreKey } = entry;
  const fits = secondKeys.map((key) =>
    scoreSecond({ key, moreKey, camera: entry.camera }, typed, words),
  );
  return [fit, ...fits].reduce((best, one) =>
    one !== null && one > (best ?? -Infinity) ? one : best,
  );
}

const isNearName = (typed, entry) => getKeys(entry).some((name) => isOneMistakeAway(typed, name));

function findWithMistakes(entries, typed) {
  const allowed = MISTAKES.find(({ letters }) => typed.length >= letters)?.allowed ?? 0;
  if (allowed === 0) {
    return [];
  }
  // One of the first letters is right, near its place: a cheap look that leaves out most entries.
  const starts = [...typed.slice(0, allowed + 1)];
  const canFit = (key) =>
    key.length >= typed.length - allowed &&
    (typed.length >= LONG_ENOUGH || key[0] === typed[0]) &&
    starts.some((letter) => key.slice(0, 2 * allowed + 1).includes(letter));
  const large = entries.filter(({ weight }) => weight >= LEAST_WEIGHT_WITH_MISTAKE);
  return large.flatMap((entry) => {
    const keys = getKeys(entry).filter(canFit);
    const mistakes = Math.min(...keys.map((key) => countMistakes(typed, key)));
    return mistakes > 0 && mistakes <= allowed
      ? [{ entry, score: entry.weight + WITH_MISTAKE * mistakes }]
      : [];
  });
}

const sortBest = (found) => found.sort((a, b) => b.score - a.score).map(({ entry }) => entry);

const hasWhole = ({ key, moreKey }, typed) => ` ${key} ${moreKey} `.includes(` ${typed} `);

// The first ones of the sorted entries. When they are nearly all towns, the best cameras with the whole word take the last lines.
function keepCameras(sorted, typed, most) {
  const top = sorted.slice(0, most);
  const towns = top.filter(({ camera }) => camera === undefined);
  const missing = Math.min(CAMERA_LINES, most - 1) - (top.length - towns.length);
  const more = sorted
    .slice(most)
    .filter((entry) => entry.camera !== undefined && hasWhole(entry, typed))
    .slice(0, Math.max(0, missing));
  const leaving = towns.slice(towns.length - more.length);
  return [...top.filter((entry) => !leaving.includes(entry)), ...more];
}

const splitWords = (typed) => typed.split(" ").map(toStart);

// The keys of an entry, and allKeys: all of them as one text, with a space before each word. One look in it leaves out most entries.
export const joinKeys = ({ key, secondKeys, moreKey }) => ({
  key,
  secondKeys,
  moreKey,
  allKeys: ["", key, ...(secondKeys ?? []), moreKey].join(" "),
});

// All entries that have what was typed, the best first.
function findFits(entries, typed) {
  const start = toStart(typed);
  const words = splitWords(typed);
  const found = [];
  for (const entry of entries) {
    if (!words.every(({ later }) => entry.allKeys.includes(later))) {
      continue;
    }
    const fit = scoreNames(entry, start, words);
    if (fit !== null) {
      found.push({ entry, score: entry.weight + fit });
    }
  }
  return sortBest(found);
}

// The guesses, the best first. One mistake away from a whole name leaves no room for farther ones.
function findGuesses(entries, typed) {
  const guesses = sortBest(findWithMistakes(entries, typed));
  const near = guesses.filter((entry) => isNearName(typed, entry));
  return (near.length > 0 ? near : guesses).slice(0, MOST_GUESSES);
}

function putBiggerFirst(fits, entries, typed) {
  if (fits.length >= FEW || fits.some((entry) => entry.key === typed || hasWhole(entry, typed))) {
    return fits;
  }
  const [near] = findGuesses(entries, typed).filter((entry) => isNearName(typed, entry));
  const isBigger = near !== undefined && near.weight >= fits[0].weight + MUCH_BIGGER;
  return isBigger ? [near, ...fits] : fits;
}

// A small town whose whole name is a part of large ones: "rena" finds it too, and "Ås" or "Åre", with the marks on their letters, can be
// no other place. fits: the best first.
function keepWholeName(best, fits, typed, text) {
  const towns = fits.filter(({ camera, key }) => camera === undefined && key === typed);
  const written = text.trim().toLowerCase();
  const marked =
    written === typed ? undefined : towns.find(({ name }) => name.toLowerCase() === written);
  if (marked !== undefined) {
    return [marked, ...best.filter((entry) => entry !== marked)];
  }
  const last = best.findLastIndex(({ camera }) => camera === undefined);
  return towns.length === 0 || last < 1 || best.includes(towns[0])
    ? best
    : best.with(last, towns[0]);
}

const withoutSmallWords = (typed) =>
  typed
    .split(" ")
    .filter((word) => !SMALL_WORDS.has(word))
    .join(" ");

// "beach" and "beaches in spain": the cameras that show it, and then the places of this name. asked: from findThing().
function findOfThing(entries, { thing, rest }, typed, most, date) {
  const words = rest === "" ? [] : splitWords(rest);
  const cameras = entries.filter(
    (entry) =>
      showsThing(thing, entry) &&
      words.every((word) => hasWord(entry.key, word) || hasWord(entry.moreKey, word)),
  );
  if (cameras.length === 0) {
    return [];
  }
  const isPlace = ({ camera, key, weight }) =>
    camera === undefined && (key === typed || (key.startsWith(typed) && weight >= WEIGHT_OF_START));
  const places = findFits(entries.filter(isPlace), typed).slice(0, PLACES_AFTER_THING);
  return [...sortByThing(thing, cameras, date).slice(0, most - places.length), ...places];
}

// The ways to read what was typed, the first one that finds something counts: all of it, without its small words, and without the word
// for a thing ("kilimanjaro volcano").
function listReadings(typed) {
  const plain = withoutSmallWords(typed);
  const readings = [typed, plain, findThing(plain)?.rest];
  return [...new Set(readings)].filter(Boolean);
}

// If this text is only the word for a thing, such as "beaches": then the cameras answer it.
export const isOnlyThing = (text) => findThing(withoutSmallWords(toKey(text)))?.rest === "";

// False for a far guess: then the visitor chooses, and Enter alone opens nothing. entry: one that findBest gave for this text.
export function isSureFit(entry, text) {
  const typed = toKey(text);
  const plain = withoutSmallWords(typed);
  const asked = findThing(plain) ?? findThingWithMistake(plain);
  if (asked !== null && showsThing(asked.thing, entry)) {
    return true;
  }
  const fits = (reading) =>
    scoreNames(entry, toStart(reading), splitWords(reading)) !== null || isNearName(reading, entry);
  // "omaha beach" is not the town Omaha, but "kilimanjaro volcano" is the mountain.
  return [typed, plain].some(fits) || (entry.place?.isLandmark === true && fits(asked?.rest ?? ""));
}

// entries: { key, secondKeys, moreKey, allKeys, weight, camera }. All keys come from toKey() and joinKeys(). secondKeys: its other names,
// if it has some. weight says how important the entry is.
// Gives the best ones, the best first.
export function findBest(entries, text, most, date = new Date()) {
  const typed = toKey(text);
  if (typed === "") {
    return [];
  }
  const plain = withoutSmallWords(typed);
  const asked = findThing(plain);
  const fits = findFits(entries, typed);
  // "long beach" is a town, and "beach spain" is none. "the rocky mountains" are the Rocky Mountains.
  const words = splitWords(plain);
  const hasAllWords = (key) => words.every((word) => hasWord(key, word));
  const isName = () =>
    fits.some((entry) => entry.camera === undefined && getKeys(entry).some(hasAllWords));
  if (asked !== null && (asked.rest === "" || !isName())) {
    const ofThing = findOfThing(entries, asked, typed, most, date);
    if (ofThing.length > 0) {
      return ofThing;
    }
  }
  if (fits.length > 0) {
    const best = putBiggerFirst(keepCameras(fits, typed, most), entries, typed).slice(0, most);
    return keepWholeName(best, fits, typed, text).slice(0, most);
  }
  const readings = listReadings(typed);
  for (const reading of readings.slice(1)) {
    const found = findFits(entries, reading);
    if (found.length > 0) {
      return keepCameras(found, reading, most);
    }
  }
  const thing = findThingWithMistake(typed);
  if (thing !== null) {
    return findOfThing(entries, thing, typed, most, date);
  }
  return (
    readings.map((reading) => findGuesses(entries, reading)).find(({ length }) => length > 0) ?? []
  );
}
