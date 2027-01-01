// src/cameras/roads/feratel.json: mountains, lakes, ski areas and towns, most of them in Austria and Germany. No roads.
//
// The list is open (../open-data-hub.js). The robots.txt of the pictures asks tools to stay away, so no script of ours asks them.
import { readWebcams } from "../open-data-hub.js";
import { nameTown } from "../road-rows.js";
import { findZone } from "../webcam-zone.js";

// Pools, thermal baths, bathing places, playgrounds and schools: people, or children, may stand close to the camera there. The second line
// has the baths and the play worlds that only their own name gives away.
const WITH_PEOPLE =
  /th?erme\b|thermen|th?erm[aá]l|schwimmbad|hallenbad|k[uú]palisko|kinder|badestelle|schule|gymnazium|erlebnispark|family park/i;
const WITH_CHILDREN =
  /^(aquacity|tatralandia|bešeňová|wellness centrum|nordsee-lagune|murmliwasser|hexenwasser|aventura spielberg|baby gorraz|drachental|fichtenschloss|märchenwald|triassic park|widiversum|mamutíkovy)/i;

// Another list of the app has a camera within 150 meters of these (../check-leads.js).
const IN_ANOTHER_LIST = new Set([
  "1032",
  "1084",
  "1085",
  "2107",
  "2153",
  "2177",
  "3002",
  "3009",
  "3010",
  "3016",
  "3025",
  "3031",
  "3052",
  "3055",
  "3056",
  "3170",
  "3195",
  "3257",
  "4170",
  "4175",
  "4182",
  "4210",
  "4211",
  "4226",
  "4260",
  "4261",
  "5018",
  "5036",
  "5232",
  "5240",
  "5243",
  "5244",
  "5246",
  "5274",
  "5279",
  "5282",
  "5365",
  "5422",
  "5502",
  "5510",
  "5530",
  "5531",
  "5532",
  "5552",
  "5604",
  "5645",
  "5695",
  "5740",
  "5741",
  "5742",
  "5763",
  "5778",
  "5779",
  "5788",
  "6031",
  "6112",
  "6121",
  "6150",
  "6155",
  "6179",
  "6190",
  "6230",
  "6244",
  "6323",
  "6325",
  "6340",
  "6341",
  "6342",
  "6344",
  "6345",
  "6371",
  "6380",
  "6414",
  "6416",
  "6418",
  "25229",
  "25578",
  "75245",
  "75275",
  "75600",
  "75635",
  "75645",
  "75740",
  "75741",
  "75778",
]);

// The list sets them in Zürich: Santa Croce in Badia, Padola and Pampeago.
const PLACES = { 6326: [46.61, 11.93], 6209: [46.607, 12.47], 6390: [46.34, 11.54] };

export default {
  read: (folder) => readWebcams(folder, PLACES),
  pickCameras: (cameras) =>
    cameras.filter(
      ({ feratel, title }) =>
        feratel &&
        !WITH_PEOPLE.test(title) &&
        !WITH_CHILDREN.test(title) &&
        !IN_ANOTHER_LIST.has(feratel),
    ),
  toRow: ({ feratel, title, latitude, longitude }) => [
    feratel,
    nameTown({ latitude, longitude }) ?? title,
    title,
    latitude,
    longitude,
    findZone({ latitude, longitude }),
  ],
};
