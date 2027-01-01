// src/cameras/roads/vancouver.json: the traffic cameras of the city of Vancouver (Open Government Licence - Vancouver), for who looks up
// their own street.
//
// list.json: https://opendata.vancouver.ca/api/explore/v2.1/catalog/datasets/web-cam-url-links/exports/json, the crossings
// pages/grandview4.htm, and so on: the page of each crossing, its url in the list
import { readList, readText } from "../road-pictures.js";
import { toPlainWords } from "../road-rows.js";

// <img src="cameraimages/GrandviewRupertnorth.jpg" alt="Grandview Hwy and Rupert St - North"
const PICTURE = /src="cameraimages\/([^"]+\.jpg)" alt="([^"]*)"/gi;
const PICTURES = "https://trafficcams.vancouver.ca/cameraimages/";

// Picked by eye on a wet evening. Crossings with homes on the corner, a crowd, a lens that turned to a shop window or to the asphalt, and
// a blur. Of a camera that sends the same picture four times one stays.
const BAD_VIEWS = new RegExp(
  "^(Carnarvon41|Fir05|Kerr54|Knight(North|South)Kingsway|Kingsway(East|West)Knight|Macdonald08|MacdonaldKitsDiv|Marine41|Oak33|" +
    "RenfrewAdanac|RenfrewPandora|Rupert45|Pine12(North|South)|PowellWestGlen|Ross41(North|South)|Rupert03(East|West)|RobsonEast_Hornby|CambieBridgeSouth|CambieNorth_49|Cambie30(East|South)|" +
    "Cambie33(North|East|South)|Commercial1north|McLeanPowellNorth)",
);

async function read(folder) {
  const crossings = await readList(folder, "list.json");
  const all = await Promise.all(
    crossings.map(async ({ name, url, geo_point_2d: { lat, lon } }) => {
      const page = await readText(folder, `pages/${url.split("/").pop()}`);
      return [...page.matchAll(PICTURE)].map(([, file, title]) => ({
        file,
        way: / - (north|east|south|west)\w*\s*$/i.exec(title)?.[1].toLowerCase(),
        name,
        latitude: Number(lat.toFixed(4)),
        longitude: Number(lon.toFixed(4)),
      }));
    }),
  );
  return all.flat();
}

function toRow({ file, name, way, latitude, longitude }) {
  const spot = [toPlainWords(name), way && `looking ${way}`].filter(Boolean).join(", ");
  return [file, "Vancouver", spot, latitude, longitude];
}

export default {
  read,
  isNight: true,
  // "This camera is temporarily out-of-service".
  isCard: ({ width }) => width === 300,
  pickViews: (cameras) => cameras.filter(({ file }) => !BAD_VIEWS.test(file)),
  getId: ({ file }) => file,
  getAddress: ({ file }) => PICTURES + file,
  toRow,
};
