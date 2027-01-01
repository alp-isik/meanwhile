// The lists of cameras that refresh-lists.js loads again once a month, each with the files that tools/roads/<name>.js reads.
//
// To add a source: its name, and for each file its address, as the head of tools/roads/<name>.js has them. A source fits when its lists have
// fixed addresses that a script may read. When it needs one page for each camera, or a list of the videos that play, it stays by hand.
//   files: { "list.json": address }. An address, or pages(address, form) for a list on ArcGIS, or fixed(value) for a file that a person made,
//   or withKey(start, name) for a list that wants a key. Without the key in the environment the source keeps its old list.
//   The servers of ArcGIS answer 403 for their robots.txt since December 2026, so they get no more than that question until they open.
//   takesNew: new cameras may come in by themselves. Only for a source whose list holds large roads and nothing else: no script sees a home.
const all = "?where=1%3D1&outFields=*";
const onArcgis = (path) => `https://${path}/FeatureServer/0/query${all}`;

// form: "attributes" gives one array of them, "whole" gives { features }.
const pages = (address, form) => ({ pages: address, form });
const fixed = (value) => ({ fixed: value });
// start: the address up to its key. key: the name of the key in the environment.
const withKey = (start, key) => ({ start, key });
const oneList = (address) => ({ "list.json": address });

const DISTRICTS_OF_CALIFORNIA = Array.from({ length: 12 }, (_, i) => i + 1);

export const OPEN_LISTS = {
  florida: {
    takesNew: true,
    files: oneList(
      pages(
        `${onArcgis("services.arcgis.com/3wFbqsFPLeKqOlIK/ArcGIS/rest/services/FL511_Traffic_Cameras")}&f=json`,
        "attributes",
      ),
    ),
  },
  georgia: {
    takesNew: true,
    files: oneList(withKey("https://511ga.org/api/v2/get/cameras?format=json&key=", "GEORGIA_KEY")),
  },
  california: {
    takesNew: true,
    files: Object.fromEntries(
      DISTRICTS_OF_CALIFORNIA.map((district) => [
        `d${district}.json`,
        `https://cwwp2.dot.ca.gov/data/d${district}/cctv/cctvStatusD${String(district).padStart(2, "0")}.json`,
      ]),
    ),
  },
  taiwan: {
    takesNew: true,
    files: { "list.xml": "https://cctv-maintain.thb.gov.tw/opendataCCTVs.xml" },
  },
  spain: {
    takesNew: true,
    files: {
      "list.xml": "https://nap.dgt.es/datex2/v3/dgt/DevicePublication/camaras_datex2_v37.xml",
    },
  },
  minnesota: {
    takesNew: true,
    files: oneList("https://api-511x-mn.carsprogram.org/cameras/map-features"),
  },
  // Ferries and airfields too.
  washington: { files: oneList("https://data.wsdot.wa.gov/mobile/Cameras.js") },
  colorado: {
    takesNew: true,
    files: oneList("https://api-511x-co.carsprogram.org/cameras/map-features"),
  },
  // Streets of cities too.
  ohio: { files: oneList("https://api.ohgo.com/roadmarkers/cameras") },
  oregon: { files: oneList("https://tripcheck.com/Scripts/map/data/cctvinventory.js") },
  norway: {
    takesNew: true,
    files: oneList(
      "https://ogckart-sn1.atlas.vegvesen.no/datex_3_1/ows?service=WFS&version=1.0.0&request=GetFeature&typeName=datex_3_1%3ACctvSimple&outputFormat=application%2Fjson",
    ),
  },
  "american-rivers": { files: oneList("https://api.waterdata.usgs.gov/nims/v0/cameras") },
  london: { files: oneList("https://api.tfl.gov.uk/Place/Type/JamCam") },
  // still.json: a look at cameras that stand still. Without it they count as cameras that a person left out.
  ontario: {
    files: {
      "list.json": pages(
        `https://services.arcgis.com/wjcPoefzjpzCgffS/arcgis/rest/services/Ontario_511/FeatureServer/2/query${all}&outSR=4326&f=json`,
        "whole",
      ),
      "still.json": fixed([]),
    },
  },
  indiana: {
    takesNew: true,
    files: oneList("https://intg.carsprogram.org/cameras_v1/api/cameras"),
  },
  iowa: {
    takesNew: true,
    files: oneList(
      pages(
        `${onArcgis("services.arcgis.com/8lRhdTsQyJpO52F1/arcgis/rest/services/Traffic_Cameras_View")}&outSR=4326&f=geojson`,
        "whole",
      ),
    ),
  },
  hungary: {
    takesNew: true,
    files: oneList("https://www.utinform.hu/api/public/webcam/all"),
  },
  "north-dakota": {
    takesNew: true,
    files: oneList("https://travelfiles.dot.nd.gov/geojson/cameras/cameras.json"),
  },
  arizona: {
    takesNew: true,
    files: oneList(
      pages(
        `${onArcgis("services6.arcgis.com/clPWQMwZfdWn4MQZ/arcgis/rest/services/ADOT_cameras")}&outSR=4326&f=geojson`,
        "whole",
      ),
    ),
  },
  austin: { files: oneList("https://data.austintexas.gov/resource/b4k4-adkb.json?$limit=2000") },
  nebraska: {
    takesNew: true,
    files: oneList("https://netg.carsprogram.org/cameras_v1/api/cameras"),
  },
  iceland: {
    takesNew: true,
    files: oneList("https://gagnaveita.vegagerdin.is/api/vefmyndavelar2014_1"),
  },
};
