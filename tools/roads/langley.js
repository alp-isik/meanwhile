// src/cameras/roads/langley.json: the traffic cameras of the Township of Langley in British Columbia (Open Government License - Township
// of Langley), for who looks up their own street.
//
// list.json: https://services5.arcgis.com/frpHL0Fv8koQRVWY/arcgis/rest/services/TrafficCamerasTourPnts3/FeatureServer/0/query
//   ?where=1%3D1&outFields=*&outSR=4326&f=geojson, the list behind the map of https://www.tol.ca/services/traffic-cameras
import { readList } from "../road-pictures.js";

const DAY_MS = 24 * 3600 * 1000;

export default {
  read: async (folder) => (await readList(folder, "list.json")).features,
  // Some stand still since days.
  pickCameras: (cameras) => {
    const newest = Math.max(...cameras.map(({ properties }) => properties.PhotoDate));
    return cameras.filter(({ properties }) => newest - properties.PhotoDate < DAY_MS);
  },
  toRow: ({ properties }) => {
    // "<b>204 St  &amp;  64 Ave  </b>  <br> <font size="2"> <i>(Looking West)</i></font>"
    const [, first, second, side] = /^(.+?) & (.+?) \(Looking (\w+)\)/.exec(
      properties.name
        .replace(/<[^>]*>/g, " ")
        .replace("&amp;", "&")
        .replace(/\s+/g, " ")
        .trim(),
    );
    const spot = `${first} at ${second}, looking ${side.toLowerCase()}`
      .replace(/\bSt\b/g, "Street")
      .replace(/\bDr\b/g, "Drive")
      .replace(/\bAve\b/g, "Avenue");
    return [
      properties.cameraHyperlink.replace(/\.jpg$/, ""),
      "Langley",
      spot,
      Number(properties.lat.toFixed(4)),
      Number(properties.long.toFixed(4)),
    ];
  },
};
