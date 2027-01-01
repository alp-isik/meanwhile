// For a source with thousands of cameras: what a look at all or a part of them found.
//
// pictures.json in the folder of the source holds each camera that was asked: { id: what readPictures() of road-pictures.js tells }.
// tools/check-leads.js writes it.
import fs from "node:fs/promises";
import { readList } from "./road-pictures.js";

const DAY_MS = 24 * 3600 * 1000;

// addresses: { id: the address of the picture }. Gives a question: is this camera known to be down? The ones that had no turn yet are not.
export async function readDown(folder, addresses, isCard = () => false) {
  await fs.writeFile(`${folder}/addresses.json`, JSON.stringify(addresses));
  const seen = new Map(Object.entries(await readList(folder, "pictures.json").catch(() => ({}))));
  const left = Object.keys(addresses).filter((id) => !seen.has(id)).length;
  if (left > 0) {
    console.log(
      `${left} had no look yet: node tools/check-leads.js ${folder}/addresses.json ${folder}`,
    );
  }
  const times = [...seen.values()].map((picture) => Date.parse(picture?.taken ?? 0));
  const newest = Math.max(...times);
  const isDown = (picture) =>
    picture === null ||
    isCard(picture) ||
    (picture.taken !== undefined && newest - Date.parse(picture.taken) > DAY_MS);
  return (id) => seen.has(id) && isDown(seen.get(id));
}

// The words of a road office in capitals: "OLD KATY RD" gives "Old Katy Rd".
const LOUD = /^(US|SR|SC|SH|FM|CR|IH|BW|NW|NE|SW|SE|HOV|NASA|TIMS|NB|SB|EB|WB|MM|VMS|DMS|CSX|KTA)$/;
export const calmWords = (text) =>
  text
    .replace(/\b[A-Z]{2,}\b/g, (word) =>
      LOUD.test(word) ? word : word[0] + word.slice(1).toLowerCase(),
    )
    .replace(/(\d)(ST|ND|RD|TH)\b/gi, (all, digit, end) => digit + end.toLowerCase());

export const toRowPlace = (latitude, longitude) =>
  [latitude, longitude].map((degrees) => Number(Number(degrees).toFixed(4)));
