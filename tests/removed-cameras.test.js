import { expect, it } from "vitest";
import { listRemoved } from "../tools/removed-cameras.js";

const HISTORY = `@@@2026-12-25|Bring in Idaho
--- /dev/null
+++ b/idaho.json
+["1","Hayden","US-95",47.75,-116.79],
+["2","Boise","I-84",43.6,-116.2],
@@@2026-12-26|Leave out a home | and a garden
--- a/idaho.json
+++ b/idaho.json
-["1","Hayden","US-95",47.75,-116.79],
-["3","Nampa","I-84 at a home",43.5,-116.5]
@@@2026-12-27|Name a road
--- a/idaho.json
+++ b/idaho.json
-["2","Boise","I-84",43.6,-116.2],
+["2","Boise","I-84 at Orchard",43.6,-116.2],
@@@2026-12-27|Move a camera to another list
--- a/ohio.json
+++ b/ohio.json
-["9","Columbus","I-70",39.9,-83],
`;

it("finds the cameras that left, the last one first, with the day and the whole reason", () => {
  const lists = {
    "idaho.json": [["2", "Boise", "I-84 at Orchard", 43.6, -116.2]],
    "columbus.json": [["a9", "Columbus", "I-70", 39.9, -83]],
  };
  const left = { file: "idaho.json", day: "2026-12-26", why: "Leave out a home | and a garden" };
  expect(listRemoved(HISTORY, lists)).toEqual([
    { ...left, row: ["3", "Nampa", "I-84 at a home", 43.5, -116.5] },
    { ...left, row: ["1", "Hayden", "US-95", 47.75, -116.79] },
  ]);
});

it("takes the reason of its list from the text of a monthly commit", () => {
  const history = `@@@2027-03-02|Bring the lists of cameras up to date
- idaho: 1 that their source took away
- ohio: 2 new

--- a/b/idaho.json
+++ b/b/idaho.json
-["1","Hayden","US-95",47.75,-116.79],
`;
  expect(listRemoved(history, { "b/idaho.json": [] })).toMatchObject([
    { day: "2027-03-02", why: "1 that their source took away" },
  ]);
});
