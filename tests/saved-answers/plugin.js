import fs from "node:fs/promises";
import { CAMERAS_OF_JAPANESE_PARKS } from "../../src/cameras/japan/parks.js";

const PICTURE_AGE_MS = 20 * 60 * 1000;

// The dev server with saved answers: it puts saved-answers.js in front of the app, and the browser may talk to no other host.
export const RULE =
  "connect-src 'self' blob: ws://localhost:* ws://127.0.0.1:*; img-src 'self' blob: data:; frame-src 'self'";

export function savedAnswers() {
  return {
    name: "saved-answers",
    config: () => ({ server: { headers: { "Content-Security-Policy": RULE } } }),
    transformIndexHtml: () => [
      {
        tag: "script",
        attrs: { src: "/tests/saved-answers/saved-answers.js" },
        injectTo: "head-prepend",
      },
    ],
  };
}

// Online a job copies the pictures of the national parks of Japan next to the page (tools/copy-parks.js). The dev server has a small
// saved picture of each one in their place, 20 minutes old.
export function savedParks() {
  return {
    name: "saved-parks",
    configureServer(server) {
      server.middlewares.use("/parks", async (request, response) => {
        const camera = CAMERAS_OF_JAPANESE_PARKS.find(({ fullPicture }) =>
          request.url.startsWith(fullPicture.replace("parks", "")),
        );
        if (camera !== undefined) {
          const file = new URL(`./${camera.fullPicture}`, import.meta.url);
          response.setHeader("content-type", "image/jpeg");
          response.end(await fs.readFile(file));
          return;
        }
        const takenAt = new Date(Date.now() - PICTURE_AGE_MS).toISOString();
        const times = CAMERAS_OF_JAPANESE_PARKS.map(({ fullPicture }) => [fullPicture, takenAt]);
        response.setHeader("content-type", "application/json");
        response.end(JSON.stringify(Object.fromEntries(times)));
      });
    },
  };
}
