// For a source with a new address for each picture: finds the address of the newest one in the text of its page, or null. The page names
// the newest picture first. A page with the pictures of many cameras has the words of each one after its picture: nameInPage.
// pictureFolder: when the page leaves out the folder of its pictures. Some lists write each "/" as "\/".
export function findPictureInPage(text, { nameInPage, pictureFolder = "" }) {
  const end = nameInPage === undefined ? text.length : text.indexOf(nameInPage);
  const words = text.slice(0, Math.max(0, end)).replaceAll("\\/", "/");
  const pictures = words.match(/[\w./-]+\.jpg/g) ?? [];
  const newest = pictures.at(nameInPage === undefined ? 0 : -1);
  return newest === undefined ? null : pictureFolder + newest;
}
