// Writes station.json, the orbit of the space station, from the public track that NASA gives out (no key needed). The job in
// .github/workflows/deploy-pages.yml runs it with each build, and at least once a day. When NASA does not answer, the newest orbit that
// we have stays: the one on the site, or the one in public/.
//
//   node tools/build-orbit.js <file to write> [address of the last station.json]
import fs from "node:fs/promises";
import { readOrbit } from "../src/station/orbit.js";
import { fitOrbit, readTrack } from "./orbit-fit.js";

const TRACK =
  "https://nasa-public-data.s3.amazonaws.com/iss-coords/current/ISS_OEM/ISS.OEM_J2K_EPH.txt";
const ANSWER_MS = 60 * 1000;

const [out, lastAddress] = process.argv.slice(2);
if (out === undefined) {
  throw new Error("Which file? The first lines of this file say how to run it.");
}

async function ask(address) {
  const answer = await fetch(address, { signal: AbortSignal.timeout(ANSWER_MS) });
  if (!answer.ok) {
    throw new Error(`${address}: ${answer.status}`);
  }
  return answer.text();
}

const askNasa = async () => fitOrbit(readTrack(await ask(TRACK)), new Date());

// The one on the site, when it is newer than the one that is here.
async function takeLast() {
  const here = readOrbit(JSON.parse(await fs.readFile(out, "utf8")));
  const last = JSON.parse(await ask(lastAddress));
  const orbit = readOrbit(last);
  return orbit !== null && orbit.atMs > here.atMs ? last : null;
}

const orbit = await askNasa().catch((error) => {
  console.log(`No new orbit, the last one stays. ${error.message}`);
  return lastAddress === undefined ? null : takeLast();
});
if (orbit !== null) {
  await fs.writeFile(out, `${JSON.stringify(orbit)}\n`);
  console.log(`The orbit of ${orbit.at}.`);
}
