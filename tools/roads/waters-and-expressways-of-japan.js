// src/cameras/roads/waters-and-expressways-of-japan.json: rivers of Yamaguchi, Aichi, Kumamoto, Saitama, Nagaoka, Chiyoda, Hamamatsu and Suwa, and
// the expressways of Osaka and Kobe, with the roads of Yamaguchi, each from the page of its owner.
//
// index.json: the cameras as { id, name, latitude, longitude }, with the names of their pages:
//   yamaguchi: https://y-bousai.pref.yamaguchi.lg.jp/citizen/camera/krc_camera_list.aspx and krc_camera_station_info.aspx, the river and the address
//   yamaguchi-roads: https://www.roadinfo.pref.yamaguchi.lg.jp/getCamera, exact degrees
//   aichi: https://www.kasen-aichi.jp/CameraList_1.html to CameraList_8.html, and the address on the page of each camera
//   kumamoto: https://came-sv7.bousai.pref.kumamoto.jp/CameraWeb/camera_genkyozu_shirokawa.php and the other parts. The most of its cameras are
//     in rivers-of-japan already, so only five are here.
//   saitama: the list of https://www.flood-info.city.saitama.jp/, exact degrees
//   nagaoka: https://www.kishou.city.nagaoka.niigata.jp/camera/guest/showMap.php
//   hanshin: the places of Argus, up to about 1 km off
//   chiyoda: https://chiyoda-kasen.tenki.ne.jp/picture_list.html, and suwa: https://city-suwa.jyouho.net/camera_01.php
//   hamamatsu: https://www.hamamatsu-dobokubousai.net/list.php, the cameras of the prefecture there. One at a school for small children is out.
//     The places: https://www.arcgis.com/home/item.html?id=5a0167bb733144c18e4e7c121459eb5e
// With only an address, the camera stands in the middle of its district (../japanese-places.js). Out: notices ("being adjusted").
export { default } from "./camera-index.js";
