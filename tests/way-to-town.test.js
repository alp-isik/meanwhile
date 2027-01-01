// What a camera says when it stands for a searched town that is not its own. One degree of latitude is 111 km.
import { expect, test } from "vitest";
import { describeWayToTown } from "../src/search/way-to-town.js";

const OSLO = { name: "Oslo", latitude: 60, longitude: 10.7 };
const at = (name, km) => ({ name, latitude: 60 + km / 111.2, longitude: 10.7 });

test("a camera in another town says which one was searched, and how far it is", () => {
  expect(describeWayToTown(OSLO, at("Nittedal", 18))).toBe("Nearest to Oslo, 18 km");
});

test("a town whose name is only a part of the word is another town", () => {
  const xico = { ...OSLO, name: "Xico" };
  expect(describeWayToTown(xico, at("Mexico City", 18))).toBe("Nearest to Xico, 18 km");
});

test("a camera of the town says nothing, also with an accent or a second name", () => {
  expect(describeWayToTown(OSLO, at("Oslo, Holmenkollen", 9))).toBe("");
  expect(describeWayToTown(OSLO, at("Bygdøy", 3))).toBe("");
  const cologne = { ...OSLO, name: "Köln", secondNames: ["Cologne"] };
  expect(describeWayToTown(cologne, at("Koln", 9))).toBe("");
  expect(describeWayToTown(cologne, at("Cologne", 9))).toBe("");
  const bosphorus = { ...OSLO, name: "the Bosphorus", reachKm: 10 };
  expect(describeWayToTown(bosphorus, at("Bosphorus Bridge", 15))).toBe("");
  expect(describeWayToTown(bosphorus, at("Beykoz", 15))).toBe("Nearest to the Bosphorus, 15 km");
});
