// The verdict on each lead from what the looks found: { verdict: "in", "by hand" or "out", reason, note }.
import { isVideo } from "./lead-list.js";
import { isOfToday } from "./look-at-all.js";

const MIN_WIDTH = 320;
const MIN_BRIGHT = 12;
// Night and fog: no reason to leave a camera out, but nobody can say now what it shows.
const MIN_CONTRAST = 18;
const MIN_SHARP = 5;
// Of 255. Two real views differ by far more.
const MOST_APART = 2;
const LEAST_SAME = 3;

const out = (reason, note) => ({ verdict: "out", reason, note });
const byHand = (reason, note) => ({ verdict: "by hand", reason, note });

function judgeAge(lead, first, second) {
  if (isVideo(lead)) {
    if (!second) {
      return byHand("no second look yet");
    }
    return second.newest === first.newest ? out("the video stands still") : null;
  }
  if (isOfToday(first)) {
    return null;
  }
  const note = first.modified ? `from ${first.modified.slice(0, 10)}` : "it does not say its time";
  if (second?.mark && second.mark !== first.mark) {
    return null;
  }
  if (first.modified) {
    return out("older than a day", note);
  }
  return byHand(second ? "did not change between two looks" : "no second look yet", note);
}

function judgePixels(seen) {
  if (!seen) {
    return out("no whole picture");
  }
  if (seen.contrast < 1) {
    return out(seen.bright < MIN_BRIGHT ? "black" : "one flat color");
  }
  if (seen.width < MIN_WIDTH) {
    return out("too small", `${seen.width} pixels wide`);
  }
  return hasView(seen) ? null : byHand("too dark or grey to judge", "look by day");
}

const hasView = ({ contrast, sharp }) => contrast >= MIN_CONTRAST && sharp >= MIN_SHARP;

const isAlike = (a, b) =>
  a.reduce((sum, value, i) => sum + Math.abs(value - b[i]), 0) / a.length <= MOST_APART;

// The notices with a clock in them: nearly the same picture at three cameras of one host or more.
function findNotices(leads, looks, pixels) {
  const seen = leads
    .map(({ id, address }) => {
      return { id, host: URL.parse(address)?.host, ...pixels[looks.get(address)?.[0].file] };
    })
    .filter((one) => one.tiny && hasView(one));
  const notices = new Set();
  for (const ofHost of Map.groupBy(seen, ({ host }) => host).values()) {
    // A notice shows up at the first ones already, so each picture is compared with the groups, not with all.
    const groups = [];
    for (const one of ofHost) {
      const group = groups.find(([first]) => isAlike(first.tiny, one.tiny));
      group ? group.push(one) : groups.push([one]);
    }
    groups
      .filter(({ length }) => length >= LEAST_SAME)
      .flat()
      .forEach(({ id }) => notices.add(id));
  }
  return notices;
}

// looks: Map of address to its one or two looks. pixels: { file: what measure-pictures.py says }. getStopped(address): why its host
// stopped, or nothing. known: the verdicts without a question.
export function judgeAll(leads, { known, looks, pixels, getStopped }) {
  const marks = Map.groupBy(
    leads.filter(({ address }) => looks.get(address)?.[0].mark),
    ({ address }) => looks.get(address)[0].mark,
  );
  const notices = findNotices(leads, looks, pixels);
  const judge = (lead) => {
    if (known.has(lead.id)) {
      return known.get(lead.id);
    }
    const [first, second] = looks.get(lead.address) ?? [];
    const problem = first ?? getStopped(lead.address);
    if (!problem) {
      return byHand("not asked yet");
    }
    if (problem.problem) {
      return problem.needsEyes
        ? byHand(problem.problem, "look in a browser")
        : out(problem.problem, problem.note);
    }
    const same = marks.get(first.mark) ?? [];
    if (same.length >= LEAST_SAME) {
      return out("the same picture as others", `${same.length} send it: a notice`);
    }
    if (same.length > 1 && same[0].id !== lead.id) {
      return out("the same picture as others", `as ${same[0].id}`);
    }
    if (notices.has(lead.id)) {
      return out("the same picture as others", "but for a clock: a notice");
    }
    return (
      judgeAge(lead, first, second) ??
      (first.file ? judgePixels(pixels[first.file]) : byHand("a video without a frame")) ?? {
        verdict: "in",
        reason: isVideo(lead) ? `10 s of video in ${(first.tenSecondsMs / 1000).toFixed(1)} s` : "",
      }
    );
  };
  return leads.map((lead) => ({ ...lead, ...judge(lead) }));
}
