// The number on the screen stands in a file, because the lists come later, and in the README. When this fails, a list has changed: run
// "node tools/count-lists.js".
import fs from "node:fs";
import { expect, test } from "vitest";
import counts from "../src/cameras/counts.json";
import { countLists } from "../tools/lists.js";

test("the number on the screen counts all cameras and live videos", async () => {
  expect(counts).toEqual(await countLists());
});

test("the README says the same number", () => {
  const readme = fs.readFileSync(new URL("../README.md", import.meta.url), "utf8");
  expect(readme).toContain(`${counts.all.toLocaleString("en")} open cameras`);
});
