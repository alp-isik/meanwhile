// The words that the map asks for, in our line of credits: OpenStreetMap and OpenMapTiles always, and OpenFreeMap with the long ones.
// They take the place of the credit of our Earth, that nobody sees then.
function createLink(text, address) {
  const element = document.createElement("a");
  element.textContent = text;
  element.href = address;
  return element;
}

export function createStreetCredit() {
  const short = document.createElement("span");
  short.id = "street-credit";
  short.hidden = true;
  short.append(
    createLink("\u00a9 OpenStreetMap", "https://www.openstreetmap.org/copyright"),
    " ",
    createLink("\u00a9 OpenMapTiles", "https://openmaptiles.org/"),
  );
  document.getElementById("earth-credit").before(short);

  const long = document.createElement("span");
  long.className = "for-street";
  long.append("Map: ", createLink("OpenFreeMap", "https://openfreemap.org/"), " \u00b7 ");
  document.querySelector("#globe-credit .more").prepend(long);

  return {
    show(isOn) {
      short.hidden = !isOn;
      document.documentElement.classList.toggle("shows-street", isOn);
    },
  };
}
