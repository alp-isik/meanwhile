// Keeps the clouds of the Earth new. A page can stay open for days, and the photo of a new day comes some hours after midnight UTC.
import { askUntilHere } from "../../data/next-ask.js";

// A bit more than the hour that an unfinished part of the photo is kept.
const CHECK_MS = 61 * 60 * 1000;

// showDay(day): tells the day of the clouds that show, or null. Without the clouds of NASA the clean Earth stays, or the clouds that are
// there. Gives a promise that ends after the first question.
export async function keepCloudsNew(earth, showDay) {
  let day = null;

  // Gives true when there are clouds.
  async function update() {
    day = await earth.showClouds().catch(() => day);
    showDay(day);
    return day !== null;
  }

  await askUntilHere(update);
  // The first photo is still asked for above.
  setInterval(() => !document.hidden && day !== null && update(), CHECK_MS);
}
