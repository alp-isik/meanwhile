// A hidden Chrome for the tools, with a profile of its own that goes away with it. Pages behind each other draw as if they were in front.
// CHROME_PATH says where Chrome is, when it is not in its usual place.
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const START_MS = 20 * 1000;
const CHROMES = [
  process.env.CHROME_PATH,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
];
const CHROME_FLAGS = [
  "--headless=new",
  "--remote-debugging-port=0",
  "--no-first-run",
  "--mute-audio",
  "--hide-scrollbars",
  "--disable-background-timer-throttling",
  "--disable-renderer-backgrounding",
  "--disable-backgrounding-occluded-windows",
];

export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Gives { send, on, close }.
export async function startChrome() {
  const file = CHROMES.find((one) => one && fs.existsSync(one));
  if (file === undefined) {
    throw new Error("No Chrome found. Put its path in CHROME_PATH.");
  }
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), "meanwhile-chrome-"));
  const chrome = spawn(file, [...CHROME_FLAGS, `--user-data-dir=${profile}`, "about:blank"], {
    stdio: "ignore",
  });
  // Chrome writes its port there, and then its address.
  const portFile = path.join(profile, "DevToolsActivePort");
  const readPort = () => (fs.existsSync(portFile) ? fs.readFileSync(portFile, "utf8") : "");
  const end = Date.now() + START_MS;
  while (!readPort().includes("/devtools/") && Date.now() < end) {
    await sleep(50);
  }
  const [port, target] = readPort().trim().split("\n");
  const socket = new WebSocket(`ws://127.0.0.1:${port}${target}`);
  await new Promise((resolve, reject) => {
    socket.addEventListener("open", resolve, { once: true });
    socket.addEventListener("error", reject, { once: true });
  });
  const waiting = new Map();
  const listeners = new Map();
  socket.addEventListener("message", ({ data }) => {
    const { id, result, error, method, params, sessionId } = JSON.parse(data);
    if (method !== undefined) {
      listeners.get(`${sessionId} ${method}`)?.(params);
      return;
    }
    waiting.get(id)?.(error === undefined ? result : Promise.reject(new Error(error.message)));
    waiting.delete(id);
  });
  let lastId = 0;
  return {
    send(method, params = {}, sessionId) {
      lastId += 1;
      const id = lastId;
      return new Promise((resolve) => {
        waiting.set(id, resolve);
        socket.send(JSON.stringify({ id, method, params, sessionId }));
      });
    },
    // hear(params): called each time that this event of Chrome comes.
    on: (method, hear, sessionId) => listeners.set(`${sessionId} ${method}`, hear),
    async close() {
      const gone = new Promise((resolve) => chrome.on("exit", resolve));
      chrome.kill();
      await gone;
      fs.rmSync(profile, { recursive: true, force: true, maxRetries: 20, retryDelay: 100 });
    },
  };
}

// An empty page with a storage of its own. Gives { send, on, run, close }. run(expression): its value in the page, also of a promise.
export async function openPage(chrome) {
  const { browserContextId } = await chrome.send("Target.createBrowserContext");
  const { targetId } = await chrome.send("Target.createTarget", {
    url: "about:blank",
    browserContextId,
  });
  const { sessionId } = await chrome.send("Target.attachToTarget", { targetId, flatten: true });
  const send = (method, params) => chrome.send(method, params, sessionId);
  return {
    send,
    on: (method, hear) => chrome.on(method, hear, sessionId),
    async run(expression) {
      const answer = await send("Runtime.evaluate", {
        expression,
        returnByValue: true,
        awaitPromise: true,
      });
      return answer.result.value;
    },
    close: () => chrome.send("Target.disposeBrowserContext", { browserContextId }),
  };
}
