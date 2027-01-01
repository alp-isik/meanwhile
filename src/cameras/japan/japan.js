// The volcano cameras of Japan, from the Japan Meteorological Agency (no key), and the national parks (parks.js). What each part of a
// camera means stands in ../cameras.js. 87 of the 95 volcano views are in. Not in
// the list: wires in front, and the ones that send no picture.
import { CAMERAS_OF_JAPANESE_PARKS } from "./parks.js";
import views from "./views.json";

const PAGES = "https://www.data.jma.go.jp/vois/data/obs/volcam/volcam.php";
const SOURCE = {
  name: "Japan Meteorological Agency",
  link: "https://www.data.jma.go.jp/vois/data/obs/volcam/volcam.php",
  license: "PDL 1.0",
  licenseLink: "https://www.digital.go.jp/en/resources/open_data/public_data_license_v1.0",
};
// The camera writes its name and the time into the top of the picture, so high in percent. A few write it larger (textHeight in views.json).
const TEXT_HEIGHT = 8;

function toCamera({ station, textHeight = TEXT_HEIGHT, isGood = true, ...view }) {
  return {
    ...view,
    before: "at",
    zone: "Asia/Tokyo",
    smallPicture: null,
    fullPicture: `${PAGES}?VC=${station}`,
    isNamedInPage: true,
    source: SOURCE,
    crop: { top: textHeight },
    isGood,
  };
}

export const CAMERAS_OF_JAPAN = [...views.map(toCamera), ...CAMERAS_OF_JAPANESE_PARKS];
