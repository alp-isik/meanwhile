// What down.json says after a check: { checkedAt, hidden, failing, sourcesOut }. hidden: the addresses that the app leaves out.
// failing: each address that failed in the last check, with the day it failed first. sourcesOut: the same for the names of the sources
// that failed as a whole. unsure: the hidden ones whose source nobody could judge in the last check. It is only there when there are some.
export const EMPTY = { checkedAt: null, hidden: [], failing: {}, sourcesOut: {} };

// More than this part of a source fails: then the source is down, or does not answer us.
const MOST_FAILING = 0.5;
// More than this part of all live videos, or of everything, would go at once: then the check is wrong, not the cameras. Only the new ones
// count: over the years many videos end for real, and their number alone must never stop the check.
const MOST_HIDDEN_FILMS = 0.1;
const MOST_HIDDEN = 0.05;

export function isSourceOut(problems) {
  const answers = [...problems.values()];
  return answers.filter((problem) => problem !== null).length > answers.length * MOST_FAILING;
}

// Gives the first day of each source that is out, by its name. One that nobody could ask today keeps its day, but one outside its
// hours is not out.
function findSourcesOut(sources, last, today) {
  const out = sources.filter(
    ({ name, problems, isClosed }) =>
      isSourceOut(problems) || (problems.size === 0 && !isClosed && name in last.sourcesOut),
  );
  return Object.fromEntries(out.map(({ name }) => [name, last.sourcesOut[name] ?? today]));
}

// sources: { name, ids, problems, hidesAtOnce, isClosed } of each. problems: a Map with the problem of each camera, or null when it works. One that is
// not in it could not be judged, and keeps its last state, as all cameras of a source that is out. hidesAtOnce: false when a camera has
// to fail on two days, so a short outage hides nothing. isClosed: true when the source shows no pictures at this hour, so nobody asked it.
export function makeDownList(sources, last, now) {
  const checkedAt = `${now.toISOString().slice(0, 19)}Z`;
  const today = checkedAt.slice(0, 10);
  const wasHidden = new Set(last.hidden);
  const hidden = [];
  const unsure = [];
  const failing = {};
  for (const { ids, problems, hidesAtOnce } of sources) {
    const isOut = isSourceOut(problems);
    const isJudged = !isOut && problems.size > 0;
    for (const id of ids) {
      const isKept = isOut || !problems.has(id);
      if (!isKept && problems.get(id) === null) {
        continue;
      }
      const firstDay = last.failing[id] ?? (isKept ? undefined : today);
      if (firstDay !== undefined) {
        failing[id] = firstDay;
      }
      const isDead = !isKept && (hidesAtOnce || firstDay < today);
      if (wasHidden.has(id) || isDead) {
        hidden.push(id);
        if (!isJudged) {
          unsure.push(id);
        }
      }
    }
  }
  const sourcesOut = findSourcesOut(sources, last, today);
  return { checkedAt, hidden, failing, sourcesOut, ...(unsure.length > 0 && { unsure }) };
}

// When the new list hides too much: what works again leaves the last one, and nothing new comes in.
export function keepLastDown(down, last) {
  const { checkedAt, sourcesOut, unsure } = down;
  const stillHidden = new Set(down.hidden);
  const hidden = last.hidden.filter((id) => stillHidden.has(id));
  const failing = Object.entries(last.failing).filter(([id]) => id in down.failing);
  return {
    checkedAt,
    hidden,
    failing: Object.fromEntries(failing),
    sourcesOut,
    ...(unsure && { unsure }),
  };
}

export function hidesTooMuch({ hidden }, last, films, cameras) {
  const before = new Set(last.hidden);
  const all = new Set(hidden.filter((id) => !before.has(id)));
  const hiddenFilms = films.filter(({ id }) => all.has(id)).length;
  return (
    hiddenFilms > films.length * MOST_HIDDEN_FILMS ||
    all.size > (films.length + cameras.length) * MOST_HIDDEN
  );
}
