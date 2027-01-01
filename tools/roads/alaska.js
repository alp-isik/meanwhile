// src/cameras/roads/alaska.json: the road cameras of the Alaska Department of Transportation, for who looks up their own town.
//
// list.json, the copy of its list by the Matanuska-Susitna Borough. Most of its numbers are old, and give only a notice:
//   https://services.arcgis.com/fX5IGselyy1TirdY/arcgis/rest/services/511_Cameras/FeatureServer/0/query
//   ?where=1%3D1&outFields=*&outSR=4326&f=geojson&resultRecordCount=2000
// list.kml: the ones with newer numbers, see american-pictures.js.
import { readList } from "../road-pictures.js";
import { nameTown, toPlainWords } from "../road-rows.js";
import { readPicturesOf } from "./american-pictures.js";

const NEW_PICTURE = /^https:\/\/511\.alaska\.gov\/map\/Cctv\/(\d+)$/;

// "No live camera feed at this time".
const CARD_WIDTH = 540;
// They stand still since months: the date in the picture is old, or it has no snow.
const STANDS_STILL = ["00uo4mj5wne--1", "ni3xljjihcx--1", "oq0qklzzaxq--1", "ypazqog3blc--1"];

// The same pictures under a newer number, and a lens that sees only its own box (366).
const LEFT_OUT = "79 80 110 323 425 428 433 436 437 440 444 366".split(" ");

// "Seward Highway @ Portage Glacier Road MP 78.9" gives "Seward Highway at Portage Glacier Road, mile 79".
const nameSpot = (text) =>
  toPlainWords(text.replace(/ ?& ?/g, " and ").replace(/\bHwy\b/g, "Highway"))
    .replace(/ at MP ([\d.]+)$/, (all, mile) => `, mile ${Math.round(mile)}`)
    .replace(/ MP ([\d.]+)$/, (all, mile) => `, mile ${Math.round(mile)}`);

function toRow({ geometry, properties }) {
  const [longitude, latitude] = geometry.coordinates.map((degrees) => Number(degrees.toFixed(4)));
  const town = nameTown({ latitude, longitude }) ?? "Alaska";
  return [properties.Id, town, nameSpot(properties.Name), latitude, longitude];
}

// In the form of the first list.
const toFeature = ({ id, name, latitude, longitude }) => ({
  geometry: { coordinates: [longitude, latitude] },
  properties: { Id: id, Name: name, Url: `https://511.alaska.gov/map/Cctv/${id}` },
});

export default {
  async read(folder) {
    const { features } = await readList(folder, "list.json");
    const newer = await readPicturesOf(folder, NEW_PICTURE);
    return [
      ...features.filter(({ properties }) => properties.Status === "Enabled"),
      ...newer.map(toFeature),
    ];
  },
  pickCameras: (cameras) =>
    cameras.filter(({ properties }) => ![...STANDS_STILL, ...LEFT_OUT].includes(properties.Id)),
  isCard: ({ width }) => width === CARD_WIDTH,
  getId: ({ properties }) => properties.Id,
  getAddress: ({ properties }) => properties.Url,
  toRow,
};
