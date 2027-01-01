// src/cameras/roads/wisconsin.json: the live videos of the Wisconsin Department of Transportation, for who looks up their own town.
//
// Its site refuses scripts, so nothing here asks it: nobody looked at all of them, and they play only in the browser of a visitor.
// list.json: see american-videos.js.
import { readVideosOf, toVideoRow } from "./american-videos.js";

const VIDEO = /^https:\/\/cctv(\d)\.dot\.wi\.gov:443\/rtplive\/([\w-]+)\/playlist\.m3u8$/;

export default {
  read: (folder) => readVideosOf(folder, VIDEO),
  toRow: (camera) => toVideoRow(camera, "Wisconsin"),
};
