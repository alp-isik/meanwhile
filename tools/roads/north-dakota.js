// src/cameras/roads/north-dakota.json: the road cameras of the North Dakota Department of Transportation, for who looks up their own
// town. No license is written, see docs/decisions.md.
//
// list.json: https://travelfiles.dot.nd.gov/geojson/cameras/cameras.json, the list of the map on https://travel.dot.nd.gov
import { readList } from "../road-pictures.js";
import { toPlainWords } from "../road-rows.js";

const PICTURES = "https://www.dot.nd.gov/travel-info/cameras/";
// The view of a station down on the asphalt.
const PAVEMENT = /pave?ment/i;
const CARD_WIDTH = 640;

// A town of many cameras has the street in its name: "Fargo 19th Ave", "Mandan@Collins Ave", "Killdeer West".
const TOWN_AND_STREET =
  /^(West Fargo|Fargo|Mandan|Bismarck|Grand Forks|Jamestown|Dickinson|Gladstone|Killdeer|Keene|Fairview|Minot|Drayton|Trotters)[ @]+(.+)$/;
// The ways of a road have their own camera. What it looks at says more.
const WAYS = /^((North|East|South|West) ?bound|[NESW]B(\/[NESW]B)?|North|West|ESS)$/i;
const WAYS_IN_WORDS = { eb: "east", wb: "west", southbound: "south" };
const COMPASS = /^(north|south|(north|south)?(east|west))$/;
// Bridges, rest areas and the border, by the town next to them.
const PLACES = {
  Capital: ["Bismarck", "the Capitol"],
  "Apple Creek Rest Area": ["Bismarck", "Apple Creek"],
  "Camp Grafton": ["Devils Lake", "Camp Grafton"],
  "Crary Rest Area": ["Crary", "rest area"],
  "Four Bears Bridge": ["New Town", "Four Bears Bridge"],
  "Hailstone Rest Area": ["New Salem", "Hailstone Creek"],
  "Lehigh Separation": ["Dickinson", "Lehigh"],
  "Long X Bridge": ["Watford City", "Long X Bridge"],
  "Oriska Rest Area": ["Oriska", "rest area"],
  "Pembina Port of Entry NB": ["Pembina", "at the border of Canada"],
  "Pembina Port of Entry SB": ["Pembina", "at the border of Canada"],
  "SD State Line NB": ["Hankinson", "at the border of South Dakota"],
  "SD State Line SB": ["Hankinson", "at the border of South Dakota"],
};

function nameTownAndStreet(text) {
  const name = text.trim();
  const [, town = name, street = ""] = TOWN_AND_STREET.exec(name) ?? [];
  return PLACES[name] ?? [town, WAYS.test(street) ? "" : street.replace(/ [NESW]B$/, "")];
}

const getId = ({ address }) => address.replace(PICTURES, "").replace(/\.jpg$/i, "");

// "Ray - West (US 2 MP 51.3) - NDDOT" gives "US 2, mile 51, looking west".
function nameSpot({ text, direction, highway }, street) {
  const [, kind, number, mile] = /([A-Z]+)[ -]?(\d+\w?) MP ([\d.]+)/.exec(text) ?? [];
  const road = kind ? `${kind} ${number}` : highway;
  // Few have the pavement as their direction by mistake, or none.
  const looking = PAVEMENT.test(direction ?? "pavement") ? /- *(\w+)/.exec(text)?.[1] : direction;
  const way = WAYS_IN_WORDS[looking?.toLowerCase()] ?? looking?.toLowerCase();
  const view = COMPASS.test(way) ? `looking ${way}` : "the road from above";
  return [
    road?.replace(/^I /, "I-"),
    mile && `mile ${Math.round(mile)}`,
    toPlainWords(street),
    view,
  ]
    .filter(Boolean)
    .join(", ");
}

function toRow(camera) {
  const { text, latitude, longitude } = camera;
  const [town, street] = nameTownAndStreet(text.split(/ ?- ?/)[0]);
  return [getId(camera), town, nameSpot(camera, street), latitude, longitude];
}

export default {
  async read(folder) {
    const { features } = await readList(folder, "list.json");
    return features.flatMap(({ geometry, properties }) => {
      const [longitude, latitude] = geometry.coordinates.map((degrees) =>
        Number(degrees.toFixed(4)),
      );
      return properties.Cameras.map((camera) => ({
        text: camera.Description,
        direction: camera.Direction,
        highway: properties.Highways[0]?.HwyDesc,
        address: camera.FullPath.trim(),
        latitude,
        longitude,
      }));
    });
  },
  pickCameras: (cameras) => cameras.filter(({ address }) => address.startsWith(PICTURES)),
  // "Image Not Available".
  isCard: ({ width }) => width === CARD_WIDTH,
  getId,
  getAddress: ({ address }) => encodeURI(address),
  toRow,
};
