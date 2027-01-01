// The one check for new cameras. It takes a list of leads, and says for each one "in", "by hand" or "out", with the reason. It asks one
// question at a time to each host, and many hosts at the same time. leads/ holds its parts, from the cheapest question to the dearest:
// the address, the place and the name (lead-list.js), robots.txt (robots.js, ask-hosts.js), then the picture or the video itself
// (look-at-lead.js), with a second look later (look-at-all.js).
//
//   node tools/check-leads.js <leads.json> <folder> [--source=name] [--near=150] [--again=5]
//
// leads.json: rows of [source, country, kind, name, latitude, longitude, address], objects with these names, or { id: address } of a road
// list. --source: only the leads of this source. --near: so many meters around one of ours count as ours, 0 to turn it off.
// --on-a-point: so many leads of one host may stand at one point. --again: minutes until the second look, 0 for none.
// --at-once: hosts at the same time. --pause: milliseconds between two questions to one host.
//
// The folder gets verdicts.json, sheet-in-1.jpg and so on with the id on each picture, and sheet-by-hand-1.jpg. looks.jsonl and hosts.jsonl
// hold each answer, so a stopped run goes on there: take them away for a new look. For { id: address } it writes pictures.json, which
// road-pictures.js and road-look.js read. It needs Python with Pillow, and ffmpeg for a frame of a video.
//
// It does not see homes, people, screens in the picture or a wrong place: look at each sheet.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { openApp } from "./app-modules.js";
import { SILENT, makeAsker } from "./leads/ask-hosts.js";
import { checkWithoutQuestions, readLeads } from "./leads/lead-list.js";
import { lookAtAll } from "./leads/look-at-all.js";
import { judgeAll } from "./leads/verdict.js";

const { values, positionals } = parseArgs({
  options: {
    source: { type: "string" },
    near: { type: "string", default: "150" },
    "on-a-point": { type: "string", default: "8" },
    again: { type: "string", default: "5" },
    "at-once": { type: "string", default: "24" },
    pause: { type: "string", default: "500" },
  },
  allowPositionals: true,
});
const [file, folder] = positionals;
if (folder === undefined) {
  throw new Error("Which leads and which folder? The first lines of this file say how to run it.");
}

async function loadOurs() {
  const app = await openApp();
  const { loadAllLists } = await app.ssrLoadModule("/tools/lists.js");
  const { pictures, films } = await loadAllLists();
  await app.close();
  return [...pictures, ...films];
}

const readLines = (name) =>
  fs.existsSync(`${folder}/${name}`)
    ? fs
        .readFileSync(`${folder}/${name}`, "utf8")
        .split("\n")
        .filter(Boolean)
        .map((line) => JSON.parse(line))
    : [];
const addLine = (name, line) => fs.appendFileSync(`${folder}/${name}`, `${JSON.stringify(line)}\n`);

function printTable(verdicts) {
  const hosts = Map.groupBy(verdicts, ({ address }) => URL.parse(address)?.host ?? "no address");
  const rows = [...hosts].map(([host, group]) => {
    const count = (verdict) => group.filter((one) => one.verdict === verdict).length;
    const reasons = Object.entries(
      Object.groupBy(
        group.filter(({ verdict }) => verdict !== "in"),
        ({ reason }) => reason,
      ),
    )
      .sort(([, a], [, b]) => b.length - a.length)
      .map(([reason, { length }]) => `${length} ${reason}`)
      .join(", ");
    return {
      host,
      leads: group.length,
      in: count("in"),
      "by hand": count("by hand"),
      out: count("out"),
      reasons,
    };
  });
  rows.sort((a, b) => b.leads - a.leads);
  for (const { host, reasons, ...numbers } of rows.slice(0, 60)) {
    const counts = Object.entries(numbers).map(([name, count]) => `${count} ${name}`);
    console.log(`${host}: ${counts.join(", ")}${reasons && ` (${reasons})`}`);
  }
  if (rows.length > 60) {
    console.log(`and ${rows.length - 60} hosts with fewer leads, see verdicts.json`);
  }
  const total = Object.entries(Object.groupBy(verdicts, ({ verdict }) => verdict));
  console.log(
    `All ${verdicts.length}: ${total.map(([name, all]) => `${all.length} ${name}`).join(", ")}`,
  );
}

const isJudged = (look) => look && !look.isRefusal && !look.isClosed && !look.needsEyes;

const startedAt = Date.now();
const input = JSON.parse(fs.readFileSync(file, "utf8"));
const isRoadList = !Array.isArray(input);
const leads = readLeads(input).filter(({ source }) => !values.source || source === values.source);
fs.mkdirSync(`${folder}/pictures`, { recursive: true });

const near = Number(values.near);
// A road list is asked again for the cameras that it has, so ours are no reason there.
const ours = isRoadList || near === 0 ? [] : await loadOurs();
const known = checkWithoutQuestions(leads, ours, {
  near,
  mostOnAPoint: Number(values["on-a-point"]),
});
const toAsk = leads.filter(({ id }) => !known.has(id));
console.log(`${leads.length} leads, ${known.size} of them need no question.`);

const looks = Map.groupBy(readLines("looks.jsonl"), ({ address }) => address);
const asker = makeAsker({
  pauseMs: Number(values.pause),
  // Silence can be our own network, so such a host gets a new question.
  known: new Map(readLines("hosts.jsonl").filter(([, { stopped }]) => stopped?.problem !== SILENT)),
  save: (host, state) => addLine("hosts.jsonl", [host, state]),
});
const talk = setInterval(() => console.log(`${looks.size} of ${toAsk.length} looked at`), 60000);
await lookAtAll(toAsk, {
  asker,
  folder,
  looks,
  save: (line) => addLine("looks.jsonl", line),
  atOnce: Number(values["at-once"]),
  againMs: Number(values.again) * 60 * 1000,
});
clearInterval(talk);

const python = (...words) =>
  execFileSync(
    process.platform === "win32" ? "python" : "python3",
    [fileURLToPath(new URL("measure-pictures.py", import.meta.url)), ...words],
    {
      stdio: "inherit",
    },
  );
python("measure", folder);
const pixels = JSON.parse(fs.readFileSync(`${folder}/pixels.json`, "utf8"));
const verdicts = judgeAll(leads, {
  known,
  looks,
  pixels,
  getStopped: (address) => asker.getHost(address).stopped,
}).map((one) => ({ ...one, picture: looks.get(one.address)?.[0].file }));
fs.writeFileSync(`${folder}/verdicts.json`, JSON.stringify(verdicts, null, 1));
if (isRoadList) {
  // Only what a look can tell: nobody takes a camera without a turn, or behind a closed robots.txt, for a dead one.
  const seen = toAsk
    .filter(({ address }) => isJudged(looks.get(address)?.[0]))
    .map(({ id, address }) => {
      const [{ bytes, modified, file: picture }] = looks.get(address);
      const seenPixels = pixels[picture];
      return [id, seenPixels ? { bytes, ...seenPixels, taken: modified ?? undefined } : null];
    });
  fs.writeFileSync(`${folder}/pictures.json`, JSON.stringify(Object.fromEntries(seen)));
}
python("sheets", folder);
printTable(verdicts);
console.log(
  `${Math.round((Date.now() - startedAt) / 1000)} s. Now look at the sheets in ${folder}`,
);
