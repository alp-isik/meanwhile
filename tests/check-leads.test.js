// The check of new cameras, with small servers on this computer in place of the hosts.
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { makeAsker } from "../tools/leads/ask-hosts.js";
import {
  checkWithoutQuestions,
  findBadAddress,
  findBadName,
  readLeads,
} from "../tools/leads/lead-list.js";
import { lookAtAll } from "../tools/leads/look-at-all.js";
import { isOpenTo, readRobots } from "../tools/leads/robots.js";
import { judgeAll } from "../tools/leads/verdict.js";

const PYTHON = process.platform === "win32" ? "python" : "python3";
const hasPillow = () => spawnSync(PYTHON, ["-c", "import PIL"]).status === 0;

const LIMITS = { near: 150, mostOnAPoint: 8 };
const PIXELS = { width: 640, bright: 90, contrast: 40, sharp: 12 };

let count = 0;
function makePicture() {
  const bytes = Buffer.alloc(40);
  bytes.write("GIF89a");
  bytes.writeUInt32LE((count += 1), 12);
  return bytes;
}
const makeLead = (id, more) => ({
  id: String(id),
  kind: "image",
  name: `Harbor ${id}`,
  latitude: 10 + id * id,
  longitude: 20,
  address: `https://town.test/${id}.jpg`,
  ...more,
});
const reasonOf = (leads, ours = []) =>
  Object.fromEntries(
    [...checkWithoutQuestions(leads, ours, LIMITS)].map(([id, { reason }]) => [id, reason]),
  );

describe("without a question to a server", () => {
  it.each([
    ["http://town.test/a.jpg", "not https"],
    ["https://85.12.3.4:8080/a.jpg", "a bare IP address"],
    ["https://town.test/a.jpg?token=abc", "a lock in the address"],
    ["https://me:secret@town.test/a.jpg", "a lock in the address"],
    ["https://town.test/a.jpg?X-Amz-Signature=1", "a lock in the address"],
    ["town", "no whole address"],
    ["https://town.test/a.jpg?camera=4&monkey=1", null],
  ])("reads the address %s", (address, reason) => {
    expect(findBadAddress(address)).toBe(reason);
  });

  it.each([
    ["Grundschule Nord", true],
    ["Lincoln Elementary", true],
    ["Gotthardtunnel Süd", false],
    ["City pool", true],
    ["中山國小", true],
    ["Liverpool Road", false],
    ["Homestead, looking north", false],
    ["University of Oslo", false],
  ])("reads the name %s", (name, isOut) => {
    expect(findBadName(name) !== null).toBe(isOut);
  });

  it("knows our own by the address and by the place", () => {
    const ours = [
      { id: "roads/a", latitude: 60, longitude: 10, fullPicture: "https://town.test/1.jpg" },
    ];
    const leads = [
      makeLead(1, { address: "https://town.test/1.jpg?t=99" }),
      makeLead(2, { latitude: 60.001, longitude: 10 }),
      makeLead(3, { latitude: 60.002, longitude: 10 }),
    ];
    expect(reasonOf(leads, ours)).toEqual({ 1: "ours already", 2: "one of ours stands there" });
  });

  it("finds places that somebody made up", () => {
    const onAPoint = Array.from({ length: 9 }, (_, i) => makeLead(i, { latitude: 1 }));
    expect(new Set(Object.values(reasonOf(onAPoint)))).toEqual(
      new Set(["many leads at one point"]),
    );
    const onALine = Array.from({ length: 6 }, (_, i) =>
      makeLead(i, { latitude: 1 + i / 100, longitude: 2 + i / 50 }),
    );
    expect(Object.keys(reasonOf(onALine))).toHaveLength(6);
    expect(reasonOf(Array.from({ length: 9 }, (_, i) => makeLead(i)))).toEqual({});
  });

  it("leaves a page to the eyes, and takes the rows of the index", () => {
    const [lead] = readLeads([["osm", "FR", "iframe", "Port", 43.1, 6.2, "https://a.test/x"]]);
    expect(checkWithoutQuestions([lead], [], LIMITS).get("0").verdict).toBe("by hand");
    expect(readLeads({ a7: "https://a.test/7.jpg" })).toEqual([
      { id: "a7", address: "https://a.test/7.jpg" },
    ]);
  });
});

describe("robots.txt", () => {
  const robots = readRobots(
    "User-agent: Googlebot\nDisallow: /\n\nUser-agent: a\nUser-agent: *\nDisallow: /cams/ # closed\nAllow: /cams/open*.jpg$\nCrawl-delay: 2",
  );
  it("takes the part for everybody, and the longest rule", () => {
    expect(robots.pauseSeconds).toBe(2);
    expect(isOpenTo(robots, "https://a.test/other/1.jpg")).toBe(true);
    expect(isOpenTo(robots, "https://a.test/cams/1.jpg")).toBe(false);
    expect(isOpenTo(robots, "https://a.test/cams/open1.jpg")).toBe(true);
    expect(isOpenTo(robots, "https://a.test/cams/open1.jpg?x")).toBe(false);
  });
});

describe("with questions", () => {
  let folder;
  let servers;
  beforeEach(() => {
    folder = fs.mkdtempSync(path.join(os.tmpdir(), "leads-"));
    fs.mkdirSync(`${folder}/pictures`);
    servers = [];
  });
  afterEach(() => {
    servers.forEach((server) => server.close());
    fs.rmSync(folder, { recursive: true });
  });

  // answer(address): { status, headers, body }. Gives the start of its address, and the questions that it got.
  async function startHost(answer) {
    const asked = [];
    let open = 0;
    const host = { asked, mostAtOnce: 0 };
    const server = http.createServer((request, response) => {
      asked.push(request.url);
      host.mostAtOnce = Math.max(host.mostAtOnce, (open += 1));
      const { status = 200, headers = {}, body = "" } = answer(request.url) ?? { status: 404 };
      setTimeout(() => {
        open -= 1;
        response.writeHead(status, headers).end(body);
      }, 5);
    });
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    servers.push(server);
    host.start = `http://127.0.0.1:${server.address().port}`;
    return host;
  }

  const NOW = { "last-modified": new Date(Date.now() - 60000).toUTCString() };
  const sendPicture = (headers = NOW) => ({ headers, body: makePicture() });

  // Gives the verdict and the reason of each lead by its id. looks holds what a run before found.
  async function check(paths, { looks = new Map(), known, againMs = 1, pixels = PIXELS } = {}) {
    const leads = paths.map((address, i) => makeLead(i, { address, name: "" }));
    const hosts = new Map(known);
    const asker = makeAsker({
      pauseMs: 0,
      known: hosts,
      save: (host, state) => hosts.set(host, state),
    });
    await lookAtAll(leads, { asker, folder, looks, save: () => {}, atOnce: 4, againMs });
    const files = [...looks.values()].map(([{ file }]) => [file, pixels]);
    const verdicts = judgeAll(leads, {
      known: new Map(),
      looks,
      pixels: Object.fromEntries(files),
      getStopped: (address) => asker.getHost(address).stopped,
    });
    return {
      looks,
      hosts,
      said: verdicts.map(({ verdict, reason }) => (verdict === "in" ? "in" : reason)),
    };
  }

  it("takes a new picture, one question at a time", async () => {
    const host = await startHost((url) => (url === "/robots.txt" ? null : sendPicture()));
    const { said } = await check([1, 2, 3, 4].map((i) => `${host.start}/${i}.jpg`));
    expect(said).toEqual(["in", "in", "in", "in"]);
    expect(host.mostAtOnce).toBe(1);
    expect(host.asked.filter((url) => url === "/robots.txt")).toHaveLength(1);
  });

  it("asks nothing more when robots.txt answers 403, and skips a closed folder", async () => {
    const locked = await startHost(() => ({ status: 403 }));
    const partly = await startHost((url) =>
      url === "/robots.txt" ? { body: "User-agent: *\nDisallow: /a/" } : sendPicture(),
    );
    const { said } = await check([
      `${locked.start}/1.jpg`,
      `${partly.start}/a/1.jpg`,
      `${partly.start}/b/1.jpg`,
    ]);
    expect(said).toEqual(["closed to our tools", "closed to our tools", "in"]);
    expect(locked.asked).toEqual(["/robots.txt"]);
    expect(partly.asked).toEqual(["/robots.txt", "/b/1.jpg"]);
  });

  it("stops after three bad ones, and at once after a 429", async () => {
    const empty = await startHost(() => ({ status: 404 }));
    const busy = await startHost((url) =>
      url === "/robots.txt" ? null : url === "/9.jpg" ? { status: 429 } : sendPicture(),
    );
    const gone = await check(Array.from({ length: 9 }, (_, i) => `${empty.start}/${i}.jpg`));
    expect(empty.asked).toHaveLength(4);
    expect(gone.said).toContain("the host gives nothing");
    const { said } = await check([9, 1, 2].map((i) => `${busy.start}/${i}.jpg`));
    expect(busy.asked).toEqual(["/robots.txt", "/9.jpg"]);
    expect(new Set(said)).toEqual(new Set(["the host answers 429"]));
  });

  it("says why a picture stays out", async () => {
    const same = makePicture();
    const answers = {
      "/ok.jpg": sendPicture(),
      "/page.jpg": { headers: { "content-type": "text/html" }, body: "<html>" },
      "/heavy.jpg": { headers: NOW, body: Buffer.concat([makePicture(), Buffer.alloc(1.6e6)]) },
      "/closed.jpg": sendPicture({ ...NOW, "cross-origin-resource-policy": "same-origin" }),
      "/old.jpg": sendPicture({ "last-modified": "Fri, 02 Jan 2026 10:00:00 GMT" }),
      "/still.jpg": sendPicture({}),
      "/n1.jpg": { headers: NOW, body: same },
      "/n2.jpg": { headers: NOW, body: same },
      "/n3.jpg": { headers: NOW, body: same },
    };
    const host = await startHost((url) => (url === "/new.jpg" ? sendPicture({}) : answers[url]));
    const names = ["/new.jpg", ...Object.keys(answers)];
    const { said } = await check(names.map((name) => host.start + name));
    expect(Object.fromEntries(names.map((name, i) => [name, said[i]]))).toEqual({
      "/new.jpg": "in",
      "/ok.jpg": "in",
      "/page.jpg": "sends no picture",
      "/heavy.jpg": "too heavy",
      "/closed.jpg": "closed to other websites",
      "/old.jpg": "older than a day",
      "/still.jpg": "did not change between two looks",
      "/n1.jpg": "the same picture as others",
      "/n2.jpg": "the same picture as others",
      "/n3.jpg": "the same picture as others",
    });
  });

  it.each([
    [{ ...PIXELS, bright: 2, contrast: 0 }, "black"],
    [{ ...PIXELS, contrast: 0 }, "one flat color"],
    [{ ...PIXELS, width: 160 }, "too small"],
    [{ ...PIXELS, bright: 8, contrast: 9 }, "too dark or grey to judge"],
    [null, "no whole picture"],
  ])("reads the pixels %o", async (pixels, reason) => {
    const host = await startHost((url) => (url === "/robots.txt" ? null : sendPicture()));
    expect((await check([`${host.start}/1.jpg`], { pixels })).said).toEqual([reason]);
  });

  it("asks a second time when an answer gets lost", async () => {
    let lost = 0;
    const server = http.createServer((request, response) => {
      if (request.url === "/robots.txt" && (lost += 1) === 1) {
        request.socket.destroy();
        return;
      }
      const { headers, body } = sendPicture();
      response.writeHead(request.url === "/robots.txt" ? 404 : 200, headers).end(body);
    });
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    servers.push(server);
    const { said } = await check([`http://127.0.0.1:${server.address().port}/1.jpg`]);
    expect(said).toEqual(["in"]);
  });

  it("knows a notice with a clock in it", () => {
    const leads = Array.from({ length: 5 }, (_, i) => makeLead(i));
    const notice = Array.from({ length: 192 }, (_, i) => (i % 16 < 8 ? 250 : 20));
    const view = notice.map((value, i) => (i * 37) % 256);
    const tinyOf = (i) => (i < 3 ? [...notice.slice(0, -1), 100 + 20 * i] : view);
    const looks = leads.map(({ address }, i) => [
      address,
      [{ mark: `m${i}`, file: `${i}.jpg`, modified: new Date().toISOString(), at: Date.now() }],
    ]);
    const verdicts = judgeAll(leads, {
      known: new Map(),
      looks: new Map(looks),
      pixels: Object.fromEntries(leads.map((_, i) => [`${i}.jpg`, { ...PIXELS, tiny: tinyOf(i) }])),
      getStopped: () => undefined,
    });
    expect(verdicts.map(({ verdict }) => verdict)).toEqual(["out", "out", "out", "in", "in"]);
  });

  // CI has no Pillow.
  it.skipIf(!hasPillow())("draws the sheet when the end of a picture got lost", () => {
    const share = fs.readFileSync("public/share.jpg");
    fs.writeFileSync(`${folder}/whole.jpg`, share);
    fs.writeFileSync(`${folder}/cut.jpg`, share.subarray(0, 2000));
    const verdicts = ["cut", "whole"].map((id) => {
      const picture = `${folder}/${id}.jpg`;
      return { id, verdict: "in", picture };
    });
    fs.writeFileSync(`${folder}/verdicts.json`, JSON.stringify(verdicts));
    execFileSync(PYTHON, ["tools/measure-pictures.py", "sheets", folder]);
    expect(fs.existsSync(`${folder}/sheet-in-1.jpg`)).toBe(true);
  });

  it("goes on where a run stopped", async () => {
    const host = await startHost((url) => (url === "/robots.txt" ? null : sendPicture()));
    const first = await check([`${host.start}/1.jpg`]);
    host.asked.length = 0;
    const paths = [`${host.start}/1.jpg`, `${host.start}/2.jpg`];
    const { said } = await check(paths, { looks: first.looks, known: first.hosts });
    expect(said).toEqual(["in", "in"]);
    expect(host.asked).toEqual(["/2.jpg"]);
  });

  it("looks at a live video", async () => {
    const open = { "access-control-allow-origin": "*" };
    let part = 0;
    const list = (more = "") =>
      `#EXTM3U\n${more}#EXTINF:6.0,\np${(part += 1)}.ts\n#EXTINF:6.0,\np${(part += 1)}.ts\n`;
    const answers = {
      "/live.m3u8": () => ({
        headers: open,
        body: "#EXTM3U\n#EXT-X-STREAM-INF:BANDWIDTH=1\nsize.m3u8",
      }),
      "/size.m3u8": () => ({ headers: open, body: list() }),
      "/still.m3u8": () => ({ headers: open, body: "#EXTM3U\n#EXTINF:12,\np0.ts\n" }),
      "/locked.m3u8": () => ({ headers: open, body: list('#EXT-X-KEY:METHOD=AES-128,URI="k"\n') }),
      "/film.m3u8": () => ({ headers: open, body: `${list()}#EXT-X-ENDLIST` }),
      "/ours-only.m3u8": () => ({ body: list() }),
    };
    const host = await startHost((url) =>
      url.endsWith(".ts") ? { headers: open, body: "video" } : answers[url]?.(),
    );
    const names = ["/live.m3u8", "/still.m3u8", "/locked.m3u8", "/film.m3u8", "/ours-only.m3u8"];
    const { said, looks } = await check(names.map((name) => host.start + name));
    expect(said.slice(2)).toEqual([
      "locked by a key",
      "a recording, not live",
      "closed to other websites",
    ]);
    const [first, second] = looks.get(`${host.start}/live.m3u8`);
    expect(second.newest).not.toBe(first.newest);
    expect(first.tenSecondsMs).toBeLessThan(8000);
    const [still, stillAgain] = looks.get(`${host.start}/still.m3u8`);
    expect(stillAgain.newest).toBe(still.newest);
  });
});
