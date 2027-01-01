// Runs the format, the lint, all tests and the build with the new files of the job "Follow the world". When a check fails, it puts one
// set of files back after the other, until all checks pass: so a test that says no to the towns does not hold the borders back.
// Only for the job: it changes the working copy.
//
//   node tools/keep-good-files.js --report=<file>   adds a line there for each set that stayed old
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs/promises";
import { parseArgs } from "node:util";
import { SETS } from "./world-sets.js";

const CHECKS = ["npm run format", "npm run lint", "npm test", "npm run build"];
// The day of the last look is right with old files too.
const ALWAYS_NEW = "src/data/world-checked.json";

const { values } = parseArgs({ options: { report: { type: "string" } } });
const git = (...words) => execFileSync("git", words, { encoding: "utf8" }).trim();
const isGood = () =>
  CHECKS.every((check) => spawnSync(check, { shell: true, stdio: "inherit" }).status === 0);

git("add", "--all");
const newFiles = git("write-tree");
const changed = git("diff", "--cached", "--name-only", "--no-renames")
  .split("\n")
  .filter((file) => file !== "" && file !== ALWAYS_NEW);
const ofWorld = Object.values(SETS).flatMap(({ files }) => files);
const groups = [
  ...Object.entries(SETS).map(([name, { files }]) => [
    name,
    files.filter((file) => changed.includes(file)),
  ]),
  ["the lists of cameras", changed.filter((file) => !ofWorld.includes(file))],
].filter(([, files]) => files.length > 0);
const take = (source, files) =>
  git("restore", `--source=${source}`, "--staged", "--worktree", "--", ...files);

// Gives the names of the groups that had to go back.
function putBackWhatFails() {
  if (isGood()) {
    return [];
  }
  for (const [name, files] of groups) {
    console.log(`Try without the new files of: ${name}`);
    take("HEAD", files);
    if (isGood()) {
      return [name];
    }
    take(newFiles, files);
  }
  groups.forEach(([, files]) => take("HEAD", files));
  if (!isGood()) {
    throw new Error("A check fails with the old files too, so the reason is not in the data.");
  }
  return groups.map(([name]) => name);
}

const old = putBackWhatFails();
const report = old.map((name) => `- ${name}: a check fails with the new files.\n`).join("");
console.log(report || "All new files pass.");
if (values.report) {
  await fs.appendFile(values.report, report);
}
