// src/cameras/roads/tennessee.json: the road cameras of the Tennessee Department of Transportation, for who looks up their own town.
//
// Its site refuses scripts, so nothing here asks it: nobody looked at all of them, and they show only in the browser of a visitor.
// list.json: https://services7.arcgis.com/33Tmvrm3G2UZLFK9/arcgis/rest/services/RoadwayCameras_a4e32ebee5cf40e2b098d810a63fb5eb/
//   FeatureServer/0/query?where=1%3D1&outFields=*&outSR=4326&f=json, only the array of its features
import { readList } from "../road-pictures.js";
import { toVideoRow } from "./american-videos.js";

const VIDEO =
  /^https:\/\/mcleansfs(\d)\.us-east-1\.skyvdn\.com:443\/rtplive\/(\w+)\/playlist\.m3u8$/;

// "I-40 EB e/o Elm Hill Pike (MM 212.48) (R3-001_": the number of the office at the end.
const nameCamera = ({ title, route }) =>
  (title && title !== "null" ? title : (route ?? ""))
    .replace(/ ?\(?R\d[-_]\w+\)?/g, "")
    .replace(/ ?\((?:Antioch|Brentwood|Hermitage|\(no effective MM\))\)/, "")
    .replace("Boulavard", "Boulevard");

export default {
  read: async (folder) =>
    (await readList(folder, "list.json"))
      .filter(
        ({ attributes }) => attributes.active === "True" && VIDEO.test(attributes.httpsVideoUrl),
      )
      .map(({ attributes }) => {
        const [, server, id] = VIDEO.exec(attributes.httpsVideoUrl);
        return {
          id,
          video: `${server}/${id}`,
          name: nameCamera(attributes),
          latitude: attributes.location__coordinates__lat,
          longitude: attributes.location__coordinates__lng,
        };
      })
      // A camera on a truck has no place.
      .filter(({ name, latitude }) => name && latitude && name !== "null"),
  toRow: (camera) => [...toVideoRow(camera, "Tennessee"), camera.video],
};
