// src/cameras/roads/harbors-of-new-south-wales.json: the live videos of the harbors and river mouths of New South Wales in Australia, that
// Transport for NSW shows to people with a boat.
//
// list.json: the open list "Web Cams" with the place and the player of each camera,
//   https://services.arcgis.com/xDL0LTy98rbQTFbo/arcgis/rest/services/Web_Cams/FeatureServer/0/query?where=1%3D1&outFields=*&f=json&outSR=4326
// The page of a player, such as https://widget.coastalcoms.com/video/1dbb0315-6607-4e07-9aed-00a6bd269915, names the stream.
import { getRoadPictures } from "../../src/cameras/roads/roads.js";
import { readList } from "../road-pictures.js";

// 10 seconds of these take 14 seconds or more to load in Europe, looked at twice on December 28, 2026.
const TOO_SLOW = new Set([
  "shoalbay",
  "batemansbay",
  "sthwestrocks",
  "portmacquarie",
  "merimbula",
  "camden",
]);
// The name in the list: the stream, the town and the view. Not here: Sussex Inlet and the Macleay River at South West Rocks (no stream).
const VIEWS = {
  "Nambucca Heads": ["nambucca", "Nambucca Heads", "The mouth of the Nambucca River"],
  Bermagui: ["bermagui", "Bermagui", "The harbor of Bermagui"],
  "Evans Head": ["evanshead", "Evans Head", "The mouth of the Evans River"],
  "Shoal Bay - Port Stephens": ["shoalbay", "Shoal Bay", "The entrance of Port Stephens"],
  "Tweed Heads entrance": ["tweedriverstatic", "Tweed Heads", "The mouth of the Tweed River"],
  "Lake Eucumbene": ["lakee", "Lake Eucumbene", "Lake Eucumbene in the Snowy Mountains"],
  "Coffs Harbour": ["coffsjettybeach", "Coffs Harbour", "The sea at Jetty Beach"],
  "Batemans Bay": ["batemansbay", "Batemans Bay", "The mouth of the Clyde River"],
  Ballina: ["ballinarms", "Ballina", "The mouth of the Richmond River"],
  Cudgen: ["cudgen", "Kingscliff", "The mouth of Cudgen Creek"],
  "Iluka/Yamba": ["iluka", "Iluka", "The mouth of the Clarence River"],
  Swansea: ["swansea", "Swansea", "The mouth of Lake Macquarie"],
  "South West Rocks": ["sthwestrocks", "South West Rocks", "The coast at South West Rocks"],
  Forster: ["forster", "Forster", "The mouth of Wallis Lake"],
  "Tweed Heads": ["tweedriverbar", "Tweed Heads", "The bar of the Tweed River"],
  "Port Macquarie": ["portmacquarie", "Port Macquarie", "The mouth of the Hastings River"],
  Moruya: ["moruya", "Moruya Heads", "The mouth of the Moruya River"],
  Narooma: ["narooma", "Narooma", "The mouth of Wagonga Inlet"],
  Merimbula: ["merimbula", "Merimbula", "The mouth of Merimbula Lake"],
  "Brunswick Heads": ["brunswickheads", "Brunswick Heads", "The mouth of the Brunswick River"],
  "Camden Haven": ["camden", "Camden Haven", "The mouth of the Camden Haven River"],
};

export default {
  async read(folder) {
    const { features } = await readList(folder, "list.json");
    return features
      .filter(({ attributes }) => VIEWS[attributes.location])
      .map(({ attributes, geometry }) => ({ view: VIEWS[attributes.location], ...geometry }))
      .filter(({ view }) => !TOO_SLOW.has(view[0]));
  },
  getId: ({ view }) => view[0],
  getAddress: ({ view }) => getRoadPictures("harbors-of-new-south-wales", [view[0]]).video,
  toRow: ({ view, x, y }) => [...view, Number(y.toFixed(4)), Number(x.toFixed(4))],
};
