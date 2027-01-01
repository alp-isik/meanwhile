// src/cameras/roads/horizons.json: the rivers, the beaches and the volcano of the Horizons region in New Zealand (its own terms).
//
// list.json: its open map list with the exact place of each camera, "Horizons webcams" on arcgis.com. A few names there are of another
// place, so the words are ours. pictures.json: see ../road-pictures.js.
import { getRoadPictures } from "../../src/cameras/roads/roads.js";
import { readList } from "../road-pictures.js";

// Left out: Tukino, Te Rewa and Otairi (old pictures), Drain (the inside of a box), and the ones that the list calls out of service.
const SPOTS = {
  Foxton: ["Foxton Beach", "Manawatu River by the boat ramp"],
  Opiki: ["Opiki", "the road over the floodway"],
  Moutoa: ["Foxton", "Moutoa floodgates of the Manawatu River"],
  Whanganui: ["Whanganui", "the river mouth and the sea"],
  Akitio: ["Akitio", "the beach"],
  Kauangaroa: ["Kauangaroa", "Whangaehu River at the bridge"],
  Himatangi: ["Himatangi Beach", "the beach"],
  Mangaweka: ["Mangaweka", "Rangitikei River and its cliffs"],
  tangiwai_SH49: ["Tangiwai", "Whangaehu River at State Highway 49"],
  HerbWainui: ["Herbertville", "Wainui River"],
  HerbCoast: ["Herbertville", "Wainui River at the sea"],
  Karioi: ["Karioi", "Whangaehu River in the forest"],
  OreOrePTZ: ["Raetihi", "Mangawhero River at Ore Ore"],
  Teachers_Coll: ["Palmerston North", "Manawatu River"],
  WhanganuiBridge: ["Whanganui", "the city and the river from Durie Hill"],
  Pipiriki: ["Pipiriki", "Whanganui River"],
  Tokorima: ["Ohura", "Ohura River at Tokorima"],
  TeMaire: ["Taumarunui", "Whanganui River at Te Maire"],
  MakinoGates: ["Feilding", "Makino Stream floodgates"],
  Foxtonbar: ["Foxton Beach", "the mouth of the Manawatu River"],
  MakinoDuke: ["Feilding", "Makino Stream at Duke Street"],
  Ohura: ["Ohura", "Mangaroa Stream"],
  WeberRd: ["Dannevirke", "Manawatu River at Weber Road"],
  PakihiRd: ["Ohakune", "Mangawhero River at Pakihi Road"],
  ArawhataUSHokio: ["Levin", "Arawhata Stream at Hokio Beach Road"],
};
const FILE = /^\/media\/webcam\/(\w+)_latest_photo\.jpg/;
// The camera at Ore Ore turns, and its picture has another name than in the list.
const toId = (file) => (file === "Oreore" ? "OreOrePTZ" : file);

export default {
  async read(folder) {
    const { features } = await readList(folder, "list.json");
    return features.map(({ properties, geometry }) => ({
      id: toId(FILE.exec(properties.Image ?? "")?.[1]),
      place: geometry?.coordinates,
    }));
  },
  pickCameras: (cameras) => cameras.filter(({ id, place }) => SPOTS[id] && place),
  getId: ({ id }) => id,
  getAddress: ({ id }) => getRoadPictures("horizons", [id]).fullPicture,
  toRow: ({ id, place: [longitude, latitude] }) => [
    id,
    ...SPOTS[id],
    Number(latitude.toFixed(4)),
    Number(longitude.toFixed(4)),
  ],
};
