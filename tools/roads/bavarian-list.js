// The list of the road office of Bavaria, that has the cameras of Bavaria, of the motorways of Austria and of Tyrol.
//
// list.json: https://www.bayerninfo.de/cam/listOfWebcamsV3.json, the list behind https://www.bayerninfo.de/de/verkehrskameras
import { readList } from "../road-pictures.js";

const listAll = ({ title_de: title, webcams = [], groups = [] }) => [
  ...webcams.map((camera) => ({ ...camera, road: title })),
  ...groups.flatMap(listAll),
];

export const readBavarianList = async (folder) => listAll(await readList(folder, "list.json"));

export const getAddress = ({ url }) => `https://www.bayerninfo.de/cam/${url}`;

export const toPlace = ({ lat, lon }) => ({
  latitude: Number(lat.toFixed(5)),
  longitude: Number(lon.toFixed(5)),
});

const WORDS = [
  [/ ?Nähe /g, " near "],
  [/^bei /, "at "],
  [/^zwischen /, "between "],
  [/ und /g, " and "],
  [/\bHalbanschlussstelle\b/g, "half junction"],
  [/\bAnschlussstelle\b|\bAS\b|\bKreuzung\b/g, "junction"],
  [/\bKnoten\b/g, "interchange"],
  [/\bjunction interchange\b/g, "interchange"],
  [/\bRastplatz\b|\bRaststation\b/g, "rest area"],
  [/\bParkplatz\b/g, "parking area"],
  [/\bMautstelle\b/g, "toll station"],
  [/\bAuffahrt\b|\bEinfahrt\b/g, "entrance"],
  [/\bAusfahrt\b/g, "exit"],
  [/\bKreisverkehr\b/g, "roundabout"],
  [/Österreich\b/g, "Austria"],
  [/\bDeutschland\b/g, "Germany"],
  [/\bKärnten\b/g, "Carinthia"],
];
// The words of the roads in English. The names stay as they are.
export const translate = (text) =>
  WORDS.reduce((words, [german, english]) => words.replace(german, english), text)
    .replace(/\b(St|Dr)\.(?=\p{Lu})/gu, "$1. ")
    .replace(/\s+/g, " ")
    .trim();
