// Copies the newest pictures of the national parks of Japan next to the built page, with their times in parks/parks.json. Their source
// names each picture anew, on a page that another site may not read. The job in .github/workflows/deploy-pages.yml runs it with each
// build, and once an hour while it is day in Japan.
//
//   node tools/copy-parks.js <folder of the built page> [address of the live site]
import { CAMERAS_OF_JAPANESE_PARKS } from "../src/cameras/japan/parks.js";
import { copyParks } from "./park-copies.js";

const [folder, site] = process.argv.slice(2);
if (folder === undefined) {
  throw new Error("Which folder? The first lines of this file say how to run it.");
}
await copyParks(CAMERAS_OF_JAPANESE_PARKS, folder, site);
