// The lamps of a camera in the deep sea (lamps in ./cameras.js), where no light of the sun comes. They follow a fixed plan in UTC, also
// in summer. The plan only gives the words and the turn in the tour: whether it is dark right now, the video itself shows.
const MINUTE_MS = 60 * 1000;
const HOUR_MINUTES = 60;

export function areLampsOn({ everyHours, atMinute, forMinutes, wholeDays }, date) {
  const minute = date.getUTCMinutes();
  const isInTurn =
    date.getUTCHours() % everyHours === 0 && minute >= atMinute && minute < atMinute + forMinutes;
  return isInTurn || wholeDays.includes(date.getUTCDate());
}

// How many minutes until they come on. 0: they are on.
function getMinutesToLight(lamps, date) {
  let minutes = 0;
  while (!areLampsOn(lamps, new Date(date.getTime() + minutes * MINUTE_MS))) {
    minutes += 1;
  }
  return minutes;
}

// "25 min", "2 h 10 min"
function formatWait(minutes) {
  const hours = Math.floor(minutes / HOUR_MINUTES);
  const rest = minutes % HOUR_MINUTES;
  return [hours > 0 && `${hours} h`, rest > 0 && `${rest} min`].filter(Boolean).join(" ");
}

// Why a picture shows and not the video. So short because a phone has one line for it. isSeenDark: the video played, and it was black.
export function sayWhyNoVideo(lamps, date, isSeenDark) {
  const minutes = getMinutesToLight(lamps, date);
  if (minutes > 0) {
    return `Dark now. Light in ${formatWait(minutes)}.`;
  }
  return isSeenDark ? "Dark now. Light should come soon." : "The live video does not play now.";
}
