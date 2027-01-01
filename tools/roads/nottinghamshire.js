// src/cameras/roads/nottinghamshire.json: the streets of Nottingham, Mansfield, Newark and the towns around them, from the traffic control
// center of the city and the county. Its places are in OpenStreetMap.
//
// The folder holds index.json: its cameras as { id, town, spot, latitude, longitude }, only the ones that showed a street when somebody
// looked by day. id: the number in the name of the picture, such as "240" for images240.jpg.
import { readList } from "../road-pictures.js";

const toRow = ({ id, town, spot, latitude, longitude }) => [id, town, spot, latitude, longitude];

export default { read: (folder) => readList(folder, "index.json"), toRow };
