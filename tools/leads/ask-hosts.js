// Asks servers gently: robots.txt first, one question at a time to each host with a pause between two, and never again after a no.
import { OUR_NAME, isOpenTo, readRobots } from "./robots.js";
import { findBadAddress } from "./lead-list.js";

const ANSWER_MS = 20000;
export const SILENT = "does not answer";
export const CLOSED = "closed to our tools";
const MOST_REDIRECTS = 3;
const REFUSALS = [401, 403, 429];
// A browser gets over these, and Node does not.
const ONLY_FOR_BROWSERS = {
  UNABLE_TO_VERIFY_LEAF_SIGNATURE: "its certificate is not whole",
  UNABLE_TO_GET_ISSUER_CERT_LOCALLY: "its certificate is not whole",
  UNABLE_TO_GET_ISSUER_CERT: "its certificate is not whole",
  HTTPParserError: "its answer is not clean HTTP",
};
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Reads until mostBytes, and leaves the rest at the server.
async function readBytes(response, mostBytes) {
  const parts = [];
  let length = 0;
  for await (const part of response.body ?? []) {
    parts.push(part);
    length += part.length;
    if (length > mostBytes) {
      break;
    }
  }
  return Buffer.concat(parts);
}

// known: Map of host to { robots, stopped } from a run before. save(host, state) keeps a new state.
export function makeAsker({ pauseMs, known = new Map(), save = () => {} }) {
  const hosts = new Map();

  function getHost(address) {
    const { host } = new URL(address);
    if (!hosts.has(host)) {
      hosts.set(host, { name: host, turn: Promise.resolve(), pauseMs, ...known.get(host) });
    }
    return hosts.get(host);
  }

  function stop(host, reason) {
    host.stopped ??= reason;
    save(host.name, { robots: host.robots, stopped: host.stopped });
  }

  // One question, when all questions before it to this host are done. ms: from the question to the last byte.
  function askOnce(host, address, { headers, mostBytes = Infinity } = {}) {
    const work = host.turn.then(async () => {
      const startedAt = Date.now();
      try {
        const response = await fetch(address, {
          headers: { "user-agent": `${OUR_NAME}/1.0`, ...headers },
          redirect: "manual",
          signal: AbortSignal.timeout(ANSWER_MS),
        });
        const bytes = await readBytes(response, mostBytes);
        return {
          status: response.status,
          headers: response.headers,
          bytes,
          ms: Date.now() - startedAt,
        };
      } catch (error) {
        const code = error.cause?.code ?? error.cause?.name ?? error.name;
        return ONLY_FOR_BROWSERS[code]
          ? { problem: ONLY_FOR_BROWSERS[code], needsEyes: true }
          : { problem: SILENT, note: code };
      }
    });
    host.turn = work.then(() => wait(host.pauseMs));
    return work;
  }

  // A busy server drops a question now and then.
  async function askTwice(host, address, options) {
    const answer = await askOnce(host, address, options);
    return answer.problem === SILENT ? askOnce(host, address, options) : answer;
  }

  async function loadRobots(host, address) {
    let next = new URL("/robots.txt", address).href;
    for (let i = 0; i <= MOST_REDIRECTS; i++) {
      const answer = await askTwice(getHost(next), next);
      if (answer.problem) {
        return stop(host, answer);
      }
      const { status, headers, bytes } = answer;
      if (REFUSALS.includes(status) || status >= 500) {
        return stop(host, { problem: CLOSED, note: `robots.txt answers ${status}` });
      }
      if (status >= 300 && status < 400 && headers.has("location")) {
        next = new URL(headers.get("location"), next).href;
        continue;
      }
      const text = status === 200 ? bytes.toString() : "";
      host.robots = readRobots(/^\s*</.test(text) ? "" : text);
      return save(host.name, { robots: host.robots });
    }
    return stop(host, { problem: CLOSED, note: "robots.txt leads nowhere" });
  }

  // Gives { status, headers, bytes, ms, address } of the last address, or { problem, note, needsEyes, isRefusal }.
  async function ask(address, options) {
    let next = address;
    for (let i = 0; i <= MOST_REDIRECTS; i++) {
      const host = getHost(next);
      host.reading ??= host.robots || host.stopped ? Promise.resolve() : loadRobots(host, next);
      await host.reading;
      if (host.stopped) {
        return { ...host.stopped, isStopped: true };
      }
      host.pauseMs = Math.max(pauseMs, host.robots.pauseSeconds * 1000);
      if (!isOpenTo(host.robots, next)) {
        return {
          problem: CLOSED,
          note: "robots.txt closes this folder",
          isClosed: true,
        };
      }
      const answer = await askTwice(host, next, options);
      if (answer.problem) {
        return answer;
      }
      if (REFUSALS.includes(answer.status)) {
        stop(host, { problem: `the host answers ${answer.status}` });
        return { ...host.stopped, isRefusal: true };
      }
      const to = answer.headers.get("location");
      if (answer.status < 300 || answer.status >= 400 || !to) {
        return answer.status === 200
          ? { ...answer, address: next }
          : { problem: `answers ${answer.status}` };
      }
      const from = next;
      next = new URL(to, from).href;
      const bad = from.startsWith("https:") && findBadAddress(next);
      if (bad) {
        return { problem: `leads to another address: ${bad}` };
      }
    }
    return { problem: "leads from one address to the next" };
  }

  return { ask, stop: (address, reason) => stop(getHost(address), reason), getHost };
}
