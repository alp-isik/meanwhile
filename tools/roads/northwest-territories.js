// src/cameras/roads/northwest-territories.json: the highway cameras of DriveNWT, for who looks up the far north of Canada. The territory
// allows showing them for non-commercial use, with its copyright.
//
// list.json: the entities with an ImageUrl in the data of the map https://drivenwt.ca. https://drivenwt.ca/Home/GetJsonDataPath names
//   the file of the moment.
import { getRoadPictures } from "../../src/cameras/roads/roads.js";
import { readList } from "../road-pictures.js";

// The list has no names. These stand in the pictures.
const NAMES = {
  58409735: ["Enterprise", "Highway 1, km 83, weigh scale"],
  58476275: ["Hay River", "Highway 2, km 32"],
  58476367: ["Behchokǫ̀", "Highway 3, km 245, Rae Access Road"],
  58476456: ["Yellowknife", "Highway 3, km 332.5, west of Deh Cho Boulevard"],
  58476552: ["Yellowknife", "Highway 4, km 10, Dettah junction"],
  58476666: ["Inuvik", "Highway 8, km 260"],
  58476670: ["Fort Simpson", "Highway 1, km 468"],
  58477471: ["Fort Providence", "Highway 3, km 34"],
  58477997: ["Fort Liard", "Highway 7, km 37"],
  58478105: ["Inuvik", "Highway 10, km 0"],
  58478295: ["Fort Resolution", "Highway 6"],
};

const getId = ({ ImageUrl: address }) => /\d+/.exec(address)[0];

function toRow(camera) {
  const [latitude, longitude] = camera.Location.match(/-?[\d.]+/g).map((degrees) =>
    Number(Number(degrees).toFixed(4)),
  );
  return [getId(camera), ...NAMES[getId(camera)], latitude, longitude];
}

export default {
  read: (folder) => readList(folder, "list.json"),
  // The one without a name shows "Image Unavailable".
  pickCameras: (cameras) => cameras.filter((camera) => NAMES[getId(camera)]),
  isNight: true,
  isCard: ({ width }) => width === 704,
  getId,
  getAddress: (camera) => getRoadPictures("northwest-territories", [getId(camera)]).fullPicture,
  toRow,
};
