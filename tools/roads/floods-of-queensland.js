// src/cameras/roads/floods-of-queensland.json: the cameras that councils of Queensland, and Bellingen in New South Wales, keep at bridges and
// creeks that flood, for who looks up their own town.
//
// index.json: the cameras as { id, file, name, town, latitude, longitude }, from two open lists on ArcGIS:
//   "QLD Flood Cameras": https://www.arcgis.com/home/item.html?id=586b27c10999490eb4314fecfe322612
//   "Flood Camera Network" of Bellingen: https://www.arcgis.com/home/item.html?id=8d205857b0ba47dea0371a80032d9101
// Most pictures stand on a server with a number and a name: "1386" and file "Bridge Deck". The others have the name of their server in the id,
// see getFloodPictures() in sources/oceania.js.
// Out: pictures older than a day or over 2 MB, the ones of the road office (queensland.json), and addresses with a password or a key.
import { readList } from "../road-pictures.js";

export default {
  read: (folder) => readList(folder, "index.json"),
  toRow: ({ id, file, name, town, latitude, longitude }) => [
    id,
    town,
    name,
    latitude,
    longitude,
    ...(file ? [file] : []),
  ],
};
