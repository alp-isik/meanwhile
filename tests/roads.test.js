// The road cameras: what each one holds, which one a town opens, and what a camera that is down shows.
import { afterEach, expect, test, vi } from "vitest";
import { createCameras, loadCameras } from "../src/cameras/cameras.js";
import {
  ROAD_COUNTRIES,
  ROAD_COUNTRY_NAMES,
  findRoadCountry,
  getRoadPictures,
  listRoadCountries,
  loadRoads,
} from "../src/cameras/roads/roads.js";
import { getFullPicture } from "../src/data/camera-pictures.js";
import { getClockPictures } from "../src/data/clock-picture.js";
import { isBlack, isWhiteCard } from "../src/data/empty-picture.js";
import { listSources } from "../src/screen/about/sources.js";

const OSLO = { latitude: 59.913, longitude: 10.746 };
const lists = await Promise.all(ROAD_COUNTRY_NAMES.map(loadRoads));
const roads = lists.flat();
const findRoad = (address) => roads.find(({ id }) => id === address);

afterEach(() => vi.unstubAllGlobals());

test("each road camera has an address of its own, a place, a real time zone and a secure picture or video", async () => {
  const { all } = await loadCameras();
  expect(all.some(({ id }) => findRoadCountry(id) !== null)).toBe(false);
  expect(new Set(roads.map(({ id }) => id)).size).toBe(roads.length);
  const isRight = ({ id, name, spot, fullPicture, video }) =>
    /^[a-z0-9-]+$/.test(id) &&
    name !== "" &&
    spot !== "" &&
    /^https:\/\//.test(fullPicture ?? video);
  expect(roads.filter((road) => !isRight(road))).toEqual([]);
  // Many cameras share a zone, and a look at each zone is slow.
  for (const zone of new Set(roads.map((road) => road.zone))) {
    expect(() => new Intl.DateTimeFormat("en", { timeZone: zone })).not.toThrow();
  }
});

test("each source in sources/ has its place in the load order", () => {
  const files = import.meta.glob("../src/cameras/roads/sources/*.js", { eager: true });
  const names = Object.entries(files)
    .filter(([path]) => !path.endsWith("/pictures.js"))
    .flatMap(([, file]) => Object.values(file).flatMap(Object.keys));
  expect(ROAD_COUNTRY_NAMES.toSorted()).toEqual(names.sort());
});

test("the address of a road camera is made from the number of its source, so it stays", () => {
  const camera = roads.find(({ id }) => id === "road-norway-0329002-1");
  expect(camera).toMatchObject({ name: "Oslo", spot: "Hjortnes, E18", zone: "Europe/Oslo" });
  expect(camera.fullPicture).toBe("https://kamera.atlas.vegvesen.no/api/images/0329002_1");
});

test("the pictures of Finland and Iceland stand at the address of their source", () => {
  const finnish = roads.find(({ id }) => id === "road-finland-c0150301");
  expect(finnish).toMatchObject({
    name: "Inkoo",
    zone: "Europe/Helsinki",
    fullPicture: "https://weathercam.digitraffic.fi/C0150301.jpg",
    smallPicture: "https://weathercam.digitraffic.fi/C0150301.jpg?thumbnail=true",
  });
  const icelandic = roads.find(({ id }) => id === "road-iceland-almannaskard-1");
  expect(icelandic).toMatchObject({
    name: "Höfn",
    zone: "Atlantic/Reykjavik",
    fullPicture: "https://www.vegagerdin.is/vgdata/vefmyndavelar/almannaskard_1.jpg",
    isImageOnly: true,
  });
});

// One expect for each list: one for each camera is slow.
test("each road camera leads back to its country", () => {
  ROAD_COUNTRY_NAMES.forEach((country, i) =>
    expect(lists[i].filter(({ id }) => findRoadCountry(id) !== country)).toEqual([]),
  );
  expect(findRoadCountry("road-nowhere-1")).toBeNull();
  expect(findRoadCountry("teide")).toBeNull();
});

test("the search and the view find the country of each road camera at its place", () => {
  ROAD_COUNTRY_NAMES.forEach((country, i) =>
    expect(lists[i].filter((camera) => !listRoadCountries(camera, 1).includes(country))).toEqual(
      [],
    ),
  );
});

test("only the country of a place is near it", () => {
  const near = (latitude, longitude, km = 25) => listRoadCountries({ latitude, longitude }, km);
  expect(near(OSLO.latitude, OSLO.longitude)).toEqual(["norway", "open-views"]);
  expect(near(49.28, -123.12)).toEqual([
    "british-columbia",
    "surrey",
    "vancouver",
    "washington",
    "open-views",
    "skaping",
    "richmond",
    "views-of-the-west",
  ]);
  expect(near(41.59, -93.62)).toEqual(["iowa", "american-rivers", "weatherstem"]);
  // Omaha is on the other side of the river.
  expect(near(41.26, -95.94)).toEqual([
    "iowa",
    "american-rivers",
    "nebraska",
    "single-views",
    "weatherstem",
  ]);
  expect(near(30.27, -97.74)).toEqual([
    "austin",
    "american-rivers",
    "american-parks",
    "weatherstem",
  ]);
  expect(near(37.77, -122.42)).toEqual([
    "california",
    "american-rivers",
    "buoys",
    "alert-california",
    "american-parks",
    "videos-of-california",
    "american-views",
  ]);
  expect(near(22.63, 120.3)).toEqual([
    "taiwan",
    "cities-of-taiwan",
    "more-freeways-of-taiwan",
    "rivers-of-taiwan",
    "skies-of-taiwan",
  ]);
  // The harbor city next to Taipei has a list of its own.
  expect(near(25.04, 121.56)).toEqual([
    "taiwan",
    "keelung",
    "cities-of-taiwan",
    "more-freeways-of-taiwan",
    "rivers-of-taiwan",
    "skies-of-taiwan",
  ]);
  expect(near(1.29, 103.85)).toEqual(["singapore"]);
  expect(near(37.92, 139.04)).toEqual([
    "hokuriku",
    "japan",
    "niigata",
    "prefectures-of-japan",
    "coasts-of-japan",
    "roads-of-east-japan",
    "waters-and-expressways-of-japan",
    "national-roads-of-japan",
    "rivers-of-japan",
  ]);
  // Aomori, Kumamoto, Toyooka and Tokyo.
  expect(near(40.82, 140.74)).toEqual([
    "japan",
    "coasts-of-japan",
    "roads-of-east-japan",
    "national-roads-of-japan",
    "rivers-of-japan",
    "single-views",
  ]);
  expect(near(32.8, 130.71)).toEqual([
    "japan",
    "prefectures-of-japan",
    "coasts-of-japan",
    "highways-of-west-japan",
    "waters-and-expressways-of-japan",
    "national-roads-of-japan",
    "rivers-of-japan",
  ]);
  expect(near(35.54, 134.82)).toEqual([
    "japan",
    "prefectures-of-japan",
    "waters-of-west-japan",
    "coasts-of-japan",
    "highways-of-west-japan",
    "national-roads-of-japan",
    "rivers-of-japan",
  ]);
  expect(near(35.68, 139.77)).toEqual([
    "japan",
    "prefectures-of-japan",
    "coasts-of-japan",
    "roads-of-east-japan",
    "waters-and-expressways-of-japan",
    "national-roads-of-japan",
    "rivers-of-japan",
  ]);
  expect(near(43.65, -79.38)).toEqual([
    "toronto",
    "ontario",
    "american-rivers",
    "york-region",
    "weatherstem",
    "towns-of-north-america",
  ]);
  expect(near(47.56, -52.71)).toEqual(["newfoundland"]);
  expect(near(40.42, -3.7)).toEqual(["spain", "airfields-of-europe"]);
  expect(near(36.72, -4.42)).toEqual(["spain", "malaga"]);
  expect(near(-33.87, 151.21)).toEqual([
    "new-south-wales",
    "harbors-of-new-south-wales",
    "airfields-of-oceania",
  ]);
  // Brisbane, Auckland, Nairobi, Cape Town and Ho Chi Minh City.
  expect(near(-27.47, 153.03)).toEqual([
    "queensland",
    "floods-of-queensland",
    "airfields-of-oceania",
  ]);
  expect(near(-36.85, 174.76)).toEqual(["open-views", "new-zealand", "airfields-of-oceania"]);
  expect(near(-1.29, 36.82)).toEqual(["kenya"]);
  expect(near(-33.92, 18.42)).toEqual(["panomax", "south-africa"]);
  expect(near(10.78, 106.7)).toEqual(["ho-chi-minh-city"]);
  // The box of British Columbia reaches over the border here.
  expect(near(51.05, -114.07)).toEqual(["british-columbia", "calgary", "alberta"]);
  // The rivers have a box for each part of the United States, and none for the land and the sea between them.
  expect(near(61.22, -149.9)).toEqual([
    "american-rivers",
    "alaska",
    "airfields-of-alaska",
    "american-volcanoes",
    "views-of-the-west",
  ]);
  // Boise, and Burlington in Vermont, with the boxes of the lakes and of New York.
  expect(near(43.62, -116.2)).toEqual(["american-rivers", "american-parks", "idaho", "alertwest"]);
  expect(near(44.48, -73.21)).toEqual([
    "american-rivers",
    "buoys",
    "camnet",
    "new-york",
    "new-england",
  ]);
  expect(near(21.31, -157.86)).toEqual(["american-rivers", "buoys", "alertwest"]);
  expect(near(53.55, -113.49)).toEqual(["alberta"]);
  expect(near(49.9, -97.14)).toEqual(["manitoba"]);
  expect(near(45.96, -66.64)).toEqual(["new-brunswick"]);
  expect(near(60.72, -135.05)).toEqual(["american-rivers", "yukon", "alaska"]);
  expect(near(30.45, -91.18)).toEqual([
    "mississippi",
    "american-rivers",
    "baton-rouge",
    "louisiana",
    "weatherstem",
  ]);
  expect(near(62.45, -114.37)).toEqual(["northwest-territories"]);
  // Hilton Head Island, and Atlanta, Miami and Houston.
  expect(near(32.19, -80.75)).toEqual([
    "american-rivers",
    "beaufort-county",
    "georgia",
    "south-carolina",
    "weatherstem",
  ]);
  expect(near(33.75, -84.39)).toEqual([
    "american-rivers",
    "georgia",
    "american-views",
    "weatherstem",
  ]);
  expect(near(25.77, -80.19)).toEqual(["buoys", "florida", "weatherstem"]);
  expect(near(29.76, -95.37)).toEqual([
    "american-rivers",
    "houston",
    "american-views",
    "weatherstem",
  ]);
  expect(near(39.1, -94.58)).toEqual(["kansas", "american-rivers", "missouri", "kc-scout"]);
  expect(near(33.45, -112.07)).toEqual([
    "american-rivers",
    "arizona",
    "american-parks",
    "american-views",
  ]);
  expect(near(32.51, -93.75)).toEqual(["american-rivers", "louisiana", "weatherstem"]);
  expect(near(48.85, 2.35)).toEqual(["skaping", "viewsurf", "airfields-of-europe"]);
  expect(near(51.51, -0.13)).toEqual(["london", "panomax", "england", "airfields-of-europe"]);
  // Newcastle, Namur and Valencia.
  expect(near(54.97, -1.61)).toEqual(["england", "north-east-england"]);
  // Cardiff and Bangor.
  expect(near(51.48, -3.18)).toEqual(["england", "wales"]);
  expect(near(53.22, -4.13)).toEqual(["england", "wales"]);
  expect(near(50.47, 4.87)).toEqual([
    "skaping",
    "wallonia",
    "airfields-of-europe",
    "weather-cameras-of-belgium",
  ]);
  expect(near(39.47, -0.38)).toEqual(["spain", "valencia"]);
  expect(near(49.61, 6.13)).toEqual([
    "luxembourg",
    "feratel",
    "panomax",
    "skaping",
    "wallonia",
    "airfields-of-europe",
    "single-views",
    "national-roads-of-france",
  ]);
  expect(near(43.26, -2.93)).toEqual(["spain", "biscay", "skaping"]);
  expect(near(41.39, 2.17)).toEqual(["spain", "catalonia"]);
  expect(near(45.76, 4.84)).toEqual([
    "lyon",
    "isere",
    "skaping",
    "airfields-of-europe",
    "national-roads-of-france",
  ]);
  // Bolzano. The boxes of Veneto and Trentino reach over the border here.
  expect(near(46.5, 11.35)).toEqual([
    "brenner",
    "veneto",
    "trentino",
    "tyrol",
    "south-tyrol",
    "feratel",
    "dolomites",
    "open-views",
    "panomax",
    "foto-webcam",
    "terra-hd",
    "vedetta",
    "italian-motorways",
    "airfields-of-europe",
  ]);
  expect(near(42.24, -8.72)).toEqual(["spain", "vigo"]);
  expect(near(42.85, -2.67)).toEqual(["spain", "vitoria", "skaping"]);
  // The capital lies in the box of Virginia, across the river.
  expect(near(38.9, -77.04)).toEqual([
    "virginia",
    "american-rivers",
    "camnet",
    "maryland",
    "american-views",
    "weatherstem",
  ]);
  expect(near(39.74, -104.99)).toEqual([
    "colorado",
    "american-rivers",
    "american-parks",
    "weatherstem",
    "alertwest",
  ]);
  expect(near(32.3, -90.18)).toEqual([
    "mississippi",
    "american-rivers",
    "louisiana",
    "weatherstem",
  ]);
  // The box of Ontario reaches over the border here.
  expect(near(44.98, -93.27)).toEqual([
    "ontario",
    "minnesota",
    "american-rivers",
    "american-views",
  ]);
  expect(near(46.81, -100.78)).toEqual([
    "north-dakota",
    "american-rivers",
    "american-parks",
    "towns-of-north-america",
  ]);
  expect(near(44.08, -103.23)).toEqual([
    "south-dakota",
    "american-rivers",
    "american-parks",
    "towns-of-north-america",
  ]);
  // The box of New Brunswick reaches over the bay.
  expect(near(44.65, -63.57)).toEqual(["new-brunswick", "nova-scotia"]);
  expect(near(54.33, -0.69)).toEqual(["north-yorkshire", "england", "airfields-of-europe"]);
  expect(near(65.01, 25.47)).toEqual(["norway", "finland", "oulu", "open-views"]);
  // Linz. The boxes of Czechia reach over the border here.
  expect(near(48.31, 14.29)).toEqual([
    "czechia",
    "czech-roads",
    "upper-austria",
    "austrian-motorways",
    "bohemian-forest",
    "feratel",
    "panomax",
    "foto-webcam",
    "terra-hd",
    "livespotting",
    "airfields-of-europe",
  ]);
  // Split, Szczecin and Zernez. The boxes of their neighbors reach over the border here.
  expect(near(43.51, 16.44)).toEqual([
    "croatia",
    "croatian-roads",
    "east-europe",
    "vedetta",
    "italian-motorways",
    "airfields-of-europe",
  ]);
  expect(near(53.43, 14.55)).toEqual([
    "germany",
    "szczecin",
    "webcams-of-poland",
    "videos-of-east-europe",
    "panomax",
    "livespotting",
    "airfields-of-europe",
  ]);
  expect(near(46.7, 10.09)).toEqual([
    "tyrol",
    "south-tyrol",
    "zernez",
    "livigno",
    "feratel",
    "dolomites",
    "panomax",
    "roundshot",
    "foto-webcam",
    "vedetta",
    "italian-motorways",
    "airfields-of-europe",
    "views-of-lombardy",
  ]);
  // Dublin and Belfast: the list of Ireland stops at the border.
  expect(near(53.35, -6.26)).toEqual(["ireland"]);
  expect(near(54.6, -5.93)).toEqual([]);
  expect(near(49.2, 16.6)).toEqual([
    "czechia",
    "czech-roads",
    "feratel",
    "panomax",
    "airfields-of-europe",
  ]);
  expect(near(45.44, 12.33)).toEqual([
    "venetian-motorways",
    "veneto",
    "feratel",
    "panomax",
    "vedetta",
    "italian-motorways",
    "airfields-of-europe",
  ]);
  expect(near(46.18, 12.57)).toEqual([
    "friuli",
    "veneto",
    "south-tyrol",
    "feratel",
    "dolomites",
    "panomax",
    "foto-webcam",
    "vedetta",
    "italian-motorways",
    "airfields-of-europe",
  ]);
  // The lake of Malga Bissina.
  expect(near(46.05, 10.51)).toEqual([
    "brenner",
    "trentino",
    "south-tyrol",
    "feratel",
    "dolomites",
    "panomax",
    "vedetta",
    "italian-motorways",
    "airfields-of-europe",
    "views-of-lombardy",
  ]);
  // Nice, Le Puy-en-Velay and Krakow.
  expect(near(43.7, 7.27)).toEqual([
    "alpes-maritimes",
    "panomax",
    "skaping",
    "vedetta",
    "viewsurf",
    "airfields-of-europe",
  ]);
  expect(near(45.04, 3.88)).toEqual([
    "haute-loire",
    "skaping",
    "airfields-of-europe",
    "national-roads-of-france",
  ]);
  expect(near(50.06, 19.94)).toEqual(["lesser-poland", "webcams-of-poland", "east-europe"]);
  expect(near(6.25, -75.57)).toEqual(["medellin"]);
  expect(near(39.98, 4.11)).toEqual(["spain", "balearic-islands"]);
  expect(near(12.43, -86.88)).toEqual(["latin-america"]);
  // The lake of Teleccio, and Bric Mindino.
  expect(near(45.49, 7.37)).toEqual([
    "italian-towns",
    "feratel",
    "panomax",
    "webcam-hd",
    "skaping",
    "vedetta",
    "italian-motorways",
    "airfields-of-europe",
    "aosta-valley",
  ]);
  expect(near(44.24, 7.95)).toEqual([
    "italian-towns",
    "open-views",
    "panomax",
    "vedetta",
    "italian-motorways",
    "airfields-of-europe",
  ]);
  // Lake Maggiore.
  expect(near(46.13, 8.72)).toEqual([
    "ronco",
    "feratel",
    "dolomites",
    "open-views",
    "panomax",
    "roundshot",
    "vedetta",
    "italian-motorways",
    "airfields-of-europe",
    "views-of-lombardy",
  ]);
  // Kiruna.
  expect(near(67.86, 20.23)).toEqual([
    "norway",
    "finland",
    "weather-stations-of-sweden",
    "places-of-sweden",
  ]);
  expect(near(61, 9, 550)).toEqual([
    "norway",
    "places-of-the-north",
    "sweden",
    "weather-stations-of-sweden",
    "places-of-sweden",
    "open-views",
    "panomax",
    "airfields-of-europe",
    "european-views",
  ]);
  // The harbor has a list of its own, and Mánárbakki of the weather office is 20 km from it.
  expect(near(66.05, -17.34)).toEqual(["iceland", "husavik", "icelandic-weather"]);
});

test("the Aosta Valley, Belgium and the Tatras stand at the address of their owner", () => {
  expect(findRoad("road-aosta-valley-alpine-club-chiarella")).toMatchObject({
    name: "Ollomont",
    zone: "Europe/Rome",
    fullPicture: "https://rifugisentinella.cai.cnr.it/wp-content/uploads/webcams/chiarella.jpg",
  });
  expect(findRoad("road-weather-cameras-of-belgium-ukkel")).toMatchObject({
    name: "Uccle",
    zone: "Europe/Brussels",
    clock: { everyMinutes: 5, atMinute: 0 },
  });
  expect(findRoad("road-european-views-topr-mors")).toMatchObject({
    zone: "Europe/Warsaw",
    fullPicture: "https://pogoda.topr.pl/download/current/mors.jpeg",
  });
});

test("the pictures of Idaho, New England and the airfields of Alaska stand at the address of their source", () => {
  expect(findRoad("road-idaho-454")).toMatchObject({
    // North of the Salmon River.
    zone: "America/Los_Angeles",
    fullPicture: "https://511.idaho.gov/map/Cctv/454",
    cardWidth: 540,
  });
  // The words in this picture say Gilmore Summit.
  expect(findRoad("road-idaho-394")).toMatchObject({
    spot: "SH-28 at Gilmore Summit",
    zone: "America/Boise",
  });
  expect(findRoad("road-new-england-1284")).toMatchObject({
    name: "Seabrook",
    fullPicture: "https://www.newengland511.org/map/Cctv/1284",
  });
  expect(findRoad("road-airfields-of-alaska-homer-w")).toMatchObject({
    name: "Homer",
    zone: "America/Anchorage",
    fullPicture: "https://volcview.wr.usgs.gov/ashcam-api/images/webcams/homer-W/current.jpg",
  });
});

test("the pictures of Bavaria, Austria, Hungary, Ireland and Andorra stand at the address of their source", () => {
  expect(findRoad("road-tyrol-lt-17901")).toMatchObject({
    fullPicture: "https://www.bayerninfo.de/cam/asfinag/LT_17901",
  });
  expect(findRoad("road-hungary-mcs217-2")).toMatchObject({
    name: "Püspökladány",
    zone: "Europe/Budapest",
    fullPicture: "https://cdnuiwebcams.utinform.hu/webcamimages/mcs217_2.jpg",
  });
  expect(findRoad("road-ireland-kapsch-time-logo-cctv-504")).toMatchObject({
    zone: "Europe/Dublin",
    fullPicture: "https://irecam.carsprogram.org/Kapsch/time_logo_cctv-504.jpg",
    cardWidth: 1024,
  });
  expect(findRoad("road-andorra-pascasa")).toMatchObject({
    spot: "CG2, km 32.1, Pas de la Casa Sud",
    fullPicture: "https://imgs.mobilitat.ad/prod/PasCasa.gif",
  });
});

test("the pictures of the French departments and of Lesser Poland stand at the address of their source", () => {
  expect(findRoad("road-alpes-maritimes-cam002")).toMatchObject({
    name: "Biot",
    zone: "Europe/Paris",
    fullPicture: "https://www.inforoutes06.fr/webcam/CAM002/snap1.jpg",
  });
  expect(findRoad("road-haute-loire-ally-ally")).toMatchObject({
    zone: "Europe/Paris",
    fullPicture: "https://www.inforoute43.fr/webcams/ALLY/ally.jpg",
  });
  expect(findRoad("road-lesser-poland-0003-2")).toMatchObject({
    name: "Zabrzeż",
    zone: "Europe/Warsaw",
    fullPicture: "https://kamery.ezdw.pl/img/0003-2.jpg",
  });
});

test("a list with many owners gives each camera the address, the credit and the zone of its own", () => {
  expect(findRoad("road-balearic-islands-avista-2-canal-g")).toMatchObject({
    name: "Monte Toro",
    spot: "The highest point of Menorca",
    zone: "Europe/Madrid",
    source: { shortName: "Avista Baleares" },
    video: "https://str2.eivotv.es/canal_g/index.m3u8",
  });
  expect(findRoad("road-latin-america-ineter-v-telica")).toMatchObject({
    name: "Telica",
    spot: "The volcano Telica from León",
    zone: "America/Managua",
    source: { name: "INETER, Nicaragua" },
    fullPicture: "https://webserver2.ineter.gob.ni/webcam/v_telica/image.jpg",
  });
  expect(findRoad("road-east-europe-amsbih-lokacija-11-vitez")).toMatchObject({
    zone: "Europe/Sarajevo",
    fullPicture: "https://www.amsbih.ba/amsbih.ba/kamere/kamere/Lokacija_11/Vitez.jpg",
  });
  expect(findRoad("road-videos-of-east-europe-digi-alba-iulia-desktop")).toMatchObject({
    fullPicture: null,
    video: "https://digilive.rcs-rds.ro/digilivedge/alba_iulia_desktop.stream/index.m3u8",
  });
  // The index puts it in the middle of its county, beside a village.
  expect(findRoad("road-videos-of-east-europe-digi-suceava-desktop")).toMatchObject({
    name: "Suceava",
    latitude: 47.63,
    longitude: 26.25,
  });
});

test("the pictures of Africa, Oceania, Vietnam and Taiwan stand at the address of their source", () => {
  expect(findRoad("road-airfields-of-oceania-myairportcams-ywol-4")).toMatchObject({
    name: "Wollongong",
    spot: "The airfield, to the south",
    zone: "Australia/Sydney",
    fullPicture: "https://view.myairportcams.com/YWOL/showimagecamera4.php",
  });
  expect(findRoad("road-airfields-of-oceania-airservices-009999-045")).toMatchObject({
    zone: "Australia/Perth",
    source: { name: "Airservices Australia" },
    fullPicture:
      "https://weathercams.airservicesaustralia.com/wp-content/uploads/airports/009999/009999_045.jpg",
  });
  expect(findRoad("road-kenya-wilsonsouth")).toMatchObject({
    name: "Wilson Airport",
    zone: "Africa/Nairobi",
    fullPicture: "https://kenyawebcam.com/wilsonsouth/pic/upload.jpg",
  });
  expect(findRoad("road-new-zealand-714")).toMatchObject({
    spot: "SH1 Tinwald",
    zone: "Pacific/Auckland",
    fullPicture: "https://trafficnz.info/camera/714.jpg",
  });
});

test("the pictures of Croatia and the middle of Europe stand at the address of their source", () => {
  expect(findRoad("road-croatian-roads-71")).toMatchObject({
    name: "Zadar",
    spot: "Harbor",
    zone: "Europe/Zagreb",
    fullPicture: "https://www.hak.hr/info/kamere/71.jpg",
  });
  expect(findRoad("road-south-tyrol-gra-cam1")).toMatchObject({
    name: "Graun im Vinschgau",
    zone: "Europe/Rome",
    fullPicture: "https://www.ras.bz.it/fileadmin/Webcams/sorted/gra/cam1/latest.webp",
    isWhole: true,
  });
  expect(findRoad("road-bohemian-forest-kvilda")).toMatchObject({
    zone: "Europe/Prague",
    fullPicture: "https://camdata.sumava.eu/kvilda/1024/last.jpg",
  });
  expect(findRoad("road-vosges-webcam68-colschlucht")).toMatchObject({
    zone: "Europe/Paris",
    fullPicture: "https://inforoute.alsace.eu/webcam68/ColSchlucht/lastimage.jpeg",
  });
  expect(findRoad("road-szczecin-kamera-um-um-przod-1k3")).toMatchObject({
    zone: "Europe/Warsaw",
    fullPicture: "https://kamery.um.szczecin.pl/kamera_um/um_przod_1k3.jpg",
  });
  expect(findRoad("road-zernez-ca-c4-briw0-02-snp-zernez")).toMatchObject({
    zone: "Europe/Zurich",
    fullPicture: "https://webcam.nationalpark.ch/cam/CA-C4-BRIW0-02/snp_zernez.jpg",
  });
  expect(findRoad("road-swiss-valleys-grimsel")).toMatchObject({
    zone: "Europe/Zurich",
    fullPicture: "https://www.hotel-grimselpass.ch/webcams/grimsel.jpg",
    source: { name: "Hotel Grimsel Passhöhe" },
  });
  expect(findRoad("road-gotthard-h-osg-017-200-s-kam-001-sued")).toMatchObject({
    zone: "Europe/Zurich",
    fullPicture: "https://webcam.afbn.ch/H_OSG_017,200_S_KAM_001_Sued.jpg",
  });
});

test("the pictures of North America stand at the address of their source", () => {
  expect(findRoad("road-british-columbia-10")).toMatchObject({
    name: "Fort St. John",
    fullPicture: "https://www.drivebc.ca/images/10.jpg",
  });
  expect(findRoad("road-iowa-metro-80tv010hd")).toMatchObject({
    name: "Council Bluffs",
    zone: "America/Chicago",
    fullPicture: "https://atmsqf.iowadot.gov/snapshots/public/metro/80tv010hd.jpeg",
  });
  expect(findRoad("road-austin-1042")).toMatchObject({
    name: "Austin",
    zone: "America/Chicago",
    fullPicture: "https://cctv.austinmobility.io/image/1042.jpg",
  });
});

test("the pictures of Nova Scotia stand at the address of their source, and show whole", () => {
  // The province forbids a change of its pictures.
  expect(findRoad("road-nova-scotia-canso-causeway-1")).toMatchObject({
    name: "Port Hastings",
    zone: "America/Halifax",
    fullPicture: "https://novascotia.ca/tran/webcam/secure/images/rwis_cam/Canso%20Causeway_1.jpg",
    isWhole: true,
  });
});

test("the pictures of Minnesota, Colorado and Virginia stand at the address of their source", () => {
  expect(findRoad("road-minnesota-c645")).toMatchObject({
    name: "Blaine",
    spot: "I-35W northbound, at Sunset Rd",
    zone: "America/Chicago",
    fullPicture: "https://public.carsprogram.org/cameras/MN/C645",
  });
  // The last picture of a video. It is a card when the video is down.
  expect(findRoad("road-colorado-snapshots-025s25330cam1rhs")).toMatchObject({
    name: "Johnstown",
    zone: "America/Denver",
    fullPicture: "https://cocam.carsprogram.org/Snapshots/025S25330CAM1RHS.flv.png",
    cardWidth: 1920,
  });
  // A plain picture. A good one can be as wide as that card.
  const plain = findRoad("road-colorado-cellular-009s04700cam1rhs-e");
  expect(plain.name).toBe("Hartsel");
  expect(plain.fullPicture).toBe("https://cocam.carsprogram.org/Cellular/009S04700CAM1RHS-E.jpg");
  expect(plain.cardWidth).toBeUndefined();
  expect(findRoad("road-virginia-salemi81mm1633")).toMatchObject({
    zone: "America/New_York",
    fullPicture: "https://snapshot.vdotcameras.com/thumbs/SalemI81MM1633.flv.png",
    cardWidth: 1920,
  });
});

test("the videos of New York, Nevada and the states that refuse scripts stand at the address of their source", () => {
  expect(findRoad("road-new-york-7-r10-248")).toMatchObject({
    zone: "America/New_York",
    fullPicture: null,
    video: "https://s7.nysdot.skyvdn.com/rtplive/R10_248/playlist.m3u8",
  });
  expect(findRoad("road-wisconsin-1-cctv-49-0011")).toMatchObject({
    zone: "America/Chicago",
    fullPicture: null,
    video: "https://cctv1.dot.wi.gov/rtplive/CCTV-49-0011/playlist.m3u8",
  });
  // The middle of Tennessee has the time of Chicago, and the east the time of New York.
  expect(findRoad("road-tennessee-r3-103")).toMatchObject({
    name: "Nashville",
    zone: "America/Chicago",
    fullPicture: "https://tnsnapshots.com/thumbs/R3_103.flv.png",
    video: "https://mcleansfs1.us-east-1.skyvdn.com/rtplive/R3_103/playlist.m3u8",
  });
  expect(findRoad("road-tennessee-r1-081")).toMatchObject({ zone: "America/New_York" });
  expect(findRoad("road-michigan-semtoc-cam-006")).toMatchObject({
    zone: "America/Detroit",
    fullPicture: "https://micamerasimages.net/thumbs/semtoc_cam_006.flv.jpg",
  });
});

test("the pictures and videos of the south of the United States stand at the address of their source", () => {
  expect(findRoad("road-georgia-24709")).toMatchObject({
    name: "Covington",
    spot: "I-20 E at SR-142, mile 93",
    zone: "America/New_York",
    fullPicture: "https://511ga.org/map/Cctv/24709",
  });
  expect(findRoad("road-florida-chan-259-h")).toMatchObject({
    name: "Miami",
    spot: "I-95 at Southwest 26th Road",
    zone: "America/New_York",
    fullPicture: "https://images-dis.divas.cloud/DGI/chan-259_h.jpg",
  });
  // The west of the panhandle has the time of Chicago.
  expect(findRoad("road-florida-chan-7779-h")).toMatchObject({
    name: "DeFuniak Springs",
    zone: "America/Chicago",
  });
  expect(findRoad("road-houston-1310")).toMatchObject({
    name: "La Porte",
    zone: "America/Chicago",
    fullPicture: "https://www.houstontranstar.org/snapshots/cctv/1310.jpg",
    isWhole: true,
  });
});

test("the pictures of KC Scout and Nebraska stand at the address of their source", () => {
  expect(findRoad("road-kc-scout-k069nbc-38")).toMatchObject({
    name: "Lenexa",
    fullPicture: "https://www.kcscout.net/TransSuite.VCS.CameraSnapshots/K069NBC-38.jpg",
    cardWidth: 320,
  });
  expect(findRoad("road-nebraska-vid-003081127-04")).toMatchObject({
    name: "Humphrey",
    zone: "America/Chicago",
    fullPicture: "https://public.carsprogram.org/cameras/NE/Snapshots/vid-003081127-04.jpg",
  });
  // The west of the state has the time of the mountains.
  expect(findRoad("road-nebraska-vid-005080014-02")).toMatchObject({
    name: "Kimball",
    zone: "America/Denver",
  });
});

test("the pictures of North Dakota and South Dakota stand at the address of their source", () => {
  expect(findRoad("road-north-dakota-us85rp126-3longxbridgesouth")).toMatchObject({
    name: "Watford City",
    spot: "US 85, mile 126, Long X Bridge, looking south",
    fullPicture: "https://www.dot.nd.gov/travel-info/cameras/US85RP126.3LongxBridgeSouth.jpg",
    cardWidth: 640,
  });
  expect(findRoad("road-south-dakota-csddwd-1")).toMatchObject({
    name: "Deadwood",
    fullPicture: "https://sd.cdn.iteris-atis.com/camera_images/CSDDWD/1/latest.jpg",
  });
});

test("the pictures of Rhode Island stand at the address of their source", () => {
  expect(findRoad("road-rhode-island-195-03-3-e-cam---rt-114")).toMatchObject({
    name: "East Providence",
    zone: "America/New_York",
    fullPicture: "https://www.dot.ri.gov/img/travel/camimages/195_03.3_E_CAM%20-%20Rt%20114.jpg",
  });
});

test("the cameras of the northern states and of Canada stand at the address of their source", () => {
  expect(findRoad("road-indiana-indot-519-jioce--f35c9uxsw")).toMatchObject({
    name: "Chesterton",
    zone: "America/Chicago",
    fullPicture: "https://public.carsprogram.org/cameras/IN/INDOT_519_JIocE_-f35C9UxSw.flv.png",
  });
  expect(findRoad("road-massachusetts-1493")).toMatchObject({
    name: "Boston",
    fullPicture: "https://public.carsprogram.org/cameras/MA/1493-fullJpeg.jpg",
  });
  expect(findRoad("road-missouri-ozarks-cam38")).toMatchObject({
    name: "Springfield",
    fullPicture: null,
    video: "https://s2.ozarkstrafficoneview.com/rtplive/CAM38/playlist.m3u8",
  });
  expect(findRoad("road-missouri-6ae605e8ad364-100---s-boyle-ave").video).toBe(
    "https://6ae605e8ad364.streamlock.net/live/100_%40_S_Boyle_Ave.stream/playlist.m3u8",
  );
  expect(findRoad("road-houston-1002").fullPicture).toBe(
    "https://www.houstontranstar.org/snapshots/cctv/1002.jpg",
  );
  // The sign in this picture says Marguerite.
  expect(findRoad("road-ottawa-371")).toMatchObject({
    spot: "McArthur and Marguerite",
    fullPicture: "https://traffic.ottawa.ca/camera?id=371",
    cardWidth: 704,
  });
  expect(findRoad("road-saskatchewan-14")).toMatchObject({
    name: "Clavet",
    spot: "Highway 16",
    fullPicture: "https://hotline.gov.sk.ca/map/Cctv/14",
  });
  expect(findRoad("road-roads-of-montana-301120-00-01").fullPicture).toBe(
    "https://mt.cdn.iteris-atis.com/rwis_images/301120-00-01.jpg",
  );
});

test("the pictures of Wyoming, Puerto Rico and CAMNET stand at the address of their source", () => {
  const summit = findRoad("road-wyoming-i80summit-1");
  expect(summit).toMatchObject({ spot: "I-80, Summit, looking west", zone: "America/Denver" });
  // The mile marker 323 of I-80, between Laramie and Cheyenne.
  expect(summit.latitude).toBeCloseTo(41.23, 1);
  expect(summit.longitude).toBeCloseTo(-105.44, 1);
  expect(summit.fullPicture).toMatch(
    /^https:\/\/www\.wyoroad\.info\/web-cam\/cache\?ref=[A-Za-z0-9]+(%3D)*$/,
  );
  expect(findRoad("road-puerto-rico-cctv-minillas-pr-22")).toMatchObject({
    name: "San Juan",
    fullPicture: "https://its.act.pr.gov/images/cameras/CCTV_Minillas_PR-22.jpg",
  });
  expect(findRoad("road-camnet-mtwash")).toMatchObject({
    name: "Conway",
    fullPicture: "https://hazecam.net/images/main/mtwash.jpg",
  });
});

test("the west of North Dakota and South Dakota has the time of the mountains", async () => {
  const inNorth = await loadRoads("north-dakota");
  const inSouth = await loadRoads("south-dakota");
  const listZones = (cameras, town) => [
    ...new Set(cameras.filter(({ name }) => name === town).map(({ zone }) => zone)),
  ];
  for (const town of ["Dickinson", "Medora", "New Leipzig", "Grassy Butte"]) {
    expect(listZones(inNorth, town), town).toEqual(["America/Denver"]);
  }
  for (const town of ["Bismarck", "New Salem", "Beulah", "Watford City", "Flasher", "Fort Yates"]) {
    expect(listZones(inNorth, town), town).toEqual(["America/Chicago"]);
  }
  expect(listZones(inSouth, "Wall")).toEqual(["America/Denver"]);
  expect(listZones(inSouth, "Murdo")).toEqual(["America/Chicago"]);
});

test("each road camera of Mississippi has a live video, and a picture of its server at the same height", () => {
  expect(findRoad("road-mississippi-hat2-031701")).toMatchObject({
    name: "Hattiesburg",
    spot: "US 49 at Lee Ave, looking north",
    zone: "America/Chicago",
    fullPicture:
      "https://streaminghat2.mdottraffic.com/thumbnail?application=rtplive&streamname=031701.stream&size=1280x720&format=jpg&fitmode=fitheight",
    video: "https://streaminghat2.mdottraffic.com/rtplive/031701.stream/playlist.m3u8",
  });
  const list = lists[ROAD_COUNTRY_NAMES.indexOf("mississippi")];
  expect(list.every(({ video }) => video.endsWith(".stream/playlist.m3u8"))).toBe(true);
});

test("the pictures of Vigo and Catalonia show whole, because their licenses forbid a change", async () => {
  for (const country of ["vigo", "catalonia"]) {
    expect((await loadRoads(country)).every(({ isWhole }) => isWhole)).toBe(true);
  }
});

test("the pictures of Spain, Málaga, New South Wales, Calgary, Surrey, Vigo and Vitoria-Gasteiz stand at the address of their source", () => {
  const getPicture = (id) => findRoad(id)?.fullPicture;
  expect(getPicture("road-spain-1155")).toBe("https://etraffic.dgt.es/camarasEtraffic/1155.jpg");
  expect(getPicture("road-malaga-tv-02")).toBe(
    "https://ctraficomovilidad.malaga.eu/recursos/movilidad/camaras_trafico/TV-02.jpg",
  );
  expect(getPicture("road-new-south-wales-broadway-glebe")).toBe(
    "https://webcams.transport.nsw.gov.au/livetraffic-webcams/cameras/broadway_glebe.jpeg",
  );
  expect(getPicture("road-surrey-tmcnvr01-enc-152-152fg-cam1")).toBe(
    "https://stcameleonprod.blob.core.windows.net/prodcameleon-blob/TMCNVR01/enc_152_152fg_cam1.jpg",
  );
  expect(getPicture("road-calgary-61")).toBe("https://trafficcam.calgary.ca/loc61.jpg");
  expect(getPicture("road-vigo-05")).toBe("https://camaras.vigo.org/webcam/camv2.php?id=05");
  expect(getPicture("road-vitoria-cm06-roi-4")).toBe(
    "https://www.vitoria-gasteiz.org/c11-01w/cameras?action=get&id=CM06_ROI_4",
  );
});

test("a road camera of California has its picture, and a live video when its source has one", () => {
  const list = lists[ROAD_COUNTRY_NAMES.indexOf("california")];
  const withVideo = list.filter(({ video }) => video !== undefined);
  expect(withVideo.length).toBeGreaterThan(500);
  expect(withVideo.length).toBeLessThan(list.length);
  for (const { fullPicture, zone, video } of list) {
    expect(fullPicture).toMatch(
      /^https:\/\/cwwp2\.dot\.ca\.gov\/data\/d\d+\/cctv\/image\/(\w+)\/\1\.jpg$/,
    );
    expect(zone).toBe("America/Los_Angeles");
    if (video !== undefined) {
      expect(video).toMatch(
        /^https:\/\/wzmedia\.dot\.ca\.gov\/D\d+\/[^/]+\.stream\/playlist\.m3u8$/,
      );
    }
  }
});

test("a road camera of a source with pictures and live videos has both, at their addresses", () => {
  const videos = {
    "road-baton-rouge-b24--1":
      /^https:\/\/ITSStreaming(BR|BR2|NO)\.dotd\.la\.gov\/public\/[^/]+\.streams\/playlist\.m3u8$/,
    "road-iowa-metro-80tv010hd":
      /^https:\/\/video\.iowadot\.gov\/hls\/\w+\/80tv010lb\/playlist\.m3u8$/,
    "road-louisiana-100--1":
      /^https:\/\/ITSStreamingBR2\.dotd\.la\.gov\/public\/shr-cam-030\.streams\/playlist\.m3u8$/,
    "road-minnesota-c645":
      /^https:\/\/video\.dot\.state\.mn\.us\/public\/C645\.stream\/playlist\.m3u8$/,
    "road-seattle-1-broad":
      /^https:\/\/61e0c5d388c2e\.streamlock\.net\/live\/1_Broad\.stream\/playlist\.m3u8$/,
    "road-virginia-salemi81mm1633":
      /^https:\/\/media-sfs\d\.vdotcameras\.com\/rtplive\/SalemI81MM1633\/playlist\.m3u8$/,
  };
  for (const [id, address] of Object.entries(videos)) {
    const { fullPicture, video } = findRoad(id);
    expect(fullPicture, id).toMatch(/^https:/);
    expect(video, id).toMatch(address);
  }
});

test("a road camera of Taiwan is asked at most once in a minute, as its source wants", () => {
  const list = lists[ROAD_COUNTRY_NAMES.indexOf("taiwan")];
  for (const { id, fullPicture, everyMinutes } of list) {
    expect(id).toMatch(/^road-taiwan-0\d-[tc]\d/);
    expect(fullPicture).toMatch(/^https:\/\/cctv-ss0\d\.thb\.gov\.tw\/[TC]\d[^/]+\/snapshot$/);
    expect(everyMinutes).toEqual({ day: 1, night: 1 });
  }
});

test("the rivers of the United States each have the time of their own place", () => {
  const list = lists[ROAD_COUNTRY_NAMES.indexOf("american-rivers")];
  const zones = Object.groupBy(list, ({ zone }) => zone);
  expect(Object.keys(zones).toSorted()).toEqual([
    "America/Anchorage",
    "America/Chicago",
    "America/Denver",
    "America/Indiana/Indianapolis",
    "America/Los_Angeles",
    "America/New_York",
    "America/Phoenix",
    "Pacific/Honolulu",
  ]);
  const river = list.find(({ spot }) => spot === "Kickapoo River at La Farge");
  expect(river).toMatchObject({ zone: "America/Chicago" });
  expect(river.fullPicture).toBe(
    "https://usgs-nims-images.s3.amazonaws.com/overlay/WI_Kickapoo_River_at_La_Farge/WI_Kickapoo_River_at_La_Farge_newest.jpg",
  );
});

test("a buoy shows one of the six views of its picture, without the bar below, and has the hour of its longitude", () => {
  expect(findRoad("road-buoys-41040")).toMatchObject({
    before: "in the",
    name: "Atlantic Ocean",
    // 53 degrees west, and the fourth hour begins at 52.5.
    zone: "Etc/GMT+4",
    fullPicture: "https://www.ndbc.noaa.gov/buoycam.php?station=41040",
    isImageOnly: true,
  });
  const views = lists[ROAD_COUNTRY_NAMES.indexOf("buoys")].map(({ crop }) => crop);
  for (const { left, right, bottom } of views) {
    expect(left).toBeGreaterThanOrEqual(0);
    expect(right).toBeGreaterThanOrEqual(0);
    expect(100 - left - right).toBeCloseTo(100 / 6);
    expect(bottom).toBe(12.5);
  }
});

test("the wildfire cameras of California show whole, because their license forbids a change", () => {
  expect(findRoad("road-alert-california-axis-aptos1")).toMatchObject({
    name: "Aptos",
    spot: "Aptos, camera 1",
    zone: "America/Los_Angeles",
    fullPicture:
      "https://cameras.alertcalifornia.org/public-camera-data/Axis-Aptos1/latest-frame.jpg",
    isWhole: true,
    source: { name: "ALERTCalifornia | UC San Diego", shortName: "ALERTCalifornia" },
  });
  const list = lists[ROAD_COUNTRY_NAMES.indexOf("alert-california")];
  expect(list.every(({ isWhole }) => isWhole)).toBe(true);
});

test("a camera of Japan keeps its address, and stands at the picture of its office", () => {
  expect(findRoad("road-japan-shiga-c00154").source.shortName).toBe("Japan MLIT");
  expect(findRoad("road-japan-aomori-001").fullPicture).toBe(
    "https://www2.thr.mlit.go.jp/aomori/roadcctv/001.jpg",
  );
  expect(findRoad("road-japan-kofu-01").fullPicture).toBe(
    "https://www.ktr.mlit.go.jp/koufu/livecamera/CCTV/01/Camera.jpg",
  );
});

test("a source with a long name has a short one that shows whole in the bar", () => {
  const short = ROAD_COUNTRIES.map(({ source }) => source.shortName).filter(Boolean);
  expect(short).toContain("Arizona DOT");
  expect(short.filter((name) => name.length > 22)).toEqual([]);
});

test("the weather stations of Montana and the national parks stand at the address of their source", () => {
  expect(findRoad("road-montana-aceabsar-e")).toMatchObject({
    zone: "America/Denver",
    fullPicture: "https://mesonet.climate.umt.edu/api/photos/aceabsar/e/?web=true",
  });
  expect(findRoad("road-american-parks-air-havo")).toMatchObject({
    before: "in",
    zone: "Pacific/Honolulu",
    fullPicture: "https://www.nps.gov/featurecontent/ard/webcams/images/havolarge.jpg",
  });
  expect(findRoad("road-american-parks-yell-washburn-ne")).toMatchObject({
    zone: "America/Denver",
    fullPicture: "https://www.nps.gov/webcams-yell/washburn_ne.jpg",
  });
});

test("Oregon has the time of the Pacific, and its southeast corner the time of Idaho", () => {
  const list = lists[ROAD_COUNTRY_NAMES.indexOf("oregon")];
  const zoneOf = (words) => list.find(({ spot }) => spot.includes(words)).zone;
  expect(zoneOf("Jordan Valley")).toBe("America/Boise");
  expect(zoneOf("Snake River")).toBe("America/Boise");
  for (const place of ["Nevada State Line", "Sweet Home", "Cabbage Hill"]) {
    expect(zoneOf(place)).toBe("America/Los_Angeles");
  }
  // Two near its north edge: the hill lies in Malheur County, and the bend of the river in Baker County.
  expect(zoneOf("Brogan Hill")).toBe("America/Boise");
  expect(zoneOf("Farewell Bend")).toBe("America/Los_Angeles");
});

test("the far west of Ontario has the time of Manitoba", () => {
  const list = lists[ROAD_COUNTRY_NAMES.indexOf("ontario")];
  const zoneOf = (town) => list.find(({ name }) => name === town).zone;
  expect(zoneOf("Red Lake")).toBe("America/Winnipeg");
  expect(zoneOf("Atikokan")).toBe("America/Atikokan");
  expect(zoneOf("Thunder Bay")).toBe("America/Toronto");
  expect(zoneOf("Kingston")).toBe("America/Toronto");
});

test("Labrador has the time of the Atlantic, and the island and the south coast have their own", () => {
  const list = lists[ROAD_COUNTRY_NAMES.indexOf("newfoundland")];
  const getZone = (name) => list.find((camera) => camera.name === name).zone;
  for (const name of ["Happy Valley-Goose Bay", "Wabush", "Churchill Falls"]) {
    expect(getZone(name)).toBe("America/Goose_Bay");
  }
  for (const name of ["Gander", "St. Anthony", "L'Anse Au Loup"]) {
    expect(getZone(name)).toBe("America/St_Johns");
  }
});

test("the mountains in the southeast of British Columbia have the time of Alberta", () => {
  const list = lists[ROAD_COUNTRY_NAMES.indexOf("british-columbia")];
  const getZones = (name) => [
    ...new Set(list.filter((camera) => camera.name === name).map(({ zone }) => zone)),
  ];
  for (const name of ["Golden", "Cranbrook", "Fernie"]) {
    expect(getZones(name)).toEqual(["America/Edmonton"]);
  }
  for (const name of ["Creston", "Revelstoke", "Kelowna", "Fort St. John"]) {
    expect(getZones(name)).toEqual(["America/Vancouver"]);
  }
});

test("a road camera is near Oslo, and never one of the good ones", () => {
  expect(createCameras(roads).findInTown(OSLO, 25).id).toBe(
    "road-open-views-www-oslohavn-no-webcam-raadhusintranett",
  );
  expect(roads.some(({ isGood }) => isGood)).toBe(false);
});

test("each small town of Italy has its own credit", async () => {
  const towns = await loadRoads("italian-towns");
  const find = (id) => towns.find((camera) => camera.id === `road-italian-towns-${id}`);
  expect(find("locana-telessio1")).toMatchObject({
    zone: "Europe/Rome",
    fullPicture: "https://www.comune.locana.to.it/wcam/telessio1.jpg",
    source: { name: "Comune di Locana", license: "CC BY 4.0" },
  });
  expect(find("torgnon-stpantaleon-webcam")).toMatchObject({
    fullPicture: "https://www.comune.torgnon.ao.it/wcam/StPantaleon_webcam.jpg",
    source: { name: "Comune di Torgnon", license: "public domain" },
  });
});

test("a view of an open list names the owner of its own server", () => {
  expect(findRoad("road-open-views-tukino-nz-latest")).toMatchObject({
    name: "Whakapapa",
    zone: "Pacific/Auckland",
    fullPicture: "https://tukino.nz/latest.jpg",
    source: { name: "tukino.nz", link: "https://tukino.nz/" },
  });
  expect(findRoad("road-dolomites-webcams-ladurns-it-media-webcammobotix").source.name).toBe(
    "webcams.ladurns.it",
  );
  expect(findRoad("road-peaks-of-san-diego-blkrc-e-mobo-c")).toMatchObject({
    zone: "America/Los_Angeles",
    fullPicture: "https://cdn.hpwren.ucsd.edu/RT/blkrc-e-mobo-c.jpg",
    smallPicture: "https://cdn.hpwren.ucsd.edu/RTS/blkrc-e-mobo-c-640.jpg",
  });
});

test("a wide view may be looked around in, and no tool asks for the pictures of Roundshot", () => {
  const top = findRoad("road-panomax-7");
  expect(top).toMatchObject({
    spot: "Großglockner - KFJ-Höhe",
    fullPicture: "https://live-image.panomax.com/cams/7/recent_hd.jpg",
    smallPicture: "https://live-image.panomax.com/cams/7/recent_optimized.jpg",
  });
  expect(top.isWhole).toBeUndefined();
  expect(findRoad("road-roundshot-155")).toMatchObject({
    spot: "The top of Pilatus",
    fullPicture: "https://backend.roundshot.com/cams/155/half",
    isClosedToTools: true,
  });
});

test("Skaping names its pictures by the clock of Paris, one or two hours ahead of UTC", () => {
  const { fullPicture, clock, zone } = findRoad("road-skaping-chamonix-brevent");
  expect(fullPicture).toBe(
    "https://skaping.s3.gra.io.cloud.ovh.net/chamonix/brevent/{year}/{month}/{date}/large/{hour}-{minute}.jpg",
  );
  expect(clock).toMatchObject({ everyMinutes: 10, atMinute: 0 });
  expect([1, 2]).toContain(clock.hoursAhead);
  expect(zone).toBe("Europe/Zurich");
});

test("the harbors of Alta and Båtsfjord take their pictures a minute or two after the others of Skaping", () => {
  const { fullPicture, clock } = findRoad("road-skaping-port-of-alta");
  const winter = { fullPicture, clock: { ...clock, hoursAhead: 1 } };
  const addresses = getClockPictures(winter, Date.parse("2026-12-28T20:40:00Z")).map(
    ({ address }) => address.split("/large/")[1],
  );
  expect(addresses).toEqual(["21-32.jpg", "21-22.jpg", "21-12.jpg"]);
  expect(findRoad("road-skaping-port-of-batsfjord").clock.atMinute).toBe(1);
});

test("the source of the road cameras stands in the list of the sources, once", () => {
  const names = listSources([...roads, ...ROAD_COUNTRIES]).map(({ name }) => name);
  expect(names).toContain("The Norwegian Public Roads Administration");
  expect(names).toContain("Fintraffic / digitraffic.fi");
  expect(names).toContain("Icelandic Road and Coastal Administration (IRCA), road cameras");
  expect(names).toContain("Iowa Department of Transportation");
  expect(names).toContain("Comune di Garessio");
  expect(names).toContain("City of Austin, Texas");
  expect(names.join()).toContain(
    "Contains information licensed under the Open Government Licence – British Columbia",
  );
  expect(new Set(names).size).toBe(names.length);
});

function answer(state) {
  vi.stubGlobal(
    "Image",
    class {
      set src(address) {
        setTimeout(() => this.onload(address));
      }
    },
  );
  vi.stubGlobal("fetch", async () => state());
}
const [first, second, third, fourth] = roads;

test("a camera that is down shows no notice of its source, but counts as failed", async () => {
  answer(() => new Response('{"state":"videoOrImagesUnavailableDueToCameraFault"}'));
  await expect(getFullPicture(first)).rejects.toThrow("is down");
  await expect(getFullPicture(first)).rejects.toMatchObject({ isDown: true });
});

test("a camera that works shows its picture, also when nobody can say that it works", async () => {
  answer(() => new Response('{"state":"videoOrImagesAvailable"}'));
  expect((await getFullPicture(second)).address).toContain(second.fullPicture);
  answer(() => Promise.reject(new TypeError("no line")));
  expect((await getFullPicture(third)).address).toContain(third.fullPicture);
  // The answer starts, and then stops on the way.
  answer(() => new Response(new ReadableStream({ start: (body) => body.error(new Error()) })));
  expect((await getFullPicture(fourth)).address).toContain(fourth.fullPicture);
});

test("the notice of a dead camera of Austin counts as failed, and a real picture shows", async () => {
  const [dead, alive] = roads.filter(({ id }) => id.startsWith("road-austin-"));
  let width = 320;
  vi.stubGlobal(
    "Image",
    class {
      naturalWidth = width;
      set src(_) {
        setTimeout(() => this.onload());
      }
    },
  );
  await expect(getFullPicture(dead)).rejects.toThrow("is down");
  width = 1920;
  expect((await getFullPicture(alive)).address).toContain(alive.fullPicture);
});

// light(x, y): the light of a pixel of the small copy that is judged, 128 x 72.
const paint = (light) =>
  Uint8ClampedArray.from({ length: 128 * 72 * 4 }, (_, i) =>
    light(Math.floor(i / 4) % 128, Math.floor(i / 4 / 128)),
  );
const BLACK = paint(() => 0);

test("a picture is black with the bar of its source, but not with one lamp or in fog", () => {
  expect(isBlack(BLACK)).toBe(true);
  expect(isBlack(paint((x, y) => (y >= 67 ? 200 : 3)))).toBe(true);
  expect(isBlack(paint((x, y) => (x === 60 && y === 30 ? 90 : 3)))).toBe(false);
  expect(isBlack(paint(() => 150))).toBe(false);
});

test("the white card of California is seen by its light, and a road in snow is no card", () => {
  const isInWords = (x, y) => x > 20 && x < 108 && y > 22 && y < 44 && (x + y) % 3 === 0;
  expect(isWhiteCard(paint((x, y) => (y >= 67 ? 90 : isInWords(x, y) ? 20 : 255)))).toBe(true);
  expect(isWhiteCard(paint((x, y) => (y < 45 ? 225 : x < 40 ? 250 : 120)))).toBe(false);
  expect(isWhiteCard(BLACK)).toBe(false);
});

test("a black picture of British Columbia counts as failed, and a good one tells its time", async () => {
  const [dead, alive] = roads.filter(({ id }) => id.startsWith("road-british-columbia-"));
  let pixels = BLACK;
  vi.stubGlobal(
    "Image",
    class {
      decode = async () => {};
    },
  );
  vi.stubGlobal("document", {
    createElement: () => ({
      getContext: () => ({ drawImage() {}, getImageData: () => ({ data: pixels }) }),
    }),
  });
  const expires = "Fri, 25 Dec 2026 10:00:00 GMT";
  vi.stubGlobal("fetch", async () => new Response("picture", { headers: { expires } }));
  await expect(getFullPicture(dead)).rejects.toMatchObject({ isDown: true });
  pixels = paint((x) => x);
  expect((await getFullPicture(alive)).takenAtMs).toBe(Date.parse(expires));
});

test("the pictures of England, Wallonia and Valencia stand at the address of their source", () => {
  expect(findRoad("road-england-06192")).toMatchObject({
    spot: "M6, junction 13 to 12",
    zone: "Europe/London",
    fullPicture: "https://public.highwaystrafficcameras.co.uk/cctvpublicaccess/images/06192.jpg",
  });
  expect(findRoad("road-north-east-england-nc-b1318d1")).toMatchObject({
    name: "Newcastle upon Tyne",
    source: { license: "Open Government Licence v3.0" },
    fullPicture: "https://www.netraveldata.co.uk/api/v1/cctv/images/NC_B1318D1.jpg",
  });
  expect(findRoad("road-wallonia-12")).toMatchObject({
    spot: "A27, Francorchamps",
    fullPicture: "https://trafiroutes.wallonie.be/images_uploaded/cameras/12.jpg",
    cardWidth: 330,
  });
  expect(findRoad("road-valencia-estacions-c07m104e01-sonejan")).toMatchObject({
    name: "Soneja",
    fullPicture: "https://www.avametnuvol.es/estacions/c07m104e01/sonejaN.jpg",
    isWhole: true,
  });
});

test("a camera over Brownrice has its video next to its picture, and one with a video that must not show has only its picture", () => {
  const getPictures = (country, id) => getRoadPictures(country, [id]);
  expect(getPictures("ski-areas", "okemo/okemosummit")).toMatchObject({
    fullPicture: "https://player.brownrice.com/snapshot/okemosummit",
    video: "https://streamer3.brownrice.com/okemosummit/okemosummit.stream/main_playlist.m3u8",
  });
  expect(getPictures("open-views", "player.brownrice.com/snapshot/bcspruce")).toMatchObject({
    fullPicture: "https://player.brownrice.com/snapshot/bcspruce",
    video: "https://live3.brownrice.com:444/bcspruce/bcspruce.stream/main_playlist.m3u8",
  });
  expect(
    getPictures("towns-of-north-america", "player.brownrice.com/snapshot/rugbycam1").video,
  ).toMatch(/\/rugbycam1\.stream\/main_playlist\.m3u8$/);
  for (const [country, id] of [
    ["ski-areas", "angel-fire/afrakesrider"],
    ["ski-areas", "jackson-hole/codybowl"],
    ["ski-areas", "taos/tsvlonestar"],
    ["open-views", "player.brownrice.com/snapshot/bcmccoy"],
  ]) {
    expect(getPictures(country, id), id).not.toHaveProperty("video");
  }
});

test("a picture on the server of a company names the owner of the camera", () => {
  const getName = (id) => getRoadPictures("open-views", [id]).source.name;
  expect(getName("api.yellow.camera/feed/7JIEUKFXU/latest.jpg")).toBe(
    "Swiss Federal Railways (SBB)",
  );
  expect(getName("www.goerlitz.de/webcamsab/altstadtbruecke-zgorzelec.jpg")).toBe("goerlitz.de");
});

test("a camera of foto-webcam.eu from the long list keeps the rules of the source", () => {
  expect(findRoad("road-foto-webcam-furkajoch")).toMatchObject({
    spot: "Furkajoch, to the west",
    zone: "Europe/Vienna",
    fullPicture: "https://www.foto-webcam.eu/webcam/furkajoch/current/720.jpg",
    page: "https://www.foto-webcam.eu/webcam/furkajoch/",
    isWhole: true,
  });
});

test("a camera of feratel has a small picture, and opens in the player of feratel", () => {
  expect(findRoad("road-feratel-5630")).toMatchObject({
    spot: "Adlerlounge, Cimaross",
    zone: "Europe/Berlin",
    fullPicture:
      "https://wtvthmb.feratel.com/thumbnails/5630.jpeg?t=38&dcsdesign=WTP_opendatahubsuedtirol&design=v5",
    ownPlayer: "https://webtv.feratel.com/webtv/?design=v5&cam=5630",
    isWhole: true,
    isClosedToTools: true,
  });
});

test("a weather camera of Valencia stands on the server of AVAMET, or on the one that its number names", () => {
  expect(findRoad("road-valencia-estacions-benimaurell-benimaurell").fullPicture).toBe(
    "https://www.avametnuvol.es/estacions/benimaurell/benimaurell.jpg",
  );
  expect(findRoad("road-valencia-oratge-es-webcams-c05m028e07-webcam3-webcam").fullPicture).toBe(
    "https://oratge.es/webcams/c05m028e07/webcam3/webcam.jpg",
  );
});

test("the airfields of Europe name the owner of the picture, and Viewsurf has a picture and a video", () => {
  expect(findRoad("road-airfields-of-europe-www-geilolufthavn-no-west")).toMatchObject({
    name: "Geilo",
    zone: "Europe/Oslo",
    source: { name: "geilolufthavn.no" },
    fullPicture: "https://www.geilolufthavn.no/West.jpg",
  });
  const folder =
    "https://ds2-cache.quanteec.com/contents/encodings/live/aa29e970-6a9c-4f66-3437-3330-6d61-63-8898-aa10faedf4f4d";
  expect(
    findRoad("road-viewsurf-aa29e970-6a9c-4f66-3437-3330-6d61-63-8898-aa10faedf4f4d"),
  ).toMatchObject({
    name: "Nancy",
    spot: "Place Stanislas",
    zone: "Europe/Paris",
    fullPicture: `${folder}/poster.jpg`,
    video: `${folder}/master.m3u8`,
  });
});
