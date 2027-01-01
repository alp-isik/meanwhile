// Says in the job which sources failed as a whole, and warns when that goes on for days. Their dots stay on the globe until a person
// has looked: a source that refuses this job may work well in a browser.
import { isSourceOut } from "./down-list.js";

const DAY_MS = 24 * 60 * 60 * 1000;
// On this day in a row the first warning comes.
const WARN_ON_DAY = 3;
const REFUSED = "answers 403";
// So many cameras of a source are refused: then it means this job, and not some cameras.
const NEARLY_ALL = 0.9;

// These send their pictures to people and refuse this job, and someone has looked. Each with the answer that the job gets: another
// answer is news, and brings the warning back.
const KNOWN_REFUSALS = {
  "Ontario 511. Contains information licensed under the Open Government Licence – Ontario": REFUSED,
  "Transport for NSW": "sends no picture",
};

// The answer that most of the cameras that fail give, and how many of them.
function findUsualAnswer(problems) {
  const failing = [...problems.values()].filter((problem) => problem !== null);
  const groups = [...Map.groupBy(failing, (problem) => problem)];
  const [answer, same] = groups.sort(([, a], [, b]) => b.length - a.length)[0];
  return { answer, count: same.length };
}

function describe({ name, problems }, firstDay, today) {
  const { answer, count } = findUsualAnswer(problems);
  if (KNOWN_REFUSALS[name] === answer) {
    return `${name} refuses this job, as we know.`;
  }
  const day = (Date.parse(today) - Date.parse(firstDay)) / DAY_MS + 1;
  if (day < WARN_ON_DAY) {
    return `${name} is out, day ${day}. A warning comes on day ${WARN_ON_DAY}.`;
  }
  // GitHub shows a line that starts like this on the page of the job.
  const start = `::warning::${name}`;
  const facts = `day ${day}, ${count} of ${problems.size}: ${answer}`;
  return answer === REFUSED && count >= problems.size * NEARLY_ALL
    ? `${start} refuses this job (${facts}). Open a picture in a browser. If it works there, add the source to KNOWN_REFUSALS in tools/source-warnings.js.`
    : `${start} may be gone (${facts}). Its dots stay. Look for its new address, or take it out of the lists.`;
}

// sources: { name, problems } of each. down: the new down.json.
export function printSourcesOut(sources, { checkedAt, sourcesOut }) {
  for (const source of sources.filter(({ problems }) => isSourceOut(problems))) {
    console.log(describe(source, sourcesOut[source.name], checkedAt.slice(0, 10)));
  }
}
