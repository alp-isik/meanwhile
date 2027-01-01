// src/cameras/roads/webcams-of-poland.json: the pictures of WebCamera.pl: beaches, ski slopes and market squares. Churches, pools and rinks stay out.
// The folder holds index.json, see camera-index.js.
import source from "./camera-index.js";

// The index puts the storks of Pasłęk 290 km away, near Kościan. The page of the camera and its owner, the town, say Pasłęk.
const PLACES = { paslek: { latitude: 54.06, longitude: 19.66 } };

export default {
  ...source,
  toRow: (camera) => source.toRow({ ...camera, ...PLACES[camera.id] }),
};
