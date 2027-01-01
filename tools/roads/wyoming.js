// src/cameras/roads/wyoming.json: the road cameras of the Wyoming Department of Transportation, for who looks up their own town. Many
// stand on the passes of the Rocky Mountains.
//
// sites.txt: the names of all sites, one on each line: each "view?site=" of https://www.wyoroad.info/Highway/webcameras/all?route=I80Cameras,
//   and of I25Cameras, I90Cameras and NonInterstateCameras
// sites/I80Summit.html, and so on: https://www.wyoroad.info/highway/webcameras/view?site=I80Summit, one page for each site
// miles.json: the mile markers of the state, [road, route, mile, latitude, longitude], from FULL_NAME, LRS_ROUTE and MILEPOST of
//   https://services9.arcgis.com/6ukHJ1QHS9lvQoRO/arcgis/rest/services/WYDOT_Roadway_Names_Mileposts_SHP_view/FeatureServer/0
import { getRoadPictures } from "../../src/cameras/roads/roads.js";
import { findNearest, toPoints } from "../../src/globe/sphere.js";
import { readList, readText } from "../road-pictures.js";
import { nameTown, toPlainWords } from "../road-rows.js";

// "I80/US30 Summit - mm 323.00": its roads, its name and its mile.
const TITLE = /popUp-title">([A-Z0-9/]+) (.+?) - mm ([\d.]+)/;
const CAMERA =
  /<div class="title popUp">([^<]*)<\/div>\s*<img src="\/web-cam\/cache\?ref=([^"]+)"/g;
// A box of its own electronics.
const NO_VIEW = /cabinet/i;
// Two routes with the same road and mile stand this far apart at most when they are the two sides of one road.
const SAME_PLACE_KM = 3;
// The miles start again on each route, and some roads run over many of them. The route of the sites where more than one fits.
const ROUTES = {
  ML11B: "US189LincolnUintaCntyLine US189MarbletonNorth US189WYO240Jct",
  ML1217B: "WYO89Raymond",
  ML12B: "US30KemmererPOE US30NuggetCanyon US30Opal US30SageJct",
  ML13B:
    "US189191Bondurant US191DanielJct US191HobackRim US191Pinedale US191SandDraw US191WarrenBridge",
  ML18B: "WYO789OverlandTrailMonument",
  ML20B: "US287BeaverRim US287JeffreyCity US287Lander US287WillowHill WYO789Riverton",
  ML23B: "US30BoslerJct US30HannaJct US30RockRiver",
  ML26B: "WYO230WoodsCreek",
  ML29B: "US14Powell",
  ML302B: "US16Ucross",
  ML30B:
    "US26287BlackrockRS US26287Crowheart US26287DiversionDam US26287Dubois US26287WindRiverLake US26KinnearJct",
  ML33B: "WYO120GooseberryRestArea",
  ML34B:
    "US1620Greybull US2026Hiland US2026Moneta US2026Natrona US2026Waltman US20BoysenDam US20KirbyJct US20Manderson US20ShoshoniNorth US20Thermopolis US20WindRiverCanyon US20WorlandSouth",
  ML36B: "US16BHCntyLine US16Buffalo US16BuffaloRamp US16PowderRiverPass US16WorlandEast",
  ML37B: "US14AntelopeButte US14BurgessJct US14Dayton US14GranitePass",
  ML39B: "US20VanTassell",
  ML40B: "US1820Lusk",
  ML48B: "US212Colony",
  ML607B: "US14SunnyDivide",
  ML85B: "US85FourCorners US85GunBarrel US85LovercheckHill US85RawhideCreek",
  ML103B: "WYO130CountyRoad406 WYO130GreenrockTH",
};
const ROUTE_OF = new Map(
  Object.entries(ROUTES).flatMap(([route, sites]) => sites.split(" ").map((site) => [site, route])),
);
// "The web camera is temporarily under repairs", nearly white and in the widths of real pictures.
const isNotice = ({ bright }) => bright > 200;
const WAYS = /^(North|East|South|West|Northeast|Northwest|Southeast|Southwest)$/;

const readWords = (text) =>
  text
    .replaceAll("&#x2F;", "/")
    .replace(/\bPOE\b/g, "Port of Entry")
    .replace(/\bInt\b/g, "Interchange")
    .replace(/\b(Jct|JCT)\b/g, "Junction")
    .replace(/\bRd\b/g, "Road")
    .replace(/\bWYO (?=\d)/g, "WY ")
    .replaceAll("&#x3D;", "=")
    .replaceAll("&#39;", "'")
    .replaceAll("&amp;", "&");
// "US14A" gives "US 14A".
const nameRoad = (road) => road.replace(/^([A-Z]+)(\d)/, "$1 $2");

// The routes that have all these roads.
function findRoutes(markers, roads) {
  const routesOf = (road) => new Set(markers.filter(([name]) => name === road).map(([, id]) => id));
  const [first, ...others] = roads.map(nameRoad).map(routesOf);
  const together = [...first].filter((id) => others.every((ids) => ids.has(id)));
  return together.length > 0 ? together : [...first];
}

// The place of a mile on one of these routes, or null when two far places fit.
function placeMile(markers, routes, mile) {
  const places = routes.flatMap((id) => {
    const ofRoute = markers.filter(([, route]) => route === id);
    const at = (whole) => ofRoute.find(([, , number]) => number === whole);
    const from = at(Math.floor(mile));
    if (!from) {
      return [];
    }
    const to = at(Math.floor(mile) + 1) ?? from;
    const share = mile - Math.floor(mile);
    return [
      {
        latitude: from[3] + (to[3] - from[3]) * share,
        longitude: from[4] + (to[4] - from[4]) * share,
      },
    ];
  });
  const isOne = places.every(
    (place) => findNearest(toPoints([places[0]]), place).km < SAME_PLACE_KM,
  );
  return places.length > 0 && isOne ? places[0] : null;
}

async function read(folder) {
  const markers = await readList(folder, "miles.json");
  const sites = (await readText(folder, "sites.txt")).trim().split(/\s+/);
  const all = await Promise.all(
    sites.map(async (site) => {
      const page = readWords(await readText(folder, `sites/${site}.html`));
      const [, roads, name, mile] = TITLE.exec(page) ?? [];
      const routes = ROUTE_OF.has(site)
        ? [ROUTE_OF.get(site)]
        : findRoutes(markers, (roads ?? "").split("/"));
      const place = placeMile(markers, routes, Number(mile));
      return [...page.matchAll(CAMERA)].map(([, title, code], i) => ({
        id: `${site}/${i + 1}`,
        road: roads?.split("/")[0],
        name,
        view: title.split(" - ").at(-1).trim(),
        code,
        place,
      }));
    }),
  );
  return all.flat();
}

// "I-80, Summit, looking west"
function nameSpot({ road, name, view }) {
  const where = `${nameRoad(road).replace(/^I /, "I-")}, ${name}`;
  if (WAYS.test(view)) {
    return toPlainWords(`${where}, looking ${view.toLowerCase()}`);
  }
  return toPlainWords(view === "" || where.includes(view) ? where : `${where}, ${view}`);
}

function toRow(camera) {
  const [latitude, longitude] = [camera.place.latitude, camera.place.longitude].map((degrees) =>
    Number(degrees.toFixed(4)),
  );
  return [
    camera.id,
    nameTown({ latitude, longitude }) ?? camera.name,
    nameSpot(camera),
    latitude,
    longitude,
    camera.code,
  ];
}

const getId = ({ id }) => id;

export default {
  read,
  pickCameras: (cameras) => cameras.filter(({ place, view }) => place && !NO_VIEW.test(view)),
  isNight: true,
  isCard: isNotice,
  getId,
  getAddress: (camera) => getRoadPictures("wyoming", toRow(camera)).fullPicture,
  toRow,
};
