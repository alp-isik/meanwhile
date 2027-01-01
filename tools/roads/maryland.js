// src/cameras/roads/maryland.json: the live videos of the Maryland Department of Transportation, for who looks up their own town.
//
// Its site refuses scripts, so nothing here asks it: nobody looked at all of them, and they play only in the browser of a visitor.
// list.json: https://services6.arcgis.com/ScyqVZ3lUUihZ0ky/arcgis/rest/services/Traffic_Cameras/FeatureServer/0/query
//   ?where=1%3D1&outFields=*&outSR=4326&f=json, only the array of its features
import { readList } from "../road-pictures.js";
import { toVideoRow } from "./american-videos.js";

const VIDEO = /^https:\/\/strmr(\d)\.sha\.maryland\.gov\/rtplive\/(\w+)\/playlist\.m3u8$/;

// "C-500.2A US 50 WB" and "I-70 (C046)": the numbers of the office.
const dropNumbers = (text) =>
  text.replace(/^C-[\w.]+ /, "").replace(/ ?\((?:C|CAM ?)\w+\)|,? ?\(?CAM \d+\)?$/gi, "");

export default {
  read: async (folder) =>
    (await readList(folder, "list.json"))
      .map(({ attributes: { hlsurl, location, Latitude, Longitude } }) => ({
        id: VIDEO.exec(hlsurl)?.slice(1).join("/"),
        name: dropNumbers(location.trim()),
        latitude: Latitude,
        longitude: Longitude,
      }))
      .filter(({ id }) => id),
  toRow: (camera) => toVideoRow(camera, "Maryland"),
};
