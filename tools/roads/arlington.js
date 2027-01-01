// src/cameras/roads/arlington.json: the junctions of Arlington in Texas, between Dallas and Fort Worth, for who looks up their own town.
//
// index.json: the cameras as { id, name, latitude, longitude }, id with the name of the picture, from the list "Traffic Camera Updates" of the
//   city: https://www.arcgis.com/home/item.html?id=27304d8d6a974f7d8998e198f225ee71. Out: one that sends only noise.
import { readList } from "../road-pictures.js";

const WORDS = [
  // The number of a camera for red lights.
  [/ \(RLC \d+\)/, ""],
  [/COWBOYS \(SOUTH\)/, "Cowboys Way, south"],
  [/\bATT\b(?: Way)?/, "AT&T Way"],
  [/\bGSW\b|\bGreat Southwest\b/, "Great Southwest Parkway"],
  [/\b(?:HWY|Hwy|SH) ?360\b/, "Highway 360"],
  [/\bI(20|30)\b/, "I-$1"],
  [/ NF\b/, ", north side"],
  [/ SF\b/, ", south side"],
  [/ WF\b/, ", west side"],
  [/\bBlv\b/, "Boulevard"],
  [/\bPkwy\b/, "Parkway"],
  [/\bTCC\b/, "Tarrant County College"],
  [/ & /, " at "],
  [/ & (?!T)/, " and "],
];

const nameSpot = (name) =>
  WORDS.reduce((words, [short, plain]) => words.replace(short, plain), name).trim();

export default {
  read: (folder) => readList(folder, "index.json"),
  toRow: ({ id, name, latitude, longitude }) => [
    id,
    "Arlington",
    nameSpot(name),
    latitude,
    longitude,
  ],
};
