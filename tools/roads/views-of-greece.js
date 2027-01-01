// src/cameras/roads/views-of-greece.json: harbors, beaches, villages, cities and ski centers of Greece, from the weather clubs and stations
// that show them to everybody.
//
// index.json: the cameras as { id, town, name, latitude, longitude, zone }, see camera-index.js. The id starts with the owner, see
// sources/greece.js. The names of the cameras come from the pages of their owners:
//   https://metar.gr/, https://www.meteocam.gr/mapall.php (with the places), https://meteohellas-weathercams.gr/kameres/,
//   https://kalamata.meteoclub.gr/, https://nikaia-davis.meteoclub.gr/, https://livecam.trikalaweb.com/,
//   https://www.meteolive.gr/ (the ones on cams.elaticam.com)
// Out: the pictures of pluto6.cybex.gr at Meteocam (its server refuses other websites), cameras that look at the flats of others, a school, and
// a lawn and a terrace that need a look by day.
export { default } from "./camera-index.js";
