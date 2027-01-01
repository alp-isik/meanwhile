// src/cameras/roads/florida.json: the road cameras of the Florida Department of Transportation and its partners, for who looks up their
// own town.
//
// list.json, an array of the attributes in an open list on ArcGIS from June and July 2026, 1000 at a time (resultOffset):
//   https://services.arcgis.com/3wFbqsFPLeKqOlIK/ArcGIS/rest/services/FL511_Traffic_Cameras/FeatureServer/0/query
//   ?where=1%3D1&outFields=*&f=json&resultRecordCount=1000
// pictures.json: a look at a part of them, see tools/road-look.js. The list of the site itself (fl511.com/map/map) is closed by its robots.txt.
import { readList } from "../road-pictures.js";
import { calmWords, readDown, toRowPlace } from "../road-look.js";
import { nameTown, toPlainWords } from "../road-rows.js";

// A grey picture, or a black one with "Camera error".
const MIN_CONTRAST = 10;
// White, grey, or a lens that sees nothing.
const BAD_VIEWS = /chan-(?:4341|3963|5760)_/;
const FOLDER = /^https:\/\/images-dis\.divas\.cloud\/DGI\/+/;

const WORDS = [
  // Numbers of the office: "SA US41 @ 10th St 2031/917", "102 SR-924 at ...", "VCAM112EB0180 Before ...".
  [/^SA /, ""],
  [/ \d+\/\d*$/, ""],
  [/^\d{3} (?=SR|US|I-)/, ""],
  // The Dolphin Expressway: "VCAM836SB107AVE", "S5-VCAM-ADMS836-5 at NW 12 St" and "VCAM836EB0800 at NW 60th Ave".
  [/^VCAM836([NSEW]B)(\d+)AVE$/, "SR-836 $1 at NW $2th Ave"],
  [/(?<!1)2th\b/, "2nd"],
  [/^VCAM836([NSEW]B)\d+(?:AVE)? (?=at|before|after)/i, "SR-836 $1 "],
  [/(?<=B )(After|At)\b/, (word) => word.toLowerCase()],
  [/^S5-VCAM-ADMS836-\d+ (?=at)/, "SR-836 "],
  // The Courtney Campbell Causeway, with the miles of its two counties.
  [/^CCC\b/, "Courtney Campbell Causeway"],
  [/^OBT @ @ I-4-SCCTV SB/, "Orange Blossom Trail at I-4 SB"],
  [/MLKJr/, "Martin Luther King Jr Blvd"],
  [/-SECURITY2 /, " "],
  [/^(I-4) ([EW]B) MM (\d+(?:\.\d+)?)/, "$1 @ MM $3 $2"],
  [/ at MM (?:PIN|HIC) 0?(\d+)(?:\.\d+)?/, ", mile $1 "],
  [/^(?:VCAM\w+|\d+A?-\w+) /, ""],
  [/^(?:E7R\d+|RMS \d+ -) /i, ""],
  [/[- ]*\b(?:SECURITY|SECURINE|STATIC|TPAS|TIMS|S?CCTV ?\d*)\b/gi, ""],
  // "1560N_75_S/O_Tuckers_Grd_M156" and "I10-MM 093.6EB-Antioch Rd".
  [
    /^\d{4}([NS])_75_(.*?)_?M\d+$/,
    (all, way, place) => `I-75 ${way}B ${place.replaceAll("_", " ")}`,
  ],
  [/^(I|US)(\d+)-/, "$1-$2 "],
  [/^5\d{3} (?=MP)/, "I-595 "],
  [/\bS\/O\b/, "south of"],
  [/\bN\/O\b/, "north of"],
  [/\b(SR|US|I) ?(\d)/g, "$1-$2"],
  [/\bTpke\b/, "Florida's Turnpike"],
  [
    / ?(?:@|at)? ?\b(?:Mile Marker|M[MP]) ?0*(\d+(?:\.\d+)?)M?/i,
    (all, mile) => `, mile ${Math.round(mile)} `,
  ],
  [/(mile \d+) +(?=[NSEW] of|at|before)/, "$1, "],
  [/(mile \d+) *[-/] */, "$1, "],
  [/\bNorthbound|Southbound|Eastbound|Westbound\b/, (word) => word.toLowerCase()],
  [/ at ,/, ","],
  [/ at (\d{2,3}\.\d)$/, (all, mile) => `, mile ${Math.round(mile)}`],
  [/([NSEW]B)-(?=\w)/, "$1, "],
  [/\bSR-5-89\b/, "SR-589"],
  [/_/g, " "],
  [/ [MABX]$| S T$/, ""],
];

function nameSpotOfFlorida(text, highway, county) {
  // "for Pinellas County cameras" stands there when the list knows no road.
  const road = highway
    .trim()
    .replace(/^Floridas/, "Florida's")
    .replace(/^for .*/, "Road camera");
  if (text === "[not provided]") {
    return `${road}, ${county.trim()} County`;
  }
  const full = text.trim().replace(/^(?=at |MM )/, `${road} `);
  const spot = WORDS.reduce((words, [short, plain]) => words.replace(short, plain), full);
  const plain = toPlainWords(calmWords(spot)).replace(/ (?=,)|,$/g, "");
  // "north of Darby Rd" says no road, and the list has it in its own column.
  const isPlaceOnly = /^(?:at|before|after|sign|[nsew]\w+ of|\w+bound)\b/i.test(plain);
  return isPlaceOnly ? `${road} ${plain[0].toLowerCase()}${plain.slice(1)}` : plain;
}

const getId = ({ IMAGE }) => IMAGE.replace(FOLDER, "").replace(/\.jpg$/, "");

function toRow({ IMAGE, DESCRIPT, HIGHWAY, COUNTY, LATITUDE, LONGITUDE }) {
  const [latitude, longitude] = toRowPlace(LATITUDE, LONGITUDE);
  const town = nameTown({ latitude, longitude }) ?? "Florida";
  return [
    getId({ IMAGE }),
    town,
    nameSpotOfFlorida(DESCRIPT, HIGHWAY, COUNTY),
    latitude,
    longitude,
  ];
}

export default {
  async read(folder) {
    const list = await readList(folder, "list.json");
    const cameras = list.filter(
      ({ IMAGE, DESCRIPT }) =>
        FOLDER.test(IMAGE) && !BAD_VIEWS.test(IMAGE) && !/\btest\b/i.test(DESCRIPT),
    );
    const addresses = cameras.map((camera) => [getId(camera), camera.IMAGE]);
    const isCard = ({ contrast }) => contrast < MIN_CONTRAST;
    const isDown = await readDown(folder, Object.fromEntries(addresses), isCard);
    return cameras.filter((camera) => !isDown(getId(camera)));
  },
  toRow,
};
