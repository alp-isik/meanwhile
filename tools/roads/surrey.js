// src/cameras/roads/surrey.json: the traffic cameras of the City of Surrey in British Columbia (Open Government License - City of Surrey),
// for who looks up their own street.
//
// list.json: https://services5.arcgis.com/YRpe0VKTJytZSSIB/arcgis/rest/services/Traffic%20Cameras/FeatureServer/0/query?where=1%3D1&outFields=*&outSR=4326&f=geojson
// working.json: the ids of the cameras with a new picture, as tools/check-leads.js and the eye found them. "_pano" sees the whole junction
//   from above, and "_quad" is four views in one picture.
import { readList } from "../road-pictures.js";

// The folder and the name of a picture, without its start and its end. The list also names cameras of the province, which have a list
// of their own.
const PICTURE = /\/(TMCNVR\d+\/enc_[\w-]+)\.jpg$/;
const SHORT = [
  [/\bAve?\b/g, "Avenue"],
  [/\bSt\b/g, "Street"],
  [/\bBlvd\b/g, "Boulevard"],
  [/\bHwy\b/g, "Highway"],
  [/\bRd\b/g, "Road"],
  [/\bDr\b/g, "Drive"],
  [/\bBlk\b/g, "Block"],
  [/\bFtg\b/g, "Frontage"],
  [/\s+(&|and)\s+/gi, " at "],
];

// One junction can have a few cameras.
const VIEWS = [
  [/_pano$/, ", from above"],
  [/_quad[NESW]?$/, ", all sides"],
  [/_cam2$/, ", second view"],
];

const getId = ({ properties: { IMAGE } }) => PICTURE.exec(IMAGE?.trim())?.[1];

function toRow(camera) {
  const [longitude, latitude] = camera.geometry.coordinates.map((degrees) =>
    Number(degrees.toFixed(4)),
  );
  const spot = SHORT.reduce(
    (text, [short, word]) => text.replace(short, word),
    camera.properties.LOCATION.trim(),
  );
  const id = getId(camera);
  const view = VIEWS.find(([end]) => end.test(id))?.[1] ?? "";
  return [id, "Surrey", spot + view, latitude, longitude];
}

export default {
  async read(folder) {
    const working = new Set(await readList(folder, "working.json"));
    const { features } = await readList(folder, "list.json");
    return features.filter((camera) => working.has(getId(camera)) && camera.properties.LOCATION);
  },
  toRow,
};
