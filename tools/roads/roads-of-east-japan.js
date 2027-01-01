// src/cameras/roads/roads-of-east-japan.json: the expressways of NEXCO East from Hokkaido to Nagano, national roads of Saitama and Tochigi,
// National Route 348 in Yamagata, and the roads and rivers of Nomi, Kuzumaki and Gujo, each from the page of its owner.
//
// index.json: the cameras as { id, name, latitude, longitude }, with the names of their pages:
//   nexco: https://www.driveplaza.com/traffic/camera/. The degrees are of the junction, tunnel or rest area in OpenStreetMap, or of the middle
//     between the two junctions that the page names, up to about 10 km off.
//   kanto: https://www.ktr.mlit.go.jp/, the district in the words of each picture
//   route348: https://yamagata-road.net/murasou/route348/camera.html
//   nomi: https://www.road-river-bousai-cam-nomi.jp/monitoring
//   kuzumaki: https://www.town.kuzumaki.lg.jp/bousai-camera/camera-list.html
//   gujo: https://www.city.gujo.gifu.jp/pages/live-camera.html
// Where a page gives only a district, the camera stands in its middle (../japanese-places.js). Out: notices.
import source from "./camera-index.js";

export default { ...source, otherList: ["niigata", "japan"] };
