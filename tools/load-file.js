// Loads a large file to the disk. The old file stays until the new one is here as a whole.
import { createWriteStream } from "node:fs";
import fs from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { setTimeout as wait } from "node:timers/promises";

const TRIES = 3;
const PAUSE_MS = 20_000;
const LONGEST_MS = 10 * 60_000;

async function loadOnce(address, file) {
  const answer = await fetch(address, { signal: AbortSignal.timeout(LONGEST_MS) });
  if (!answer.ok) {
    throw new Error(`the answer was ${answer.status}`);
  }
  await pipeline(Readable.fromWeb(answer.body), createWriteStream(`${file}.part`));
  await fs.rename(`${file}.part`, file);
}

export async function loadFile(address, file) {
  await fs.mkdir(path.dirname(file), { recursive: true });
  for (let turn = 1; ; turn++) {
    try {
      return await loadOnce(address, file);
    } catch (error) {
      if (turn === TRIES) {
        throw new Error(`${address} does not load: ${error.message}`, { cause: error });
      }
      await wait(PAUSE_MS);
    }
  }
}
