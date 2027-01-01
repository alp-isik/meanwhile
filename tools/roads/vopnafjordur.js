// src/cameras/roads/vopnafjordur.json: the harbor cameras of the municipality Vopnafjörður in the east of Iceland. No license is written.
//
// The page with all of them, and the place of the harbor:
// https://www.vopnafjardarhreppur.is/stjornsysla/stofnanir/vopnafjardarhofn/vefmyndavelar
const CAMERAS = [
  ["1", "Vopnafjörður", "the small boat harbor", 65.7569, -14.8219],
  ["2", "Vopnafjörður", "the pier where the ships land their fish", 65.7569, -14.8219],
  ["3", "Vopnafjörður", "the fjord from the harbor", 65.7569, -14.8219],
];

export default {
  read: () => CAMERAS,
  toRow: (row) => row,
};
