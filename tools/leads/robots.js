// What the robots.txt of a server lets our scripts read.
export const OUR_NAME = "road-camera-check";

function readGroups(text) {
  const groups = [];
  let isInNames = false;
  for (const line of text.split(/\r?\n/)) {
    const [, key, value] = line.replace(/#.*/, "").match(/^\s*([\w-]+)\s*:\s*(.*?)\s*$/) ?? [];
    const word = key?.toLowerCase();
    if (word === "user-agent") {
      if (!isInNames) {
        groups.push({ names: [], rules: [], pauseSeconds: 0 });
      }
      groups.at(-1).names.push(value.toLowerCase());
      isInNames = true;
    } else if (word !== undefined && groups.length > 0) {
      isInNames = false;
      if ((word === "allow" || word === "disallow") && value !== "") {
        groups.at(-1).rules.push({ isOpen: word === "allow", path: value });
      }
      if (word === "crawl-delay") {
        groups.at(-1).pauseSeconds = Number(value) || 0;
      }
    }
  }
  return groups;
}

// Gives { rules, pauseSeconds } for our scripts: the part with our name, or the part for everybody.
export function readRobots(text) {
  const groups = readGroups(text);
  const named = groups.filter(({ names }) => names.includes(OUR_NAME));
  const ours = named.length > 0 ? named : groups.filter(({ names }) => names.includes("*"));
  return {
    rules: ours.flatMap(({ rules }) => rules),
    pauseSeconds: Math.max(0, ...ours.map(({ pauseSeconds }) => pauseSeconds)),
  };
}

// "*" stands for anything, and "$" for the end.
const toPattern = (path) =>
  new RegExp(
    `^${path
      .replace(/[.+?^${}()|[\]\\]/g, "\\$&")
      .replace(/\*+/g, ".*")
      .replace(/\\\$$/, "$")}`,
  );

// The longest rule that fits wins, and of two the same length the open one.
export function isOpenTo({ rules }, address) {
  const { pathname, search } = new URL(address);
  const [best] = rules
    .filter(({ path }) => toPattern(path).test(pathname + search))
    .sort((a, b) => b.path.length - a.path.length || b.isOpen - a.isOpen);
  return best === undefined || best.isOpen;
}
