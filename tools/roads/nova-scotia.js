// src/cameras/roads/nova-scotia.json: the highway cameras of the Government of Nova Scotia (free to show for non-commercial use), for who
// looks up their own town.
//
// all.html: https://novascotia.ca/tran/cameras/all.asp, the page with all of them
// The page has no coordinates. They come from the names of Canada (https://geogratis.gc.ca/services/geoname/en/geonames.json, Open
// Government Licence - Canada), so a camera stands at its village, and not at its exact spot by the highway.
import { getRoadPictures } from "../../src/cameras/roads/roads.js";
import { readText } from "../road-pictures.js";

const PICTURE = /\/rwis_cam\/([^"]+)\.jpg"/g;
// The crossed-out camera, for a camera that is down.
const CARD_WIDTH = 200;

// The place of each camera, its road and direction, as they stand in its picture, and where it is. The ones that showed no picture in
// December 2026 are not here: Cochrane Hill, Granite Village, Lincolnville and Westchester.
const VIEWS = {
  Amherst_1: ["Amherst", "Highway 104 north", 45.8334, -64.213],
  Avonport_1: ["Avonport", "Highway 101", 45.1004, -64.2574],
  Bedford_1: ["Bedford", "Highway 102 south", 44.7255, -63.6677],
  Beechville_1: ["Beechville", "Highway 103", 44.6362, -63.6821],
  Bridgetown_1: ["Bridgetown", "Highway 101", 44.8416, -65.2912],
  Bridgewater_1: ["Bridgewater", "Highway 103 south", 44.3775, -64.5186],
  BuckLaw_1: ["Bucklaw", "Highway 105 north", 46.0235, -60.9742],
  "Canso Causeway_1": ["Port Hastings", "Canso Causeway, Highway 4 east", 45.6467, -61.4108],
  "Cape Smokey_1": ["Cape Smokey", "Cabot Trail south", 46.6093, -60.3947],
  "Chester Basin_1": ["Chester Basin", "Highway 103 at Highway 12", 44.5666, -64.3093],
  Coldbrook_1: ["Coldbrook", "Highway 101 at Lovett Road", 45.0647, -64.5854],
  Cornwallis_1: ["Cornwallis", "Highway 101 west", 44.6514, -65.6309],
  "East Bay_1": ["East Bay", "Highway 4 north", 46.0192, -60.3716],
  "Irish Cove_1": ["Irish Cove", "Highway 4 east", 45.8201, -60.6765],
  "Kelly Lake_1": ["Kelly Lake", "Highway 102 south", 44.8734, -63.5854],
  "Kelly's Mountain_1": ["Kelly's Mountain", "Highway 105", 46.2566, -60.5154],
  Kingston_1: ["Kingston", "Highway 101", 44.9871, -64.95],
  "Lake Charlotte_1": ["Lake Charlotte", "Highway 7 west", 44.7678, -62.9501],
  "Lake Echo_1": ["Lake Echo", "Highway 107 west", 44.7359, -63.3887],
  Lequille_1: ["Lequille", "Highway 8", 44.7278, -65.4904],
  Lornevale_1: ["Lornevale", "Highway 104 south", 45.4706, -63.6588],
  Mabou_1: ["Mabou", "Highway 19 south", 46.072, -61.3924],
  "Margaree Harbour_1": ["Margaree Harbour", "Cabot Trail", 46.4392, -61.1091],
  "Marshy Hope_1": ["Marshy Hope", "Highway 4 west", 45.5877, -62.1988],
  Meteghan_1: ["Meteghan", "Highway 101 north", 44.1884, -66.1617],
  Milford_1: ["Milford", "Highway 102 west", 45.041, -63.4384],
  Monastery_1: ["Monastery", "Highway 104 north", 45.6079, -61.6127],
  "Mt Thom_1": ["Mount Thom", "Highway 104 east", 45.5273, -62.966],
  "Mt Uniacke_1": ["Mount Uniacke", "Highway 101", 44.892, -63.8293],
  "Mt William Rd_1": ["Mount William", "Highway 104 at Mount William Road", 45.5921, -62.7119],
  "North Sydney_1": ["North Sydney", "Highway 125", 46.2078, -60.2549],
  Pictou_1: ["Pictou", "Pictou Causeway, Highway 106 south", 45.676, -62.7089],
  Portobello_1: ["Portobello", "Highway 118 north", 44.7393, -63.5505],
  Pubnico_1: ["Pubnico", "Highway 103", 43.7025, -65.7842],
  Pugwash_1: ["Pugwash", "Highway 6 east", 45.8501, -63.6603],
  "River Bourgeois_1": ["River Bourgeois", "Highway 104 east", 45.631, -60.9427],
  "Seal Island_1": ["Boularderie", "Seal Island Bridge, looking west", 46.2322, -60.4925],
  "Seal Island_2": ["Boularderie", "Seal Island Bridge, looking east", 46.2322, -60.4925],
  Springhill_1: ["Springhill", "Highway 104 north", 45.6507, -64.0569],
  Tantallon_1: ["Tantallon", "Highway 103 west", 44.6598, -63.9028],
  Trafalgar_1: ["Trafalgar", "Highway 374", 45.2883, -62.6597],
  "Trunk 12_1": ["New Ross", "Highway 12 south", 44.737, -64.4567],
  Truro_1: ["Truro", "Highway 104 east, by Onslow", 45.365, -63.2798],
  Viewmount_1: ["Viewmount", "Highway 101, Long Point Road north", 45.0863, -64.8039],
  Waverley_1: ["Waverley", "Highway 118 north", 44.7825, -63.5996],
  waverley_2: ["Waverley", "Highway 118 west", 44.7825, -63.5996],
  "Weavers Mountain_1": ["Barneys River Station", "Weavers Mountain, Highway 104", 45.59, -62.25],
  Weymouth_1: ["Weymouth", "Highway 101 south", 44.4115, -65.9958],
  Windsor_1: ["Windsor", "Highway 101 south", 44.9929, -64.1357],
  Yarmouth_1: ["Yarmouth", "Highway 101 north", 43.8387, -66.1152],
};

async function read(folder) {
  const page = await readText(folder, "all.html");
  return [...page.matchAll(PICTURE)].map(([, id]) => id);
}

function toRow(id) {
  const [name, spot, latitude, longitude] = VIEWS[id];
  return [id, name, spot, latitude, longitude];
}

export default {
  read,
  pickCameras: (ids) => ids.filter((id) => VIEWS[id]),
  isNight: true,
  isCard: ({ width }) => width === CARD_WIDTH,
  getId: (id) => id,
  getAddress: (id) => getRoadPictures("nova-scotia", [id]).fullPicture,
  toRow,
};
