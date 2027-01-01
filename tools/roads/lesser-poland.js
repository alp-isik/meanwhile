// src/cameras/roads/lesser-poland.json: the cameras along the regional roads around Krakow, up to the Tatra mountains.
//
// list.json: https://kamery.ezdw.pl/data/kamery.json, the list behind https://kamery.ezdw.pl
import { readList } from "../road-pictures.js";

const getId = ({ id }) => id;

export default {
  read: async (folder) => (await readList(folder, "list.json")).cameras,
  isNight: true,
  getId,
  getAddress: ({ id }) => `https://kamery.ezdw.pl/img/${id}.jpg`,
  toRow: ({ id, road, place, slot, lat, lon }) => {
    const spot = [road && `Road ${road.replace("DW", "")}`, `camera ${slot.replace("cctv", "")}`];
    return [
      id,
      place,
      spot.filter(Boolean).join(", "),
      Number(lat.toFixed(5)),
      Number(lon.toFixed(5)),
    ];
  },
};
