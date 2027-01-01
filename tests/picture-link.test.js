// The link over a camera picture: where it leads, what it says, and how large it is.
import { expect, test, vi } from "vitest";

const link = vi.hoisted(() => {
  const element = { hidden: true, style: { setProperty: vi.fn() }, removeAttribute: vi.fn() };
  vi.stubGlobal("document", { getElementById: () => element });
  return element;
});
const { showPictureLink } = await import("../src/screen/picture-link.js");

const SIZE = { width: 496, height: 279 };
const CAMERA = {
  name: "Virgen",
  page: "https://a.example/?cam=1",
  source: { name: "The owner" },
};

test("a camera with a page has a link there as large as its picture, and the next one without a page has none", () => {
  showPictureLink(CAMERA, SIZE);
  expect(link).toMatchObject({
    hidden: false,
    href: CAMERA.page,
    ariaLabel: "Open the page of the camera Virgen at The owner, in a new tab",
  });
  expect(link.style.setProperty).toHaveBeenCalledWith("--ratio", 496 / 279);

  showPictureLink({ name: "Hanko" }, SIZE);
  expect(link.hidden).toBe(true);
  expect(link.removeAttribute).toHaveBeenCalledWith("href");
});
