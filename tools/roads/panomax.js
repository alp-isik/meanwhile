// src/cameras/roads/panomax.json: the wide views of Panomax, mountains, lakes, ski areas, beaches and towns, most of them in the Alps.
//
// webcams.json: https://api.panomax.com/1.0/instances/lists/public, the open list of all its cameras with their places.
import { readList } from "../road-pictures.js";
import { nameTown, nameView } from "../road-rows.js";
import { findZone } from "../webcam-zone.js";

const IN_ANOTHER_LIST = /^live-image\.panomax\.com\/cams\/(\d+)\//;
// Their pictures were older than a day on 2026-12-27.
const OLD = new Set(
  "334 619 643 675 683 807 841 879 909 970 1045 1055 1225 1346 1353 1386 1399 1436 1459 1498 1583 1603 1630 1718 1731 1753 1755 1831 1832 1833 1871 2010 2168 2195 2202 2208 2212 2226 2249 2262 2274 2412 2416 2448 2506 2693 2742 2889 2901 2959 3022 3303 3583 3657 3690 3828 4000 4290 4374 5201 5240 5330 5419 5813 5984 6099 6530 7006 9015 9050 9105 9495 9535 10713 11064 11285 11734 13335"
    .split(" ")
    .map(Number),
);
// It looks at the pools of a hotel.
const LEFT_OUT = new Set([964]);

export default {
  async read(folder) {
    const { default: dolomites } = await import("../../src/cameras/roads/dolomites.json", {
      with: { type: "json" },
    });
    const taken = new Set(dolomites.map(([id]) => Number(IN_ANOTHER_LIST.exec(id)?.[1])));
    return (await readList(folder, "webcams.json")).filter(({ camId }) => !taken.has(camId));
  },
  // A ship moves, and has no country.
  pickCameras: (cameras) =>
    cameras.filter(
      ({ camId, country, tourCam }) =>
        country !== null && !tourCam && !OLD.has(camId) && !LEFT_OUT.has(camId),
    ),
  toRow({ camId, name, city, ...place }) {
    const [latitude, longitude] = [Number(place.latitude), Number(place.longitude)];
    const spot = { latitude, longitude };
    const town = nameTown(spot) ?? city;
    return [String(camId), town, nameView(name, town), latitude, longitude, findZone(spot)];
  },
};
