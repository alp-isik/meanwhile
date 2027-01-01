// The cameras that the daily check has found dead for so long that they leave the lists for good. down.json of the site has the day since
// when each one fails, and one good answer in that time starts the count again. One that the last check could not judge stays: its source may
// have been silent for all these days.

const DAY_MS = 24 * 60 * 60 * 1000;
// Longer than a summer or a winter: some mountain cameras sleep for half a year.
export const DEAD_DAYS = 240;
// A stream of YouTube that ended does not come back at the same address.
export const DEAD_VIDEO_DAYS = 60;
// An older check says nothing about today.
const MOST_DAYS_OLD = 7;
// More than this part of a list, and more than so many cameras: then the source or the check has a problem, not the cameras.
const MOST_OF_LIST = 0.2;
const FEW = 2;

const getDays = (from, now) => (now - Date.parse(from)) / DAY_MS;

// down: down.json of the site. days: how long is too long. lists: { name: the addresses of its cameras }. Gives { leaving: { name: addresses }, kept: the names of the lists
// where too many would go }.
export function findLongDead(down, lists, now, days = DEAD_DAYS) {
  const { checkedAt, hidden, failing, unsure = [] } = down;
  if (!checkedAt || getDays(checkedAt, now) > MOST_DAYS_OLD) {
    return { leaving: {}, kept: [] };
  }
  const notSure = new Set(unsure);
  const isDead = (id) =>
    !notSure.has(id) && failing[id] !== undefined && getDays(failing[id], now) >= days;
  const dead = new Set(hidden.filter(isDead));
  const found = Object.entries(lists)
    .map(([name, ids]) => ({ name, ids, leaving: ids.filter((id) => dead.has(id)) }))
    .filter(({ leaving }) => leaving.length > 0);
  const isTooMuch = ({ ids, leaving }) =>
    leaving.length > FEW && leaving.length > ids.length * MOST_OF_LIST;
  return {
    leaving: Object.fromEntries(
      found.filter((one) => !isTooMuch(one)).map(({ name, leaving }) => [name, leaving]),
    ),
    kept: found.filter(isTooMuch).map(({ name }) => name),
  };
}
