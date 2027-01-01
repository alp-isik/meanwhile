// src/cameras/roads/germany.json: the weather cameras of the Deutscher Wetterdienst that are not chosen ones of the app (CC BY 4.0).
//
// list.html: https://opendata.dwd.de/weather/webcam/
import { readText } from "../road-pictures.js";

// The list has only the names of the folders.
const PLACES = {
  "Hamburg-SW": ["Hamburg", "The harbor, down the Elbe", 53.5497, 9.9683],
  "Lindenberg-NNE": ["Lindenberg", "The weather field at Falkenberg", 52.1669, 14.1225],
  "Offenbach-O": ["Offenbach am Main", "The roofs of the city", 50.103, 8.7541],
  "Schmuecke-SW": ["Schmücke", "The Thuringian Forest at 937 m", 50.6546, 10.7693],
  "Wasserkuppe-SW": ["Wasserkuppe", "The highest mountain of the Rhön", 50.4973, 9.9428],
};

export default {
  async read(folder) {
    const page = await readText(folder, "list.html");
    return [...page.matchAll(/href="([\w-]+)\/"/g)].map(([, id]) => ({ id }));
  },
  pickCameras: (cameras) => cameras.filter(({ id }) => PLACES[id]),
  toRow: ({ id }) => [id, ...PLACES[id]],
};
