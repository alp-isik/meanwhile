// The hours in which a source shows its pictures. Outside of them it sends only a notice, so the daily check does not ask it.

// { day: "Mon", hour: 13 } in a time zone.
function readClock(now, zone) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    weekday: "short",
    hour: "2-digit",
    hourCycle: "h23",
    timeZone: zone,
  }).formatToParts(now);
  const { weekday, hour } = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return { day: weekday, hour: Number(hour) };
}

// camera: { openHours, zone }. A camera without openHours is always open.
export function isOpen({ openHours, zone }, now) {
  if (openHours === undefined) {
    return true;
  }
  const { day, hour } = readClock(now, zone);
  return openHours.some(({ days, from, to }) => days.includes(day) && hour >= from && hour < to);
}
