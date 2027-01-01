// src/cameras/roads/american-rivers.json: the cameras at the rivers of the United States (U.S. Geological Survey, public domain), for who
// looks up their own town.
//
// list.json: https://api.waterdata.usgs.gov/nims/v0/cameras
import fs from "node:fs/promises";
import { CAMERAS_OF_THE_WORLD } from "../../src/cameras/world.js";
import { readList } from "../road-pictures.js";
import { nameTown } from "../road-rows.js";

const CHOSEN = new URL("../../src/cameras/america/cameras.json", import.meta.url);
const DAY_MS = 24 * 3600 * 1000;
// The inside of a box, a pipe or a tank.
const NO_VIEW = /a(?:gri|rgi)drain|storm sewer|flumes and tanks|\btile$|harlan_tile/i;
// Picked out by eye: a lens that shows one pink color, the inside of a culvert, a field for the sport of children, and one that was black at
// dusk.
const BAD_VIEWS = new Set([
  "WI_Ashland_Breakwater_Lighthouse_Chequamegon_Bay_LIGHTHOUSE",
  "WI_Discovery_Farms_Bioreactor_Outlet_near_Kewaunee_OUTLET_FLUME",
  "OH_Wetland_Outflow_near_Winn_Rd_near_Defiance_OUTLET_FLUME",
  "WI_Wetland_Outlet_nr_Ogdensburg",
  "WI_Underwood_Creek_near_Elm_Grove_Soccer_Field_SIDEVIEW",
  "WI_Little_Menomonee_River_near_Freistadt_FISH_CAMERA",
  // The address of another one here, but for one capital letter.
  "IN_Black_Creek_at_Darling_Road_near_Harlan",
]);
// Views outside that their words would leave out.
const GOOD_VIEWS = new Set([
  "OH_Wetland_Outflow_near_Winn_Rd_near_Defiance_OUTLET_AGRIDRAIN",
  "WI_GLRI_Bioreactor_outlet_near_Duvall_DITCH",
  "WI_GLRI_Bioreactor_inlet_near_Duvall_FIELD",
]);
// Names that say only the number of a farm or a street.
const NAMES = {
  WI_KK16th_DOWN_LOOKING: "Kinnickinnic River at 16th Street, looking down",
  WI_KK16th_SIDEVIEW: "Kinnickinnic River at 16th Street, from the side",
  WI_MT1_STAFF: "Farm stream near Athens, the gauge",
  WI_MT1_FLUME_OVERVIEW: "Farm stream near Athens, the channel",
  WI_MT3_STAFF: "Farm stream near Milan, the gauge",
  WI_MT3_FLUME_OVERVIEW: "Farm stream near Milan, the channel",
  WI_KD1_STAFF: "Farm stream near Kewaunee, the gauge",
  WI_KD1_FLUME_OVERVIEW: "Farm stream near Kewaunee, the channel",
  WI_KD2_STAFF: "Second farm stream near Kewaunee, the gauge",
  WI_KD2_FLUME_OVERVIEW: "Second farm stream near Kewaunee, the channel",
  WI_GLRI_East_River_Waterway_SW3_FLUME: "Farm stream by the East River, the channel",
  WI_GLRI_East_River_Waterway_SW3_STAFF: "Farm stream by the East River, the gauge",
  WI_Glri_Waterway_Number_6_nr_Morrison: "Farm stream near Morrison, the gauge",
  WI_Glri_Waterway_Number_6_nr_Morrison_Field: "Farm stream near Morrison, the field",
  WI_Glri_Waterway_Number_6_nr_Morrison_Flume: "Farm stream near Morrison, the channel",
  WI_GLRI_Bioreactor_inlet_near_Duvall_FIELD: "Farm water filter near Duvall, the field",
  WI_GLRI_Bioreactor_outlet_near_Duvall_DITCH: "Farm water filter near Duvall, the ditch",
  WI_Discovery_Farms_Bioreactor_Outlet_near_Kewaunee_OVERVIEW: "Farm water filter near Kewaunee",
  WI_South_Point_Biofilter_INLET_BASIN_at_Madison: "South Point rain basin at Madison",
  WI_South_Point_Biofilter_INLET_FLUME_at_Madison: "South Point rain basin at Madison, the channel",
  WI_Treatment_Wetland_2_Outlet_near_Kaukauna_SUMP_PUMP: "Wetland near Kaukauna, the outlet",
  WI_Treatment_Wetland_2_Surface_Inlet_near_Kaukauna_FIELD: "Wetland near Kaukauna, the field",
  WI_Treatment_Wetland_2_Surface_Inlet_near_Kaukauna_Staff: "Wetland near Kaukauna, the gauge",
  WI_Treatment_Wetland_2_Surface_Inlet_near_Kaukauna_Wetland_Overview: "Wetland near Kaukauna",
  OH_Outflow_tile_to_bioreactor_near_Mark_Center_FIELD: "Farm near Mark Center, the field",
  OH_Outflow_tile_to_bioreactor_near_Mark_Center_STREAM: "Farm near Mark Center, the stream",
  OH_Wetland_Outflow_near_Winn_Rd_near_Defiance_OUTLET_AGRIDRAIN:
    "Wetland near Defiance, the outlet",
  OH_Inflow_to_wetland_near_Winn_Road_near_Defiance_FLUME: "Wetland near Defiance, the channel",
  OH_Inflow_to_wetland_near_Winn_Road_near_Defiance_STAFF: "Wetland near Defiance, the gauge",
  IN_Overland_Flow_North_of_Cr_1000_N_nr_Decatur: "Field near Decatur",
  IN_Overland_Flow_North_of_Cr_1000_N_nr_Decatur_Above_Flume:
    "Field near Decatur, above the channel",
  IN_Overland_Flow_North_of_Cr_1000_N_nr_Decatur_Staff: "Field near Decatur, the gauge",
  IN_Overland_Flow_East_of_Bull_Rapids_Road_near_Harlan_FIELD: "Field near Harlan",
  IN_Overland_Flow_East_of_Bull_Rapids_Road_near_Harlan_FLUME: "Field near Harlan, the channel",
  IN_Overland_Flow_East_of_Bull_Rapids_Road_near_Harlan_STAFF: "Field near Harlan, the gauge",
  KY_Rock_Lick_Cr_at_State_Hwy_158_nr_Sharkey_Sta_D: "Rock Lick Creek at State Highway 158",
  PA_Beaver_Creek_Reservoir_Lower_Staff: "Beaver Creek Reservoir, the lower gauge",
  PA_Beaver_Creek_Reservoir_Upper_Staff: "Beaver Creek Reservoir, the upper gauge",
};
// What a camera at a river looks at stands at the end of its name.
const ENDS = [
  [/ staff(?: gage| view)?$/i, ", the gauge"],
  [/ thermal$/i, ", in the colors of heat"],
  [/ (?:above water )?fish camera(?: looking down)?$/i, ", looking down at the fish"],
  [/ (?:inlet |above )?flume$/i, ", the channel"],
  [/ (?:wetland )?overview$/i, ", wide view"],
  [/ field$/i, ", the field"],
];
const ZONES = {
  "US/Eastern": "America/New_York",
  "US/East-Indiana": "America/Indiana/Indianapolis",
  "US/Central": "America/Chicago",
  "US/Mountain": "America/Denver",
  "US/Arizona": "America/Phoenix",
  "US/Alaska": "America/Anchorage",
};
// The list gives a wrong time zone for these.
const RIGHT_ZONES = {
  ID_Clearwater_River_at_Orofino: "America/Los_Angeles",
  ID_Clearwater_River_at_Spalding: "America/Los_Angeles",
  ID_South_Fork_Coeur_d_Alene_River_above_Placer_Creek_at_Wallace: "America/Los_Angeles",
  IN_Kankakee_River_at_Shelby: "America/Chicago",
  IN_Spillway_Downstream_of_Dunns_Bridge: "America/Chicago",
  MI_East_Branch_St_Joseph_River_at_Territorial_Road_near_Waldron: "America/New_York",
  ND_Crooked_Creek_near_Emerson: "America/Denver",
  ND_Little_Missouri_River_at_Marmarth: "America/Denver",
  NY_East_Branch_Ausable_River_at_Au_Sable_Forks: "America/New_York",
  SD_Cheyenne_River_near_Wasta: "America/Denver",
  SD_Rapid_Creek_above_Canyon_Lake_near_Rapid_City: "America/Denver",
  SD_Rapid_Creek_at_Rapid_City: "America/Denver",
  SD_Spearfish_Creek_at_Spearfish: "America/Denver",
  TX_Blanco_River_at_Wimberley: "America/Chicago",
};
// How the list shortens its words.
const LONG = [
  [/\bnr\b/gi, "near"],
  [/\babv\b/gi, "above"],
  [/\bblw\b/gi, "below"],
  [/\b(Rv|Riv|R)\b\.?/g, "River"],
  [/\b(Ck|Cr|C)\b\.?/g, "Creek"],
  [/\bFk\b/g, "Fork"],
  [/\bLk\b/g, "Lake"],
  [/\bBr\b/g, "Bridge"],
  [/\b(HWY|Hwy)\b/g, "Highway"],
];
const SMALL = /^(at|near|above|below|of|the|in|on|and|from|to)$/i;

// "RIO RUIDOSO ABOVE RUIDOSO" gives "Rio Ruidoso above Ruidoso".
const isLoud = (name) => !/[a-z]{2}/.test(name.replace(/\b(near|above|below|at|of|the)\b/g, ""));
const quieten = (name, loud) =>
  name
    .split(" ")
    .map((word, i) => {
      if (i > 0 && SMALL.test(word)) {
        return word.toLowerCase();
      }
      return (loud ? /^[A-Z]{2,}$/ : /^[A-Z]{4,}$/).test(word)
        ? word[0] + word.slice(1).toLowerCase()
        : word;
    })
    .join(" ");

// "Sacramento R A Rio Vista" of California: an A alone is "at" there. The name of the state at the end goes.
function nameSpot(state, name) {
  const long = LONG.reduce((text, [short, word]) => text.replace(short, word), name);
  const whole = state === "CA" ? long.replace(/ A (?=\w{2})/g, " at ") : long;
  const plain = whole.replace(/_/g, " ").replace(/\s+/g, " ").trim();
  const ended = ENDS.reduce((text, [end, words]) => text.replace(end, words), plain);
  return quieten(ended.replace(new RegExp(`,? ${state}$`), ""), isLoud(name));
}

// "Kickapoo River at La Farge" gives "La Farge", for a place that no list of towns holds.
const nameAfter = (spot) =>
  / (?:at|near) ([A-Z][a-z]+(?: [A-Z][a-z]+)?)(?:,|$)/.exec(spot)?.[1] ?? spot;

function toRow({ camId, camName, lat, lng, tz, stateAbrv }) {
  const [latitude, longitude] = [lat, lng].map((degrees) => Number(Number(degrees).toFixed(4)));
  const spot = NAMES[camId] ?? nameSpot(stateAbrv, camName);
  const town = nameTown({ latitude, longitude });
  return [
    camId,
    town ?? nameAfter(spot),
    spot,
    latitude,
    longitude,
    RIGHT_ZONES[camId] ?? ZONES[tz] ?? tz,
  ];
}

export default {
  read: (folder) => readList(folder, "list.json"),
  pickCameras(cameras) {
    const newest = Math.max(...cameras.map(({ newestImageDT }) => Date.parse(newestImageDT ?? 0)));
    return cameras
      .filter(
        ({ hideCam, newestImageDT }) => !hideCam && newest - Date.parse(newestImageDT) < DAY_MS,
      )
      .filter(({ camId, camName, camDesc }) => {
        const words = `${camId.replaceAll("_", " ")} ${camName} ${camDesc}`;
        return GOOD_VIEWS.has(camId) || (!NO_VIEW.test(words) && !BAD_VIEWS.has(camId));
      });
  },
  toRow,
  inTheApp: [...CAMERAS_OF_THE_WORLD, ...JSON.parse(await fs.readFile(CHOSEN, "utf8"))],
};
