// src/cameras/roads/ontario.json: the highway cameras of Ontario (Open Government Licence - Ontario), for who looks up their own town.
//
// list.json: https://services.arcgis.com/wjcPoefzjpzCgffS/arcgis/rest/services/Ontario_511/FeatureServer/2/query
//   ?where=1%3D1&outFields=*&outSR=4326&f=json, the open copy of the list of Ontario 511
// still.json: the ids of the cameras that still showed an old date at a second look, such as all of the roads of Ottawa in December 2026.
import { readList } from "../road-pictures.js";
import { nameTown } from "../road-rows.js";

// "Image Unavailable" and "Camera view currently not available" always have the same size.
const CARD_BYTES = new Set([20955, 30135, 50046]);
// A pole right in front, or a lens that sees nothing but a blur.
const BAD_VIEWS = ["630", "1172"];

// The city of Toronto owns these roads and has a list of its own (toronto.js), with the same cameras under other numbers.
const ROADS_OF_THE_CITY = /^(Gardiner Expressway|Lake Shore Boulevard|Don Valley Parkway)/;

function toRow({ Id, Location, Roadway, Latitude, Longitude }) {
  const [latitude, longitude] = [Latitude, Longitude].map((degrees) =>
    Number(Number(degrees).toFixed(4)),
  );
  const spot = (Location || Roadway).replace(/\s+/g, " ").trim();
  return [Id, nameTown({ latitude, longitude }) ?? nameAfter(spot), spot, latitude, longitude];
}

// "Highway 11 near Marten River" gives "Marten River", for a place that no list of towns holds.
const nameAfter = (spot) => /.*(?:\bat|\bnear|@) (.+)$/i.exec(spot)?.[1] ?? "Ontario";

async function read(folder) {
  const { features } = await readList(folder, "list.json");
  const still = new Set(await readList(folder, "still.json"));
  return features.map(({ attributes }) => ({ ...attributes, isStill: still.has(attributes.Id) }));
}

export default {
  read,
  pickCameras: (cameras) => cameras.filter(({ Roadway }) => !ROADS_OF_THE_CITY.test(Roadway)),
  getId: ({ Id }) => Id,
  getAddress: ({ Url }) => Url,
  isCard: ({ bytes }) => CARD_BYTES.has(bytes),
  pickViews: (cameras) => cameras.filter(({ Id, isStill }) => !isStill && !BAD_VIEWS.includes(Id)),
  toRow,
};
