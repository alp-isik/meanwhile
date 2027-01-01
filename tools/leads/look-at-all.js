// Looks at all leads: many hosts at the same time, one question at a time to each, and a second look some minutes later at each one
// whose first look does not say how old it is.
import { SILENT } from "./ask-hosts.js";
import { lookAtLead } from "./look-at-lead.js";
import { isVideo } from "./lead-list.js";

const FIRST_TRIES = 3;
const DAY_MS = 24 * 3600 * 1000;
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export const isOfToday = ({ modified, at }) =>
  Boolean(modified) && Math.abs(at - Date.parse(modified)) < DAY_MS;

const needsSecondLook = (lead, look) => !look.problem && (isVideo(lead) || !isOfToday(look));

// The first, the middle and the last one say more about a host than three neighbors.
function startSpread(leads) {
  const first = [...new Set([0, Math.floor(leads.length / 2), leads.length - 1])];
  return [...first.map((i) => leads[i]), ...leads.filter((lead, i) => !first.includes(i))];
}

async function lookAtHost(leads, { asker, folder, looks, keep }) {
  const first = [];
  let badInRow = 0;
  for (const lead of startSpread(leads)) {
    let look = looks.get(lead.address)?.[0];
    if (!look) {
      look = await lookAtLead(asker, lead, folder);
      // The host is closed, so nobody asked for this one.
      if (look.isStopped) {
        return;
      }
      keep(lead, { look: 1, ...look });
    }
    if (look.isClosed) {
      continue;
    }
    first.push(look);
    badInRow = look.problem === SILENT ? badInRow + 1 : 0;
    if (look.isRefusal) {
      asker.stop(lead.address, { problem: look.problem });
      return;
    }
    const isAllBad = first.length === FIRST_TRIES && first.every(({ problem }) => problem);
    if (isAllBad || badInRow >= FIRST_TRIES) {
      asker.stop(lead.address, { problem: "the host gives nothing", note: look.problem });
      return;
    }
  }
}

async function lookAgain(leads, { asker, folder, looks, keep, againMs }) {
  for (const lead of leads) {
    const [first, second] = looks.get(lead.address) ?? [];
    if (!first || second || !needsSecondLook(lead, first)) {
      continue;
    }
    await wait(Math.max(0, first.at + againMs - Date.now()));
    const look = await lookAtLead(asker, lead, folder, true);
    if (look.isStopped) {
      return;
    }
    keep(lead, { look: 2, ...look });
  }
}

async function forEachHost(leads, atOnce, work) {
  const hosts = [...Map.groupBy(leads, ({ address }) => new URL(address).host).values()];
  // The longest one starts first, because it says when all are done.
  hosts.sort((a, b) => b.length - a.length);
  const next = async () => {
    while (hosts.length > 0) {
      await work(hosts.shift());
    }
  };
  await Promise.all(Array.from({ length: atOnce }, next));
}

// looks: Map of address to its looks so far. save(line) keeps each new one at once. againMs: 0 for no second look.
export async function lookAtAll(leads, { asker, folder, looks, save, atOnce, againMs }) {
  const keep = (lead, look) => {
    const line = { id: lead.id, address: lead.address, at: Date.now(), ...look };
    looks.set(lead.address, [...(looks.get(lead.address) ?? []), line]);
    save(line);
  };
  const tools = { asker, folder, looks, keep, againMs };
  await forEachHost(leads, atOnce, (ofHost) => lookAtHost(ofHost, tools));
  if (againMs > 0) {
    await forEachHost(leads, atOnce, (ofHost) => lookAgain(ofHost, tools));
  }
}
