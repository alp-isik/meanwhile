// Opens the modules of the app, such as the lists of cameras, in a tool: Vite reads them as the app does. Close it after the last one.
//
//   const app = await openApp();
//   const { loadAllLists } = await app.ssrLoadModule("/tools/lists.js");
//   await app.close();
import { createServer } from "vite";

export const openApp = () =>
  createServer({
    configFile: false,
    server: { middlewareMode: true, ws: false },
    appType: "custom",
    logLevel: "error",
  });
