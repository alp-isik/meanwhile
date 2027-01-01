// src/cameras/roads/oulu.json: the traffic cameras of the City of Oulu in Finland (CC BY 4.0), for who looks up their own street.
//
// list.json: the answer of https://api.oulunliikenne.fi/proxy/graphql to a POST with
//   {"query":"query GetAllCameras { cameras { cameraId name lat lon presets { presetId presentationName imageUrl measuredTime } } }"}
import { readList } from "../road-pictures.js";

// The list also names the cameras of the road office of Finland, which have a list of their own.
const PICTURE = /^https:\/\/d2gakb5f3pwfh0\.cloudfront\.net\/images\/cameras\/(CT\d+\/P\d+)\.jpg$/;
const DAY_MS = 24 * 3600 * 1000;

export default {
  read: async (folder) => {
    const { data } = await readList(folder, "list.json");
    return data.cameras.flatMap(({ name, lat, lon, presets }) =>
      presets
        .filter(({ imageUrl }) => PICTURE.test(imageUrl))
        .map((view) => ({ ...view, name, lat, lon })),
    );
  },
  // Half of the views stand still since years.
  pickCameras: (cameras) => {
    const newest = Math.max(...cameras.map(({ measuredTime }) => Date.parse(measuredTime)));
    return cameras.filter(({ measuredTime }) => newest - Date.parse(measuredTime) < DAY_MS);
  },
  toRow: ({ imageUrl, name, presentationName, lat, lon }) => {
    // "Alikulku" is the underpass, and "Keskusta" the center. A bridge has a view with its own name.
    const view = presentationName
      .replace("Alikulku", "the underpass")
      .replace("Keskusta", "to the center");
    const spot = name.replace("-", " at ");
    return [
      PICTURE.exec(imageUrl)[1],
      "Oulu",
      spot === view ? spot : `${spot}, ${view}`,
      Number(lat.toFixed(4)),
      Number(lon.toFixed(4)),
    ];
  },
};
