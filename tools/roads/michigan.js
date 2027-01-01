// src/cameras/roads/michigan.json: the road cameras of the Michigan Department of Transportation, for who looks up their own town.
//
// Its site refuses scripts, so nothing here asks it: nobody looked at all of them, and they show only in the browser of a visitor.
// list.json, by the department itself: https://services2.arcgis.com/67lKNkQ2TO1I3lhR/arcgis/rest/services/MiDrive%20Cameras/FeatureServer/0/
//   query?where=1%3D1&outFields=*&outSR=4326&f=json, only the array of its features
import { readList } from "../road-pictures.js";
import { toVideoRow } from "./american-videos.js";

const PICTURE = /^https:\/\/micamerasimages\.net\/thumbs\/(\w+)\.flv\.jpg/;

export default {
  read: async (folder) =>
    (await readList(folder, "list.json"))
      .map(({ attributes: { Image, Route, Location, Lat, Lon } }) => ({
        id: PICTURE.exec(Image)?.[1],
        name: `${Route} @ ${Location.replace(/^ ?@ ?/, "")}`,
        latitude: Lat,
        longitude: Lon,
      }))
      // Some have no place.
      .filter(({ id, latitude }) => id && latitude),
  toRow: (camera) => toVideoRow(camera, "Michigan"),
};
