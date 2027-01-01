// src/cameras/roads/husavik.json: the harbor of Húsavík in the north of Iceland, from above the town. The two cameras of the municipality
// are only live videos.
//
// They have no list: both stand on https://vefmyndavel.nordurthing.is/, the camera page of the municipality.
import { getRoadPictures } from "../../src/cameras/roads/roads.js";
import { readLiveVideos } from "../road-pictures.js";

// The page names no degrees. These are of the town hall, Ketilsbraut 7, and what both videos show fits: the harbor lies below, to the west.
const TOWN_HALL = [66.0471, -17.3415];
const VIEWS = {
  camera1: "Harbor, looking northwest",
  camera2: "Harbor, looking southwest",
};

export default {
  async read(folder) {
    const addresses = Object.keys(VIEWS).map((id) => [id, getRoadPictures("husavik", [id]).video]);
    const live = await readLiveVideos(folder, Object.fromEntries(addresses));
    return Object.keys(VIEWS).filter((id) => live[id]);
  },
  toRow: (id) => [id, "Húsavík", VIEWS[id], ...TOWN_HALL],
};
