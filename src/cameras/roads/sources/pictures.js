// What most sources of road cameras give: one picture in one size, or a live video with no picture. What the parts mean stands in
// ../../cameras.js.

// A page may show it, but not read it.
export const getOnePicture = (address) => ({
  smallPicture: null,
  fullPicture: address,
  isImageOnly: true,
});

// Many owners send their camera over ipcamlive.com. It gives the newest picture only when the owner has switched that on.
// Its robots.txt closes it to some tools, so ours do not ask it.
export const getIpcamlivePicture = (id) => ({
  ...getOnePicture(`https://www.ipcamlive.com/player/snapshot.php?alias=${id}`),
  isClosedToTools: true,
});

export const getOnlyVideo = (address) => ({
  smallPicture: null,
  fullPicture: null,
  video: address,
});

// The road offices that share one kind of website. Its card "No live camera feed at this time" is 540 pixels wide.
export const get511Picture = (host, id) => ({
  ...getOnePicture(`https://${host}/map/Cctv/${id}`),
  cardWidth: 540,
});

// The number of a camera is the address of its picture, and the owner of that server gets the credit.
export function getPictureOfOwner(id) {
  const host = id.split("/")[0];
  const link = `https://${host}/`;
  return {
    ...getOnePicture(`https://${id}`),
    isWhole: true,
    source: {
      name: host.replace(/^www\./, ""),
      link,
      license: "terms of the source",
      licenseLink: link,
    },
  };
}
