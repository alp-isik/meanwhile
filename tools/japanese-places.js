// The places in Japanese addresses, such as "魚津市観音堂": their names in our letters and their degrees, the middle of the district.
// Read from the open address data of Geolonia (CC BY 4.0). Load it once into the folder of the source, as addresses.csv:
//   https://raw.githubusercontent.com/geolonia/japanese-addresses/master/data/latest.csv
import { readText } from "./road-pictures.js";

const PARTS = /"([^"]*)"|([^,]+)|(?<=,)(?=,)/g;
const COLUMN = { prefecture: 1, city: 5, district: 8, letters: 10, latitude: 12, longitude: 13 };

// The same name is written in more than one way: "ヶ" and "ケ", with "大字" and without.
const toOneWay = (text) => text.replace(/大字|字|[\s\u3000]/g, "").replace(/[ヶが]/g, "ケ");
// "1-chome" of a district.
const withoutBlock = (text) => text.replace(/[一二三四五六七八九十]+丁目$/, "");
// "KUROTSUCHI SHINDEN 1" gives "Kurotsuchi Shinden".
const toName = (letters) =>
  letters
    .replace(/ \d+$/, "")
    // The ward of a city before the name of the place.
    .replace(/^(\w{3,})KU (?=\w)/, "$1 ")
    .toLowerCase()
    .replace(/(^| )[a-z]/g, (letter) => letter.toUpperCase());

function readLine(line) {
  const parts = [...line.matchAll(PARTS)].map(([, quoted, bare]) => quoted ?? bare ?? "");
  return Object.fromEntries(Object.entries(COLUMN).map(([name, index]) => [name, parts[index]]));
}

// Gives find(text): the district with the longest name that follows its city in the text, or null. A few have no name in our letters.
export async function readJapanesePlaces(folder, prefecture) {
  const lines = (await readText(folder, "addresses.csv")).split("\n");
  const districts = lines
    .filter((line) => line.includes(prefecture))
    .map(readLine)
    .filter(({ latitude }) => latitude)
    .map((place) => ({
      ...place,
      // "東蒲原郡阿賀町" stands as "阿賀町" on a map.
      city: toOneWay(place.city.replace(/^.+郡/, "")),
      district: withoutBlock(toOneWay(place.district)),
    }));
  const byCity = Map.groupBy(districts, ({ city }) => city);

  return function find(text) {
    const words = toOneWay(text);
    const cities = [...byCity].filter(([city]) => words.includes(city));
    const [best] = cities
      // "南魚沼市" has "魚沼市" in it.
      .filter(([city]) => !cities.some(([other]) => other !== city && other.includes(city)))
      .flatMap(([city, all]) => {
        const rest = words.slice(words.indexOf(city) + city.length);
        return all.filter(({ district }) => district && rest.startsWith(district));
      })
      .toSorted((a, b) => b.district.length - a.district.length);
    return best
      ? {
          name: toName(best.letters) || null,
          district: best.district,
          latitude: Number(Number(best.latitude).toFixed(4)),
          longitude: Number(Number(best.longitude).toFixed(4)),
        }
      : null;
  };
}
