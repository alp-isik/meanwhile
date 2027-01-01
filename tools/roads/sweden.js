// src/cameras/roads/sweden.json: the traffic cameras of the Swedish Transport Administration around Stockholm and Gothenburg, and in the south
// from Malmö to the bridge of Öland. Its own list of the whole country needs a key, so the open index Argus names the ones in the south.
//
// stockholm.json: https://trafiken.nu/api/trafficcameras/action/getbyarea?camerapage=11
// goteborg.json:  https://trafiken.nu/api/trafficcameras/action/getbyarea?camerapage=923
// index.json:     the cameras "opencctv_trafikverket" of Argus with "TrafficFlowCamera" in their address, as { name, latitude, longitude, address }.
//                 The ones with "RoadConditionCamera" are not there (404).
import { readList } from "../road-pictures.js";
import { nameTown } from "../road-rows.js";

// "En aktuell bild saknas": a picture of today is missing.
const CARD_BYTES = 15_670;
// The same picture as the camera with the number before it, or the one before that.
const TWICE = new Set([
  "39636027",
  "39636033",
  "39636036",
  "39636061",
  "39636197",
  "39636199",
  "39636209",
  "39636229",
  "39637996",
  "39638013",
]);

// Black or grey by day.
const BAD_VIEWS = new Set(["39626441", "39638048"]);

const getId = ({ imageUrl }) => /TrafficFlowCamera_(\d+)\.jpg/.exec(imageUrl)[1];

// "Väg 158" and "1145" are roads by their number, the others have a name: "E4 Uppsalavägen", "Södermalm".
const nameRoad = (road) => road.replace(/^(?:Väg )?(\d+)$/, "road $1");

// "Trafikplats Karlberg" is a junction of a motorway, and "VMS Hagby" a sign over the road: its name is the last part.
const nameSpot = (name) =>
  name
    .replace(/^(?:Trafikp(?:lats|alts)|VMS) /, "")
    .replace(/\s+/g, " ")
    .trim();

// A camera of Argus in the form of the other two lists. It names no road.
const fromIndex = ({ name, latitude, longitude, address }) => ({
  name,
  road: null,
  imageUrl: address,
  wgs84Position: { coordinates: [longitude, latitude] },
});

const getRoad = (road) => (road === null ? "" : `${nameRoad(road)}, `);

function toRow(camera) {
  const [longitude, latitude] = camera.wgs84Position.coordinates.map((degrees) =>
    Number(degrees.toFixed(4)),
  );
  // Far from a town the junction or the tunnel gives its name: "Gerumstunneln".
  const town = nameTown({ latitude, longitude }) ?? nameSpot(camera.name).split(" ")[0];
  const spot = getRoad(camera.road) + nameSpot(camera.name);
  return [getId(camera), town, spot, latitude, longitude];
}

export default {
  async read(folder) {
    const lists = ["stockholm.json", "goteborg.json"].map((file) => readList(folder, file));
    const index = await readList(folder, "index.json");
    return [...(await Promise.all(lists)).flat(), ...index.map(fromIndex)];
  },
  isNight: true,
  isCard: ({ bytes }) => bytes === CARD_BYTES,
  pickViews: (cameras) =>
    cameras.filter((camera) => !TWICE.has(getId(camera)) && !BAD_VIEWS.has(getId(camera))),
  getId,
  getAddress: ({ imageUrl }) => imageUrl.split("?")[0],
  toRow,
};
