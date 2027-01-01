// src/cameras/roads/tyrol.json: the cameras along the state roads and passes of Tyrol, that the road office of Bavaria shows too. The
// server of Tyrol itself closes its pictures for scripts. list.json: see bavarian-list.js.
import { nameTown } from "../road-rows.js";
import { getAddress, readBavarianList, toPlace, translate } from "./bavarian-list.js";

// The notice with a traffic cone: out of order.
const CARD_BYTES = 44634;
const START = "asfinag/";
const OF_TYROL = "asfinag/LT_";

const getId = ({ url }) => url.slice(START.length);

// "Fernpass Rchtg. Nassereith" gives ["Fernpass", "looking to Nassereith"]. In a few the way stands only in the direction, and there it
// is written twice: "Rchtg. FernpassFernpass".
function readView({ route, direction }) {
  const [place, way = direction.replace(/^.*Rchtg\. /, "").replace(/^(.+)\1$/, "$1")] = route.split(
    / ?(?:Rchtg\.|Blickrichtung) ?/,
  );
  return [translate(place), way && `looking to ${translate(way)}`].filter(Boolean);
}

function toRow(camera) {
  const { latitude, longitude } = toPlace(camera);
  const [road] = camera.road.split(" ");
  const view = readView(camera);
  const spot = [road, camera.location.replace(",", "."), ...view].join(", ");
  // High up in the valleys no town is near.
  const name = nameTown({ latitude, longitude }) ?? view[0];
  return [getId(camera), name, spot, latitude, longitude];
}

export default {
  read: readBavarianList,
  pickCameras: (cameras) => cameras.filter(({ url }) => url.startsWith(OF_TYROL)),
  isNight: true,
  isCard: ({ bytes }) => bytes === CARD_BYTES,
  getId,
  getAddress,
  toRow,
};
