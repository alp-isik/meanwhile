// The leads of a file, and what tells without any question to a server that one of them stays out.
//
// A lead: { id, source, country, kind, name, latitude, longitude, address }. The file holds rows in this order without the id, which is
// then the number of the row, or objects with these names, or { id: address } as the lists of the roads write it.

const FIELDS = ["source", "country", "kind", "name", "latitude", "longitude", "address"];

export function readLeads(file) {
  if (!Array.isArray(file)) {
    return Object.entries(file).map(([id, address]) => ({ id, address }));
  }
  return file.map((row, i) => ({
    id: String(i),
    ...(Array.isArray(row)
      ? Object.fromEntries(FIELDS.map((field, at) => [field, row[at]]))
      : { ...row, id: String(row.id ?? i) }),
  }));
}

export const isVideo = ({ kind, address }) => kind === "m3u8" || /\.m3u8\b/i.test(address);
const isPicture = ({ kind }) => kind === undefined || kind.startsWith("image");

const IP_ADDRESS = /^(?:\d+\.\d+\.\d+\.\d+|\[.*\])$/;
// A name of a user, a password, a token or a signature: a part of the address that opens a lock, or that is old tomorrow.
const LOCK_WORDS =
  /^(?:.*token.*|.*signature|x-amz-.*|(?:api|access|app)?_?-?key|sig|auth.*|hdn(?:ts|ea)|jwt|sid|session.*|usr|user(?:name)?|loginuse|login|pwd|pass(?:word|wd)?|loginpas|expires?|policy)$/i;
const LOCK_IN_PATH = /\/eyJ[\w-]{10,}|\/[^/]*(?:token|signature)=/i;

export function findBadAddress(address) {
  const url = URL.parse(address);
  if (url === null) {
    return "no whole address";
  }
  if (url.protocol !== "https:") {
    return "not https";
  }
  if (IP_ADDRESS.test(url.hostname)) {
    return "a bare IP address";
  }
  const hasLock = [...url.searchParams.keys()].some((name) => LOCK_WORDS.test(name));
  return url.username || hasLock || LOCK_IN_PATH.test(url.pathname)
    ? "a lock in the address"
    : null;
}

// Names that can hurt a person, in the languages that the leads come in.
const NAMES_OUT = {
  "a school or a place for small children":
    /kindergart|kindergård|barnehage|barneskole|förskola|preschool|pre-school|daycare|day care|nursery school|elementary|primary school|grundschule|\bkita\b|école (?:primaire|maternelle|élémentaire)|\bcrèche|scuola (?:primaria|materna|elementare|dell'infanzia)|escuela (?:primaria|infantil)|jardín (?:infantil|de infantes)|guardería|escola (?:primária|infantil)|przedszkole|小学校|幼稚園|保育園|國小|国小|小學|小学|幼兒園|幼儿园|초등학교|유치원|어린이집/iu,
  "a playground":
    /playground|spielplatz|lekeplass|lekplats|legeplads|aire de jeux|parco giochi|parque infantil|plac zabaw|speeltuin|놀이터/iu,
  "a home":
    /\b(?:home|homes|backyard|back yard|living room|bedroom|my (?:house|garden|yard|street)|private (?:house|home|garden)|nursing|altersheim|pflegeheim|seniorenheim|mein garten|unser garten)\b(?! depot)/iu,
  "a pool":
    /(?<!car )(?<!\p{L})pools?(?!\p{L})(?! lane)|swimming|schwimmbad|freibad|hallenbad|piscin[ae]|svømmehall|zwembad|水泳|プール|수영장/iu,
};

export function findBadName(name = "") {
  const [reason] = Object.entries(NAMES_OUT).find(([, words]) => words.test(name)) ?? [null];
  return reason && `the name says ${reason}`;
}

const hasPlace = ({ latitude, longitude }) =>
  Number.isFinite(latitude) && Number.isFinite(longitude);
const getHost = ({ address }) => URL.parse(address)?.host;
const toPoint = ({ latitude, longitude }) => `${latitude.toFixed(4)},${longitude.toFixed(4)}`;

// About 3 m: no real row of cameras stands so evenly.
const SAME_STEP = 0.00003;
const LEAST_IN_LINE = 5;

const isInMiddle = ([a, b, c]) =>
  ["latitude", "longitude"].every((side) => Math.abs(a[side] + c[side] - 2 * b[side]) < SAME_STEP);

// The places that somebody made up: many of one server at one point, or in even steps on a line, one after the other in the file.
function findMadeUpPlaces(leads, mostOnAPoint) {
  const problems = new Map();
  for (const ofHost of Map.groupBy(leads.filter(hasPlace), getHost).values()) {
    const points = [...Map.groupBy(ofHost, toPoint).values()];
    for (const group of points.filter(({ length }) => length > mostOnAPoint)) {
      group.forEach(({ id }) => problems.set(id, "many leads at one point"));
    }
    const firsts = points.map(([first]) => first);
    let start = 0;
    for (let i = 2; i <= firsts.length; i++) {
      if (i < firsts.length && isInMiddle(firsts.slice(i - 2, i + 1))) {
        continue;
      }
      if (i - start >= LEAST_IN_LINE) {
        points
          .slice(start, i)
          .flat()
          .forEach(({ id }) => problems.set(id, "places in even steps on a line"));
      }
      start = i - 1;
    }
  }
  return problems;
}

// The part of an address that only makes the browser load it again.
const TIME_WORDS = /^(?:_|t|ts|time|timestamp|r|rand|random|refresh|nocache|cb|cache)$/i;
function toPlainAddress(address) {
  const url = URL.parse(address);
  if (url === null) {
    return address;
  }
  [...url.searchParams.keys()]
    .filter((name) => TIME_WORDS.test(name))
    .forEach((name) => url.searchParams.delete(name));
  return `${url.host}${url.pathname}${url.search}`;
}

const METERS_IN_DEGREE = 111320;
const CELL = 0.05;
const toCell = (degrees) => Math.floor(degrees / CELL);

// Gives a question: how many meters is the nearest of ours from here, and which one is it? null when none is in reach.
function makeNearest(ours, meters) {
  const cells = Map.groupBy(
    ours.filter(hasPlace),
    ({ latitude, longitude }) => `${toCell(latitude)},${toCell(longitude)}`,
  );
  return ({ latitude, longitude }) => {
    const wide = Math.cos((latitude * Math.PI) / 180);
    const reach = meters / METERS_IN_DEGREE;
    const reachWide = reach / Math.max(wide, 0.01);
    let nearest = null;
    for (let y = toCell(latitude - reach); y <= toCell(latitude + reach); y++) {
      for (let x = toCell(longitude - reachWide); x <= toCell(longitude + reachWide); x++) {
        for (const one of cells.get(`${y},${x}`) ?? []) {
          const far =
            METERS_IN_DEGREE *
            Math.hypot(one.latitude - latitude, (one.longitude - longitude) * wide);
          if (far <= meters && (nearest === null || far < nearest.far)) {
            nearest = { id: one.id, far };
          }
        }
      }
    }
    return nearest;
  };
}

// ours: the cameras of the app. Gives a Map with the reason of each lead that needs no question: { verdict, reason, note }.
export function checkWithoutQuestions(leads, ours, { near, mostOnAPoint }) {
  const ourAddresses = new Map(
    ours.flatMap(({ id, fullPicture, smallPicture, video }) =>
      [fullPicture, smallPicture, video].filter(Boolean).map((one) => [toPlainAddress(one), id]),
    ),
  );
  const findNearest = makeNearest(ours, near);
  const madeUp = findMadeUpPlaces(leads, mostOnAPoint);
  const seen = new Map();
  const judge = (lead) => {
    const plain = toPlainAddress(lead.address);
    const first = seen.get(plain);
    seen.set(plain, first ?? lead.id);
    const bad = findBadAddress(lead.address);
    if (bad) {
      return { reason: bad };
    }
    if (first !== undefined) {
      return { reason: "twice in the leads", note: `the same address as ${first}` };
    }
    if (ourAddresses.has(plain)) {
      return { reason: "ours already", note: ourAddresses.get(plain) };
    }
    const nearest = hasPlace(lead) ? findNearest(lead) : null;
    if (nearest) {
      return {
        reason: "one of ours stands there",
        note: `${nearest.id}, ${Math.round(nearest.far)} m`,
      };
    }
    const place = madeUp.get(lead.id) ?? findBadName(lead.name);
    if (place) {
      return { reason: place };
    }
    return isVideo(lead) || isPicture(lead)
      ? null
      : { verdict: "by hand", reason: `no picture and no m3u8 (${lead.kind})` };
  };
  return new Map(
    leads.flatMap((lead) => {
      const found = judge(lead);
      return found ? [[lead.id, { verdict: "out", ...found }]] : [];
    }),
  );
}
