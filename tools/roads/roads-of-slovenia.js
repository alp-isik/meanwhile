// src/cameras/roads/roads-of-slovenia.json: the motorways of DARS and the national roads of DRSI, for who looks up their own town.
//
// list.json: { name, title, latitude, longitude, address, owner } of each camera, from cameras.js of
//   https://github.com/marko-medvesek/marko-medvesek.github.io, a page that shows the cameras of promet.si. Only the ones that sent
//   a new picture and no notice.
//
// The list of promet.si itself is encrypted: nothing here asks for it or opens it.
import { readList } from "../road-pictures.js";
import { nameTown } from "../road-rows.js";

const PICTURES = "https://kamere.dars.si/kamere/";
// The words of the office for a junction, a bridge and a section, and the ones that say nothing about the place.
const WORDS = [
  [/^priključek (.+)$|^(.+) priključek$/i, (all, after, before) => `exit ${after ?? before}`],
  [/^razcep /i, "junction "],
  [/^viadukt /i, "viaduct "],
  [/^predor /i, "tunnel "],
  [/^prehod /i, "border "],
  [/^počivališče /i, "rest area "],
  [/^odsek /i, ""],
  [/^rondo (.+)$|^(.+) rondo$/i, (all, after, before) => `roundabout ${after ?? before}`],
  [/ I+$| \d$/, ""],
];

// The nearest town lies over the border there, so the name of the office stands for it.
const TOWNS_ABROAD = new Set(
  "Muggia,Savogna,Gorizia,Cormons,Tarvisio,Lenti,Szentgotthárd,Samobor,Krapina,Kastav,Varaždin,Delnice,Lupoglav".split(
    ",",
  ),
);

const nameSpot = ({ name, title }) => {
  const [road] = name.split(/[/,]/);
  return `${road}, ${WORDS.reduce((words, [slovene, english]) => words.replace(slovene, english), title)}`;
};

// Five send only black, also at dusk, two only a notice about personal data, four stand in the list of the open views already, and two look
// at the crossing in front of a primary school.
const OUT = [
  "Novo_mesto/POC_Starine_Smer_Ljubljana.jpg",
  "Novo_mesto/POC_Starine_smer_Obrezje.jpg",
  "Drnovo/K7_Krska_vas_smer_Zg.jpg",
  "Drnovo/K6_Krska_vas_smer_Nm.jpg",
  "Hrusica/CP_Hrusica_Vrtljiva_kamera.jpg",
  "Maribor/IP_11_L01.1_Slivnica.jpg",
  "Pesnica/Pesnica.jpg",
  "Sentvid_Jug/cam8.jpg",
  "drsi_vgrc/Kopivnik_Kop1_0001.jpg",
  "drsi_vgrc/Vojscica_Voj1_0001.jpg",
  "drsi_vgrc/Lokve_Lok1_0001.jpg",
  "drsi_cuvpkamere/Lavrica_PP_pri_OŠ_1.jpeg",
  "drsi_cuvpkamere/Lavrica_PP_pri_OŠ_2.jpeg",
];
const getFile = (address) => decodeURI(address.replace(PICTURES, ""));

// Two cameras at one junction get a number each.
function numberTwins(cameras) {
  const seen = new Map();
  const all = Map.groupBy(cameras, nameSpot);
  return cameras.map((camera) => {
    const spot = nameSpot(camera);
    seen.set(spot, (seen.get(spot) ?? 0) + 1);
    return { ...camera, spot: all.get(spot).length > 1 ? `${spot} ${seen.get(spot)}` : spot };
  });
}

// A street without a road number has its town there twice ("Celje, Celje, Mariborska cesta"), and the app shows the town in front.
function tidySpot(spot, town) {
  const words = spot
    .replace(/^(R\d) -/, "$1-")
    .replace(/^(R\d-\d+)\. /, "$1, ")
    .replace(/, T$/, "")
    .replace("križišče Mariborske in Kidričeve", "Mariborska, Kidričeva")
    .replace(/^(.+?), (?=\1)/, "")
    .replace(/^(.+) (I+), \1$/, "$1 $2");
  const hasTown = words.toLowerCase().startsWith(`${town.toLowerCase()}, `);
  return hasTown ? words.slice(town.length + 2) : words;
}

export default {
  read: (folder) => readList(folder, "list.json"),
  pickCameras: (cameras) =>
    numberTwins(cameras).filter(({ address }) => !OUT.includes(getFile(address))),
  toRow({ address, owner, title, spot, ...place }) {
    const [latitude, longitude] = [place.latitude, place.longitude].map((degrees) =>
      Number(degrees.toFixed(5)),
    );
    const id = `${owner.toLowerCase()}/${getFile(address)}`;
    const town = nameTown({ latitude, longitude });
    const name =
      town === null || TOWNS_ABROAD.has(town) ? title.replace(/ I+$| \d$|,.*$/, "") : town;
    return [id, name, tidySpot(spot, name), latitude, longitude];
  },
};
