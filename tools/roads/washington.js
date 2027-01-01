// src/cameras/roads/washington.json: the road, ferry and airport cameras of the Washington State Department of Transportation, for who
// looks up their own town.
//
// list.json: https://data.wsdot.wa.gov/mobile/Cameras.js, the list of its own app
import { readList } from "../road-pictures.js";
import { nameTown, toPlainWords } from "../road-rows.js";

// The other hosts belong to Oregon, to airports and to towns.
const PICTURES = "https://images.wsdot.wa.gov/";

// The notice "This image is currently unavailable" comes in the widths of real pictures, also with the name of the camera on it, and
// "Snapshots from this camera are currently unavailable" is nearly white. No real picture is so light with so much contrast.
const isNotice = ({ bright, contrast }) => (bright >= 165 && contrast >= 80) || bright > 220;
// Black, with a small "No video" in the corner.
const isBlack = ({ bright, sharp }) => bright <= 22 && sharp < 10;

const BAD_VIEWS = [
  // Homes along a street, two pictures in one, or only the lanes of a ferry from above.
  /fauntleroy|edmonds\/holding|BremertonHolding/i,
  // A pole, a pillar or a sign in front.
  /520vc01013|005vc16687|520vc00419/,
  // Only the ground, or all out of focus.
  /laurier5?\.jpg|014vc00376|432vc00764|202vc01300|532vc00401/,
  // Grey or black with only a name on it.
  /512vc00371|017vc11222|ShermanPass-2/,
];

const getId = ({ url }) => url.replace(PICTURES, "");

// "I-5 at MP 256.3: Meridian St" gives "I-5 at mile 256, Meridian St".
const nameSpot = (title) =>
  toPlainWords(
    title
      .replace(/\bMP ([\d.]+)/g, (all, mile) => `mile ${Math.round(mile)}`)
      .replace(/^WSF /, "Ferry terminal, ")
      .replace(/ ?: /, ", "),
  );

function toRow(camera) {
  const [latitude, longitude] = [camera.lat, camera.lon].map((degrees) =>
    Number(degrees.toFixed(4)),
  );
  return [
    getId(camera),
    nameTown({ latitude, longitude }) ?? "Washington",
    nameSpot(camera.title),
    latitude,
    longitude,
  ];
}

export default {
  read: async (folder) => (await readList(folder, "list.json")).cameras.items,
  pickCameras: (cameras) =>
    cameras.filter(({ url }) => url.startsWith(PICTURES) && /\.jpg$/i.test(url)),
  isNight: true,
  isCard: (picture) => isNotice(picture) || isBlack(picture),
  getId,
  getAddress: ({ url }) => url,
  pickViews: (cameras) =>
    cameras.filter((camera) => !BAD_VIEWS.some((view) => view.test(getId(camera)))),
  toRow,
  // The city of Seattle has a list of its own.
  otherList: "seattle",
};
