// src/cameras/roads/thailand.json: the cameras of the Department of Highways of Thailand, and some of Bangkok, that the foundation iTIC shows as
// live videos. Only the ones that play go in: the videos are heavy, and many of them come slower than they run.
//
// list.json: https://camera.longdo.com/feed/?command=json
// index.json: the ones that play too, though that list calls them under repair, as { id, spot, latitude, longitude }. The open index Argus (MIT)
// has their places, and the sign in each picture its road and kilometer.
import { getRoadPictures } from "../../src/cameras/roads/roads.js";
import { readList, readLiveVideos } from "../road-pictures.js";
import { nameTown } from "../road-rows.js";

// "https://camerai1.iticfoundation.org/pass2/streaming4.highwaytraffic.go.th/PER-15/PER_15_011.stream/playlist.m3u8": the server and the camera.
const HIGHWAY = /\/pass2\/(streaming\d)\.highwaytraffic\.go\.th\/(.+)\.stream\/playlist\.m3u8$/;
const OTHER = /^https:\/\/(camerai?1)\.iticfoundation\.org\/hls\/(.+)\.m3u8$/;
// The one picture that all cameras under repair share.
const UNDER_REPAIR = "tempsus";

// Where the cameras look, by their numbers in the list. All the others look to Bangkok, as the list says.
const DIRECTIONS = {
  "16-008 2": "Chiang Mai",
  "12-014 2": "Bang Krasan",
  "15-015 2": "Banphot Phisai",
  "19-001 2": "Bang Na, Bangkok",
  "11-016 2": "Ang Thong",
  "11-007 2": "Khon Kaen",
  "14-004 2": "Kanchanadit",
  "11-011 2": "Surin",
  "5-007 2": "Hua Hin",
  "5-006 2": "Hua Hin",
  "3-009 2": "Bang Pakong",
  "17-014 2": "Lue Amnat",
  "11-009 2": "Nakhon Ratchasima",
  "11-010 2": "Roi Et",
  "3-002 2": "the country, out of Bangkok",
  "3-003 2": "the country, out of Bangkok",
  "5-001 2": "Saraburi",
  "11-017 2": "Ayutthaya",
  "11-020 2": "Ayutthaya",
  "3-005 2": "Bang Bua Thong",
  "11-024 2": "Rama II Road",
  "14-001 2": "Nakhon Chai Si",
  "11-018 2": "Sing Buri",
  "19-002 2": "Phanom Sarakham",
  "19-005 2": "Thai Mueang",
  "5-002 2": "Sattahip",
  "11-013 2": "Lopburi",
  "11-015 2": "Saraburi",
  "12-026 2": "Tha Kham, Bang Pakong",
  "12-029 2": "Rayong",
  "11-026 2": "Chonburi",
  "19-003 2": "Rayong",
  "11-033 2": "Nakhon Nayok",
  "11-027 2": "Sukhumvit Road",
  "16-011 2": "Nakhon Sawan",
  "11-123 2": "Samut Sakhon",
  "3-004 2": "Sam Phran",
  "4-003 2": "Nakhon Ratchasima",
  "4-011 2": "Ang Thong",
  "6-017 2": "Chiang Mai",
  "3-016 2": "Lat Krabang",
  "12-018 2": "Nong Khae",
  "14-015 2": "Khuan Kalong",
  "15-010 2": "Sikhio",
  "13-029 2": "Ayutthaya",
  "18-009 2": "Ban Bueng",
  "6-001 2": "Lopburi",
  "6-013 2": "Ang Thong",
  "15-017 2": "Ayutthaya",
  "12-002 2": "Lamphun",
  "5-014 2": "Phetchaburi",
  "19-004 2": "Palian",
  "6-020 2": "Phitsanulok",
};
// Out: one on Sathon Road that shows only the lamps in its lens, and one of Taksin Bridge whose clock says 2022.
const SPOTS_OF_BANGKOK = {
  "DOH-PER-3-008": "Vibhavadi Rangsit Road at Don Mueang, to Lak Si",
  ITICM_BMAMI0071: "Rama IV Road at the expressway",
  ITICM_BMAMI0072: "Expressway at Rama IV Road",
  ITICM_BMAMI0074: "Rama IV Road at the expressway, second view",
  ITICM_BMAMI0080: "Taksin Bridge, the turn below it",
  ITICM_BMAMI0102: "Expressway at Rama IV Road, second view",
  ITICM_BMAMI0124: "Si Rat Expressway, south of Kamphaeng Phet Road",
  ITICM_BMAMI0125: "Si Rat Expressway, north of Kamphaeng Phet Road",
  ITICM_BMAMI0164: "Ratchadaphisek Road at Wong Sawang",
  ITICM_BMAMI0165: "Wong Sawang, at the Big C",
  ITICM_BMAMI0166: "Wong Sawang station",
  ITICM_BMAMI0188: "Pracha Niwet junction",
  ITICM_BMAMI0210: "Prachanukun junction, to Pracha Chuen",
  ITICM_BMAMI0211: "Prachanukun junction, to Ratchavipha",
  ITICM_BMAMI0212: "Prachanukun junction, to Pracha Niwet",
  ITICM_BMAMI0213: "Prachanukun junction, to Wong Sawang",
};
// Out: a lens that shows only blur, and three videos at Wong Sawang that stood still for hours on December 28, 2026, while their playlists
// still answered.
const OUT = new Set([
  "streaming4/PER-13/PER_13_025",
  "camerai1/charlie-new-tran-8",
  "camerai1/charlie-new-tran-9",
  "camerai1/charlie-new-tran-10",
]);
const HIGHWAY_CAMERA = /^DOH2-PER-(\d+-\d+( 2)?)$/;

const toDegrees = (number) => Number(Number(number).toFixed(5));

// The number of a camera for the app: "streaming4/PER-15/PER_15_011" or "camerai1/cl209-d". Null for one with no video.
function readId(address) {
  const [, server, name] = HIGHWAY.exec(address) ?? OTHER.exec(address) ?? [];
  return server && name !== UNDER_REPAIR ? `${server}/${name}` : null;
}

function nameSpot(number) {
  const highway = HIGHWAY_CAMERA.exec(number)?.[1];
  return highway
    ? `Highway camera ${highway.split(" ")[0]}, to ${DIRECTIONS[highway] ?? "Bangkok"}`
    : SPOTS_OF_BANGKOK[number];
}

export default {
  async read(folder) {
    const listed = (await readList(folder, "list.json"))
      .map(({ camid, hls_url, latitude, longitude }) => ({
        id: readId(hls_url ?? ""),
        spot: nameSpot(camid),
        latitude: toDegrees(latitude),
        longitude: toDegrees(longitude),
      }))
      .filter(({ id, spot }) => id && spot);
    const cameras = [...listed, ...(await readList(folder, "index.json"))];
    // A file name has no "/".
    const addresses = cameras.map(({ id }) => [
      id.replaceAll("/", "~"),
      getRoadPictures("thailand", [id]).video,
    ]);
    const live = await readLiveVideos(folder, Object.fromEntries(addresses));
    return cameras.filter(({ id }) => live[id.replaceAll("/", "~")] && !OUT.has(id));
  },
  toRow: ({ id, spot, latitude, longitude }) => [
    id,
    nameTown({ latitude, longitude }) ?? "Thailand",
    spot,
    latitude,
    longitude,
  ],
};
