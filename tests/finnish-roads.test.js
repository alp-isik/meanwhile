// The names of the views of the Finnish road cameras, as the source writes them and as a visitor reads them.
import { expect, test } from "vitest";
import finland from "../tools/roads/finland.js";

const towns = new Set(["Rauma"]);
const station = {
  geometry: { coordinates: [25.05, 60.25] },
  properties: {
    names: { en: "Road 4 Helsinki, Jakomäki" },
    municipality: "Helsinki",
    roadAddress: { roadNumber: 4 },
  },
};
test.each([
  ["Kilpisjärven TIO-taulun seuranta", "Kilpisjärvi, road 4"],
  ["Vuosaaren varareitti kam3", "Vuosaari, detour route, road 4"],
  ["Road 4 Äänekoski, PetomäkiPetomäki", "Äänekoski, Petomäki, road 4"],
])("a note of the road office in the name of a station: %s", (en, read) => {
  const noted = { ...station, properties: { ...station.properties, names: { en } } };
  expect(finland.toRow({ station: noted, view: { id: "C0150801" }, towns })[2]).toBe(read);
});

const nameView = (presentationName) =>
  finland.toRow({ station, view: { id: "C0150801", presentationName }, towns })[2];

test.each([
  ["Tie 4 Lahteen", "Jakomäki, road 4 towards Lahti"],
  ["Tie 3 Ramppi Tampereelle", "Jakomäki, road 3 towards Tampere"],
  ["Turvesuontie - Laajalahteen", "Jakomäki, road 4 towards Laajalahti"],
  ["Tie 552 Vesannolle", "Jakomäki, road 552 towards Vesanto"],
  ["Rauma", "Jakomäki, road 4 towards Rauma"],
  ["Järvimaisema Kallavedelle", "Jakomäki, road 4, view of the lake"],
  ["Maisema2", "Jakomäki, road 4, view of the land"],
  ["kamera 3", "Jakomäki, road 4"],
])("%s", (name, read) => {
  expect(nameView(name)).toBe(read);
});
