// Someone searched a town or a landmark: the camera that opens for it. First one of the best ones, then a plain live video, a road camera
// or a webcam of Windy, whose lists may have to load for it.
import { createCameras } from "../cameras/cameras.js";
import { findRoadListsOfKind } from "../cameras/near-lists.js";
import { getBox } from "../windy/boxes.js";

// A town has a camera of its own when one is so near.
const SAME_PLACE_KM = 25;
// A landmark may be larger, such as Tuscany: then each camera in it is one of its own.
const getReachKm = ({ reachKm = 0 }) => Math.max(SAME_PLACE_KM, reachKm);
// A box of Windy at this zoom holds a town and what lies around it.
const TOWN_ZOOM = 9;
// Nobody waits longer for the lists of a town. Then the place shows without a camera.
const LISTS_WAIT_MS = 3 * 1000;

// lists: from createCameraLists(). windy: from createWindy(), or null. Gives a function that finds the camera.
export function createTownCamera({ lists, windy }) {
  // Only for a town where nothing of ours stands, or while only webcams show.
  async function findWindyInTown(place) {
    const webcams = (await windy?.askBox(getBox(TOWN_ZOOM, place)).catch(() => null)) ?? [];
    return createCameras(webcams).findInTown(place, getReachKm(place));
  }

  // Loads the lists around a place, and never waits longer than so for them.
  async function askLists(place, kind) {
    const wait = new Promise((resolve) => setTimeout(resolve, LISTS_WAIT_MS));
    const listNames = findRoadListsOfKind(kind, place, getReachKm(place));
    await Promise.race([Promise.all([lists.askMoreFilms(), lists.askRoads(listNames)]), wait]);
  }

  // Around a town: the nearest plain live video, else the nearest road camera or webcam, or null.
  async function findMoreInTown(place, kind) {
    if (kind !== "webcams") {
      const ours = lists.findMoreInTown(place, kind, getReachKm(place));
      if (ours !== null || kind !== "all") {
        return ours;
      }
    }
    const wait = new Promise((resolve) => setTimeout(resolve, LISTS_WAIT_MS));
    return (await Promise.race([findWindyInTown(place), wait])) ?? null;
  }

  // Gives the camera, or null. Only for when the best ones are here. Who types "Port Clyde" wants its lighthouse, and not a better view of
  // the next town: a landmark takes a camera that stands in it before any other one.
  return async function findCameraInTown(place, kind) {
    const { cameras } = lists.getBest(kind);
    const own = cameras.findInTown(place, place.isLandmark ? place.reachKm : getReachKm(place));
    if (own !== null) {
      return own;
    }
    if (kind !== "webcams") {
      await askLists(place, kind);
    }
    if (!place.isLandmark) {
      return findMoreInTown(place, kind);
    }
    return (
      lists.findMoreInTown(place, kind, place.reachKm) ??
      cameras.findInTown(place, getReachKm(place)) ??
      findMoreInTown(place, kind)
    );
  };
}
