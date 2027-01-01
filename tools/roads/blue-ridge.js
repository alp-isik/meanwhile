// src/cameras/roads/blue-ridge.json: the live videos of mountains, ski slopes, lakes and small towns in the Blue Ridge and the Appalachian
// Mountains, by ResortCams.
//
// index.json: its cameras in the open index Argus (https://github.com/GoSlowPoke168/Argus, MIT), as { id, name, latitude, longitude }, with
// the part of the address after "live/" as the number. robots.txt closes the camera pages of the owner, so nothing here reads them.
import { getRoadPictures } from "../../src/cameras/roads/roads.js";
import { readList, readLiveVideos } from "../road-pictures.js";
import { nameTown } from "../road-rows.js";

// An ice rink, a hill where children sled, the garden of an office, and schools.
const LEFT_OUT = /Ice Rink|Sledding|Arrow Realty|College|Campus/;
const END = /\.(?:stream|smil)$/;
// The names of the index that say too little.
const NAMES = {
  "blueridgemusiccentervisitor.stream": "Blue Ridge Music Center, at the entrance",
  "railey1.stream": "Deep Creek Lake",
  "helenga.stream": "Helen, the main street",
  "helenga3.stream": "Helen, to the mountains",
  "blairsvillesquare.stream": "Blairsville, the square",
};

const nameSpot = ({ id, name }) =>
  NAMES[id] ?? name.replaceAll(" — ", ", ").replace(/, [A-Z]{2}$/, "");

export default {
  async read(folder) {
    const cameras = (await readList(folder, "index.json")).filter(
      ({ name }) => !LEFT_OUT.test(name),
    );
    const live = await readLiveVideos(
      folder,
      Object.fromEntries(
        cameras.map(({ id }) => [
          id.replace(/^smil:/, "").replace(END, ""),
          getRoadPictures("blue-ridge", [id]).video,
        ]),
      ),
    );
    return cameras.filter(({ id }) => live[id.replace(/^smil:/, "").replace(END, "")]);
  },
  toRow(camera) {
    const { id, latitude, longitude } = camera;
    const spot = nameSpot(camera);
    return [id, nameTown(camera) ?? spot.split(", ")[0], spot, latitude, longitude];
  },
};
