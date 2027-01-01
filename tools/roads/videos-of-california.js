// src/cameras/roads/videos-of-california.json: the road cameras of California (Caltrans, public domain) that have a live video and no
// picture, or only a notice as their picture, for who looks up their own town. california.json has the others.
//
// d1.json to d12.json: the lists of california.js.
// live.json: which ones play and show a road, as { id: true }, from tools/check-leads.js. Most give a 404 or play only "No video". In
// Los Angeles, San Diego and Fresno none of 25 each answered.
import california from "./california.js";
import { readList } from "../road-pictures.js";

const toRow = ({ video, ...camera }) => {
  const [, ...row] = california.toRow({ ...camera, video: null });
  return [video, ...row];
};

export default {
  async read(folder) {
    const live = await readList(folder, "live.json");
    return (await california.read(folder)).filter(({ video }) => live[video]);
  },
  toRow,
};
