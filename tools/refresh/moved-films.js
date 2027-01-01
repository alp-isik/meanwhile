// Puts the new ids of streams that came back in the lists of the live videos. The address of the camera in the app stays.

// As in src/films/more-films.js: the first id of a stream stays in the address.
export const getFilmAddress = ([youtube, , , , , , , firstYoutube = youtube]) =>
  `live-${firstYoutube}`;

// moved: { the old id: the new one }. rows: more-films.json. A new id that is in the lists already changes nothing.
export function moveRows(rows, moved) {
  const used = new Set(rows.map(([youtube]) => youtube));
  return rows.map((row) => {
    const [youtube, ...rest] = row;
    const newId = moved[youtube];
    if (!newId || used.has(newId)) {
      return row;
    }
    return rest.length > 6 ? [newId, ...rest] : [newId, ...rest, youtube];
  });
}

// The same for the text of a file with chosen live videos: youtube: "HggWKlZv9yk". They have an address of their own.
export const moveInCode = (code, moved) =>
  Object.entries(moved).reduce(
    (text, [old, newId]) =>
      text.includes(`"${newId}"`) ? text : text.replace(`youtube: "${old}"`, `youtube: "${newId}"`),
    code,
  );
