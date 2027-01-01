// src/cameras/roads/bantul.json: the junctions, the stadium and the weir of Bantul, south of Yogyakarta on Java, from the office of the regency.
//
// The names and the places come from the open index Argus (MIT). The page of the office does not answer from Europe, its video server does.
// videos.json: which ones play, { id: true }, from tools/check-leads.js.
import { makeCity } from "../indonesian-cities.js";

// Out: the four cameras of the great mosque, because children play in front of them, and two over the steps of the royal tombs, because people
// sit right below them.
const CAMERAS = {
  "0ab0421e-9bcd-4cea-8022-aef0d92e784f": [
    "Bantul",
    "Gose junction, to the northeast",
    -7.89081,
    110.32588,
  ],
  "0ea9cc1a-743a-4cfe-b7ff-496917206924": [
    "Bantul",
    "Fields west of the Sultan Agung stadium",
    -7.87278,
    110.38304,
  ],
  "26db46a5-6347-4c2e-9c2e-be99e5a4eb09": ["Bantul", "Cinomati hill road", -7.88569, 110.44449],
  "2acc430a-a201-43a4-bc2c-a98eef05f786": ["Bantul", "Bantul market square", -7.88451, 110.33131],
  "3685768a-94ea-4ac4-aef1-1a91dd1a3c1e": [
    "Srandakan",
    "Srandakan roundabout",
    -7.93878,
    110.24649,
  ],
  "38fe6b1c-2563-4c03-bc81-6737c9e4b48c": [
    "Bantul",
    "Korpri junction, to the west",
    -7.88813,
    110.32712,
  ],
  "5b08c057-2b07-4b17-a49e-40d1f58cc3b7": [
    "Bantul",
    "Jejeran junction, to the south",
    -7.87017,
    110.39091,
  ],
  "5de5699b-0227-44d8-99a4-bb513f8c2dbc": [
    "Bantul",
    "Paseban junction, to the west",
    -7.8885,
    110.32782,
  ],
  "6dffc8de-cd16-4caa-a161-1fed712ea8f8": [
    "Bantul",
    "Gose junction, to the southwest",
    -7.89095,
    110.32558,
  ],
  "758afeb5-8281-4053-ba95-5c12d41ef3a1": [
    "Bantul",
    "Gose junction, to the southeast",
    -7.89107,
    110.32582,
  ],
  "918ae1a2-4073-450c-9742-202f70cac18a": [
    "Bantul",
    "Klodran junction, to the west",
    -7.87958,
    110.33334,
  ],
  "959e2ea1-9f3e-4263-8063-5be53f605429": [
    "Bantul",
    "Bridge at the Sultan Agung stadium",
    -7.87278,
    110.3832,
  ],
  "96cf71a7-c6d6-4634-acf3-43dbc47ce84e": [
    "Imogiri",
    "Bus square at the royal tombs of Imogiri",
    -7.92258,
    110.3922,
  ],
  "a293d997-0258-4317-ac84-0b1bc4abf14c": ["Bantul", "Klegen weir", -7.95323, 110.32568],
  "b7497d14-7eb8-4f17-97b5-efe710616c2c": [
    "Bantul",
    "Gate of the Sultan Agung stadium",
    -7.87387,
    110.37989,
  ],
  "b9a3b5ad-9404-43db-a91a-f369eeef511a": [
    "Bantul",
    "Jejeran junction, to the north",
    -7.87002,
    110.3908,
  ],
  "c7bf64d5-9248-4cba-a944-c6ec425674d0": [
    "Bantul",
    "Paseban junction, to the north",
    -7.8885,
    110.32782,
  ],
  "d595eb28-2232-4eb5-936a-9508dac6a179": [
    "Bantul",
    "Klodran junction, to the south",
    -7.87972,
    110.33338,
  ],
  "e53ccfe9-dc51-4e99-8106-d8aeca971f16": [
    "Bantul",
    "Klodran junction, to the north",
    -7.87963,
    110.33349,
  ],
  "f33a4a0f-2746-408e-88ec-55c83b625b78": [
    "Bantul",
    "Korpri junction, to the south",
    -7.88813,
    110.32712,
  ],
  "703d77ac-dbd0-47d9-9cec-ea9700e1287a": [
    "Imogiri",
    "Royal tombs of Imogiri, courtyard of the mosque",
    -7.92231,
    110.39506,
  ],
};

const spots = Object.fromEntries(
  Object.entries(CAMERAS).map(([id, [town, spot]]) => [id, [town, spot]]),
);
const readCameras = () =>
  Object.entries(CAMERAS).map(([id, [, , latitude, longitude]]) => ({ id, latitude, longitude }));

export default makeCity({ name: "bantul", readCameras, spots });
