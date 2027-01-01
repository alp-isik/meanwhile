// src/cameras/roads/finland.json: every view of the road at each station of Fintraffic / digitraffic.fi (CC BY 4.0), for who looks
// up their own town. The stations that the app has already stay out, and a camera without a picture of the last day. The first run
// takes 15 minutes, because it asks for each station by itself. finland-service.js keeps the answers in tools/data/.
import fs from "node:fs/promises";
import { askPictureTimes, askStation, askStations } from "../finland-service.js";

const IN_THE_APP = new URL("../../src/cameras/finland/stations.json", import.meta.url);
const DAY_MS = 24 * 3600 * 1000;

// A view along the road shows something in fog and in the dark too, a view of a lake or a fell only grey: so the road comes first. The
// last two digits of an id are 01 and 02 for the two ways along the road, 00 for a camera with one view, 03 and 04 for the road that
// crosses it.
const ROAD_VIEWS = ["01", "02", "00", "03", "04"];

// Sends a new picture every ten minutes, and each one is plain grey: road 9615 to Tulppio, 2026-12-25.
const BROKEN_STATIONS = ["C14572"];

// Wide pictures of the road laid out flat, over 2 MB: too heavy for a phone.
const HEAVY_VIEWS = ["C0195910", "C0854501", "C1054001", "C1252201", "C1252210"];

// The words of the names that are no place, in English, and what says nothing to a visitor.
const WORDS = {
  länsi: "west",
  itä: "east",
  pohjoinen: "north",
  pohjoine: "north",
  pohj: "north",
  eteläinen: "south",
  etelä: "south",
  suuaukko: "entrance",
  tunneli: "tunnel",
  silta: "bridge",
  lentoasema: "the airport",
  risteys: "junction",
  liittymä: "junction",
  kirkko: "the church",
  channel: "canal",
  // The source writes "Arctic circl".
  arctic: "Arctic",
  circl: "Circle",
};
const NO_WORDS =
  /(?<![a-zäöå])(testi|kam\d|lka\w+|kelitilanne|mast|yps|l?ramppi|puomi|boom|masto|tl|road|tunne)(?![a-zäöå])/gi;

// Finnish changes the end of a name for "to": "Kemijärvelle" is to Kemijärvi.
const ENDINGS = [
  ["mäelle", "mäki"],
  ["mäkeen", "mäki"],
  ["joelle", "joki"],
  ["vedelle", "vesi"],
  ["lahdelle", "lahti"],
  ["lahteen", "lahti"],
  ["järvelle", "järvi"],
  ["salmelle", "salmi"],
  ["niemelle", "niemi"],
  ["niemeen", "niemi"],
  ["koskelle", "koski"],
  ["kselle", "s"],
  ["kseen", "s"],
  ["uuhun", "uu"],
  ["ooseen", "oo"],
  ["lle", ""],
  ["aan", "a"],
  ["ään", "ä"],
  ["oon", "o"],
  ["öön", "ö"],
  ["uun", "u"],
  ["iin", "i"],
  ["een", "e"],
];
// The names that follow no rule, or that the source writes wrong.
const OTHER_WAYS = {
  Huittiseen: "Huittinen",
  Iihin: "Ii",
  Iisalmeen: "Iisalmi",
  Kaskisiin: "Kaskinen",
  Juntusrannalle: "Juntusranta",
  Juntusrannaan: "Juntusranta",
  Kempeleelle: "Kempele",
  Kempeleeseen: "Kempele",
  Lahteen: "Lahti",
  Kuopiooon: "Kuopio",
  Kuortaneelle: "Kuortane",
  Lentokentälle: "the airport",
  Norjaan: "Norway",
  Olkahisiin: "Olkahinen",
  "Norjan rajalle": "Norway",
  "Kautokeinoon, Norjan rajalle": "Kautokeino",
  "Kostamukseen Venäjälle": "the border",
  Mustasaareen: "Mustasaari",
  Pernioon: "Perniö",
  Polvijarvelle: "Polvijärvi",
  Puolangalle: "Puolanka",
  Rajalle: "the border",
  Savoninnaan: "Savonlinna",
  Savitaipaleelle: "Savitaipale",
  Syötteelle: "Syöte",
  Taalintehtaalle: "Taalintehdas",
  Tampereelle: "Tampere",
  Uuteenkaarlepyyhyn: "Uusikaarlepyy",
  Uusikaarlepyyhyn: "Uusikaarlepyy",
  Uuteenkaupunkiin: "Uusikaupunki",
  Vakkakuuseen: "Vakkakuusi",
  Vaalinmaalle: "Vaalimaa",
  Varkauteen: "Varkaus",
  Vesannolle: "Vesanto",
  Viitasaareen: "Viitasaari",
  Viitasaarelle: "Viitasaari",
  Pietarsaareen: "Pietarsaari",
  Virroille: "Virrat",
};

// Notes of the road office, and a name that it writes twice. "TIO-taulun seuranta" watches an information sign, and a "varareitti" is a
// second way around.
const NOTES = [
  ["Kilpisjärven TIO-taulun seuranta", "Kilpisjärvi"],
  ["Vuosaaren varareitti", "Vuosaari, detour route"],
  ["PetomäkiPetomäki", "Petomäki"],
];

function getSpot(name, town) {
  const withoutNotes = NOTES.reduce(
    (words, [note, plain]) => words.replace(note, plain),
    name.replaceAll("_", " "),
  );
  const withoutRoad = withoutNotes.replace(/^(tie|road|vt|kt|st) *\d+[, ]*/i, "");
  const parts = withoutRoad
    .replace(NO_WORDS, "")
    .replace(/\d/g, "")
    .split(/[,;.()]/);
  const spot = parts
    .map((part) =>
      part
        .replace(new RegExp(`(^| )${town}(?=[ A-ZÄÖÅ]|$)`), "")
        .replace(/ +/g, " ")
        .trim(),
    )
    .filter((part) => part !== "")
    .map((part) => part.replace(/[a-zäöå]+/gi, (word) => WORDS[word.toLowerCase()] ?? word))
    .join(", ");
  return /^(west|east|north|south)$/i.test(spot) ? "" : spot;
}

// What a view shows stands only in its Finnish name, and "Tienpinta" is the asphalt from above.
const SIGHTS = [
  [/tienpinta/i, "the road from above"],
  [/taivas$/i, "view of the sky"],
  [/tuulipussi/i, "the windsock"],
  [/quad/i, "four views in one"],
  [/revontulikamera/i, "for the northern lights"],
];

// "Maisema" is the land, and the others look at water.
const LAND = /(järvi|joki|meri)?maisema/i;
const WATERS = { järvi: "lake", joki: "river", meri: "sea" };

// "Tie 4 Lahteen" gives " towards Lahti", "Järvimaisema" gives ", view of the lake", and a name that says nothing gives "".
function nameWay(name, towns) {
  const [, sight] = SIGHTS.find(([word]) => word.test(name)) ?? [];
  if (sight) {
    return `, ${sight}`;
  }
  const land = LAND.exec(name);
  if (land) {
    return `, view of the ${WATERS[land[1]?.toLowerCase()] ?? "land"}`;
  }
  const goal = name
    .replace(/^(tie|vt|kt|st) *\d+[, _]*/i, "")
    // A ramp, a street or a bridge, or the name of the road before its goal: "Turvesuontie - Laajalahteen".
    .replace(/^(ramppi|katu|silta)[ _]|^\S+tie - /i, "")
    .split(/ [/(]/)[0]
    .trim();
  if (/itään$|länteen$/i.test(goal)) {
    return /itään$/i.test(goal) ? " to the east" : " to the west";
  }
  if (towns.has(goal)) {
    return ` towards ${goal}`;
  }
  const [end, start] = ENDINGS.find(([ending]) => goal.endsWith(ending)) ?? [];
  const place = OTHER_WAYS[goal] ?? (end && goal.slice(0, -end.length) + start);
  return place ? ` towards ${place}` : "";
}

// The two that differ most come first: 01 and 02 look along the road, one each way.
function sortViews(presets, isFresh) {
  const views = presets.filter(
    ({ id, inCollection }) => inCollection && isFresh(id) && !HEAVY_VIEWS.includes(id),
  );
  const roads = ROAD_VIEWS.flatMap((digits) => views.filter(({ id }) => id.endsWith(digits)));
  const others = views.filter((view) => !roads.includes(view));
  return [...roads, ...others];
}

function toRow({ station, view, towns }) {
  const { geometry, properties } = station;
  const { names, municipality, roadAddress } = properties;
  const [longitude, latitude] = geometry.coordinates.map((degrees) => Number(degrees.toFixed(4)));
  const spot = getSpot(names.en ?? names.fi, municipality);
  const name = view.presentationName ?? "";
  const number = /^(?:tie|vt|kt|st) *(\d+)/i.exec(name)?.[1] ?? roadAddress.roadNumber;
  const road = `road ${number}${nameWay(name, towns)}`;
  return [view.id, municipality, spot === "" ? road : `${spot}, ${road}`, latitude, longitude];
}

// Each view that is good for the list, with its station.
async function read() {
  const { features } = await askStations();
  const times = await askPictureTimes();
  const newest = Date.parse(times.dataUpdatedTime);
  const pictureTimes = new Map(
    times.stations.flatMap(({ presets }) =>
      presets.map(({ id, measuredTime }) => [id, Date.parse(measuredTime)]),
    ),
  );
  const isFresh = (view) => newest - pictureTimes.get(view) < DAY_MS;
  const stations = [];
  for (const { id } of features) {
    stations.push(await askStation(id));
  }
  const towns = new Set(stations.map(({ properties }) => properties.municipality));
  return stations
    .filter(({ id }) => !BROKEN_STATIONS.includes(id))
    .flatMap((station) =>
      sortViews(station.properties.presets, isFresh).map((view) => ({ station, view, towns })),
    );
}

export default {
  read,
  toRow,
  inTheApp: JSON.parse(await fs.readFile(IN_THE_APP, "utf8")),
};
