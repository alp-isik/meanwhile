// For a source that names each picture after the time it was taken, by a steady clock: works out the addresses of the newest ones.
const MINUTE_MS = 60 * 1000;
// A new picture is on the server this long after it was taken.
const ARRIVE_MS = 5 * MINUTE_MS;
// Now and then one or two pictures in a row are missing.
const MOST_TRIES = 3;

// 2026-12-27T10:21:00.000Z gives the day "20261227", the hour "10" and the time "20261227_1021". With a picture every 3 minutes the
// count is "0207": the first one of the day, at midnight, is "0000". {year}, {month}, {date} and {minute} stand alone.
function nameByClock(address, ms, everyMinutes) {
  const [day, clock] = new Date(ms).toISOString().slice(0, 16).replaceAll("-", "").split("T");
  const [hour, minute] = clock.split(":");
  const count = (Number(hour) * 60 + Number(minute)) / everyMinutes;
  return address
    .replace("{time}", `${day}_${hour}${minute}`)
    .replace("{day}", day)
    .replace("{year}", day.slice(0, 4))
    .replace("{month}", day.slice(4, 6))
    .replace("{date}", day.slice(6))
    .replace("{hour}", hour)
    .replace("{minute}", minute)
    .replace("{count}", String(Math.floor(count)).padStart(4, "0"));
}

// The newest first, as { address, takenAtMs }. fullPicture has {time}, or {day}, {hour} and {count}, in the place of the time, in UTC.
// hoursAhead: the source names its pictures by its own clock, so many hours ahead of UTC.
export function getClockPictures(
  { fullPicture, clock: { everyMinutes, atMinute, hoursAhead = 0 } },
  nowMs,
) {
  const stepMs = everyMinutes * MINUTE_MS;
  const offsetMs = atMinute * MINUTE_MS;
  const aheadMs = hoursAhead * 60 * MINUTE_MS;
  const newestMs = Math.floor((nowMs - ARRIVE_MS - offsetMs) / stepMs) * stepMs + offsetMs;
  return Array.from({ length: MOST_TRIES }, (_, tries) => newestMs - tries * stepMs).map(
    (takenAtMs) => ({
      address: nameByClock(fullPicture, takenAtMs + aheadMs, everyMinutes),
      takenAtMs,
    }),
  );
}
