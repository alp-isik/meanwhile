// src/cameras/roads/new-york.json: the live videos of the New York State Department of Transportation, for who looks up their own town.
//
// list.json: see american-videos.js.
// videos.json: which ones are live. The first run writes addresses.json, and says how to make it.
import { getRoadPictures } from "../../src/cameras/roads/roads.js";
import { readLiveVideos } from "../road-pictures.js";
import { readVideosOf, toVideoRow } from "./american-videos.js";

const VIDEO = /^https:\/\/s(\d+)\.nysdot\.skyvdn\.com:443\/rtplive\/(\w+)\/playlist\.m3u8$/;

export default {
  async read(folder) {
    const cameras = await readVideosOf(folder, VIDEO);
    const addresses = cameras.map(({ id }) => [id, getRoadPictures("new-york", [id]).video]);
    const live = await readLiveVideos(folder, Object.fromEntries(addresses));
    return cameras.filter(({ id }) => live[id]);
  },
  toRow: (camera) => toVideoRow(camera, "New York State"),
};
