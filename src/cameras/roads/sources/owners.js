// For a list with the cameras of many owners, each with a credit of its own. The number of a camera starts with its owner, such as
// "bukovel/bukovel8", and the zone stands in its row, because the owners are in many countries.

// getView(id): the picture or the video of one of its cameras.
export const makeOwner = ({ name, shortName, link, getView }) => ({
  getView,
  source: {
    name,
    ...(shortName && { shortName }),
    link,
    license: "terms of the source",
    licenseLink: link,
  },
});

export const makeOwnerList = (owners) => ({
  getZone: (place, zone) => zone,
  sources: Object.fromEntries(Object.entries(owners).map(([owner, { source }]) => [owner, source])),
  getPictures(id) {
    const cut = id.indexOf("/");
    return owners[id.slice(0, cut)].getView(id.slice(cut + 1));
  },
});
