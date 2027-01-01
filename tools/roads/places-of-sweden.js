// src/cameras/roads/places-of-sweden.json: ski areas, harbors, squares, islands, golf courses and building sites of Sweden.
//
// Webbkameror.se shows them with their places: https://webcamcollections.com/map (the JSON in the page, countryCode "SE"). The cameras of
// the mountain stations (airviro.com) and of three airfields come from other open lists. index.json holds { id, name, town, latitude,
// longitude }: id is the address of the picture without "https://", and the names are ours, in English. Out: the parts of ski areas for
// small children, a preschool, and pictures older than a day.
import { readList } from "../road-pictures.js";

const toRow = ({ id, name, town, latitude, longitude }) => [
  id,
  town,
  name,
  Number(latitude.toFixed(5)),
  Number(longitude.toFixed(5)),
];

export default { read: (folder) => readList(folder, "index.json"), toRow };
