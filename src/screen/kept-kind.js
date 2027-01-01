// The choice of the filter that the browser keeps for the next visit: "all", "pictures", "films" or "webcams".
const KEY = "meanwhile-shows";

// A browser that keeps nothing starts with all, and so does an app without the webcams of Windy. hasWebcams: this app has them.
export function readKind(hasWebcams) {
  try {
    // A key of older versions that nothing reads any more.
    localStorage.removeItem("meanwhile-youtube");
    const kind = localStorage.getItem(KEY);
    const kinds = ["pictures", "films", ...(hasWebcams ? ["webcams"] : [])];
    return kinds.includes(kind) ? kind : "all";
  } catch {
    return "all";
  }
}

export function keepKind(kind) {
  try {
    localStorage.setItem(KEY, kind);
  } catch {
    // The choice holds until the page closes.
  }
}
