// src/cameras/roads/south-carolina.json: the live videos of the South Carolina Department of Transportation, for who looks up their own
// town. Its robots.txt closes the server of its still pictures to scripts, so only the videos are in.
//
// list.json: https://sc.cdn.iteris-atis.com/geojson/icons/metadata/icons.cameras.geojson, the list of the map on https://www.511sc.org
// videos.json: { id: true for a live one }, what findLive() of tools/live-playlists.js gives for addresses.json. The first run writes that.
import { getRoadPictures } from "../../src/cameras/roads/roads.js";
import { readList, readLiveVideos } from "../road-pictures.js";
import { calmWords, toRowPlace } from "../road-look.js";
import { nameTown, toPlainWords } from "../road-rows.js";

// "https://s18.us-east-1.skyvdn.com/rtplive/50001/playlist.m3u8" gives "s18/50001".
const VIDEO = /^https:\/\/(s\d+)\.us-east-1\.skyvdn\.com\/rtplive\/([^/]+)\/playlist\.m3u8$/;
const getId = ({ properties }) => VIDEO.exec(properties.https_url)?.slice(1).join("/");

const WORDS = [
  [/^[NSEW]B [\d.]+ (?=I-|US)/, ""],
  [/^(I|US|SC) (?=\d)/, "$1-"],
  [/^(\S+) ([NSEW]) @/, "$1 $2B @"],
  [/ ?@? ?MM ?([\d.]+)/, (all, mile) => `, mile ${Math.round(mile)}`],
  [/ \(Rest Area\)/i, ""],
  [/ \(([^)]+)\)$/, ", $1"],
  [/@ (?=(?:North|South|East|West) of)/, ""],
  [/\.$/, ""],
];

const nameSpotOfSouthCarolina = (text) =>
  toPlainWords(
    calmWords(WORDS.reduce((words, [short, plain]) => words.replace(short, plain), text.trim())),
  );

async function read(folder) {
  const { features } = await readList(folder, "list.json");
  const cameras = features.filter(
    (camera) => camera.properties.active && !camera.properties.problem_stream && getId(camera),
  );
  const live = await readLiveVideos(
    folder,
    Object.fromEntries(
      cameras.map((camera) => {
        const id = getId(camera);
        return [id, getRoadPictures("south-carolina", [id]).video];
      }),
    ),
  );
  return cameras.filter((camera) => live[getId(camera)]);
}

function toRow(camera) {
  const [longitude, latitude] = toRowPlace(...camera.geometry.coordinates);
  const town = nameTown({ latitude, longitude }) ?? "South Carolina";
  const { description, route } = camera.properties;
  // "NB GA Bridge" says no road.
  const spot = nameSpotOfSouthCarolina(description).replace(/^(?=\w+bound)/, `${route} `);
  return [getId(camera), town, spot, latitude, longitude];
}

export default { read, toRow };
