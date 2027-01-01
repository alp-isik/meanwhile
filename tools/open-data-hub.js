// Reads the list of webcams of the Open Data Hub (NOI Techpark, South Tyrol, CC0). Two lists come from it: feratel.json and
// dolomites.json.
//
// webcams.json: https://tourism.api.opendatahub.com/v1/WebcamInfo?pagesize=3000&pagenumber=1
import { readList } from "./road-pictures.js";

const FERATEL = /feratel\.com\/.*(?:thumbnails\/|cam=)(\d+)/;

// "http://webcams.ladurns.it/media/WebcamMobotix.jpg?_ga=1.1363" is webcams.ladurns.it/media/WebcamMobotix.jpg.
export const readId = (address) =>
  (address ?? "").replace(/^https?:\/\//, "").replace(/\?_ga=.*$/, "");

// { title, latitude, longitude, address, feratel }. address: its first picture. feratel: its number there, or null.
function toCamera({ Shortname, Detail, GpsInfo, ImageGallery, WebCamProperties }) {
  const { Latitude, Longitude } = GpsInfo[0];
  const title = (Detail.en ?? Detail.de ?? Detail.it)?.Title ?? Shortname;
  const pictures = (ImageGallery ?? []).map(({ ImageUrl }) => ImageUrl).filter(Boolean);
  const { StreamUrl, WebcamUrl } = WebCamProperties;
  const numbers = [...pictures, StreamUrl, WebcamUrl].map((link) => FERATEL.exec(link ?? "")?.[1]);
  return {
    title: title.replace(/\s+/g, " ").trim(),
    latitude: Latitude,
    longitude: Longitude,
    address: pictures[0] ?? null,
    feratel: numbers.find(Boolean) ?? null,
  };
}

// places: { the number at feratel, or the address of the picture: [latitude, longitude] }, for a camera with no place in the list, or a
// wrong one. The others without one stay out.
export async function readWebcams(folder, places = {}) {
  const { Items } = await readList(folder, "webcams.json");
  return Items.filter(({ Active, GpsInfo }) => Active && GpsInfo?.length > 0)
    .map(toCamera)
    .map((camera) => {
      const [latitude, longitude] = places[camera.feratel ?? readId(camera.address)] ?? [
        camera.latitude,
        camera.longitude,
      ];
      return { ...camera, latitude, longitude };
    })
    .filter(({ latitude, longitude }) => latitude !== 0 && longitude !== 0);
}
