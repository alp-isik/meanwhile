// How far each dot is from every dot that is more important, on a ball of size 1. A dot gets its size from this gap (dot-size.js), so
// they never lie on each other, and each one only grows on the way in.
import { toPoints } from "../sphere.js";

// More than any two places on the ball are apart.
const ALONE = 9;

// A crowd of dots is kept in cells of space, small ones and large ones: about 25, 200 and 800 km wide. In a town the small cells give
// the nearest dot among a few, and a place far from all others needs a look at only a few large ones. Powers of two, so a place at the
// edge of a cell never falls in the wrong one.
const CELL_SIZES = [1 / 256, 1 / 32, 1 / 8];
// More cells than the ball is wide in the finest grid, and one more to each side.
const CELLS = 1024;
// So few dots are looked at one by one: that is shorter than a look into all cells around.
const FEW_DOTS = 500;
const toKey = (x, y, z) => (x * CELLS + y) * CELLS + z;

// How far a value is outside of a cell, in one direction. No dot in there is nearer.
const getWayOut = (value, start, size) => Math.max(start - value, value - start - size, 0);

// The dots that others give way to. More of them can come at any time.
export function createCrowd(points = []) {
  const all = [];
  // cells: by key, the corner of a cell, and where the points of its dots start in all, in the order they came.
  const grids = CELL_SIZES.map((size) => ({ size, cells: new Map() }));
  const everyone = { starts: [] };

  function addToGrid({ size, cells }, x, y, z, start) {
    const [i, j, k] = [Math.floor(x / size), Math.floor(y / size), Math.floor(z / size)];
    const key = toKey(i + CELLS / 2, j + CELLS / 2, k + CELLS / 2);
    const cell = cells.get(key);
    if (cell === undefined) {
      cells.set(key, { corner: [i * size, j * size, k * size], starts: [start] });
    } else {
      cell.starts.push(start);
    }
  }

  function add(more) {
    for (let i = 0; i < more.length; i += 3) {
      const [x, y, z] = [more[i], more[i + 1], more[i + 2]];
      for (const grid of grids) {
        addToGrid(grid, x, y, z, all.length);
      }
      everyone.starts.push(all.length);
      all.push(x, y, z);
    }
  }
  add(points);

  // Of the dots of one cell, and only of the first ones in all. least: the nearest one so far.
  function getLeastOf(cell, least, x, y, z, end) {
    if (cell === undefined) {
      return least;
    }
    for (const at of cell.starts) {
      if (at >= end) {
        break;
      }
      least = Math.min(least, (x - all[at]) ** 2 + (y - all[at + 1]) ** 2 + (z - all[at + 2]) ** 2);
    }
    return least;
  }

  // Its own cell first: in a town it has a dot so near that most cells around it can be left out.
  function getLeastAround({ size, cells }, least, x, y, z, end) {
    const [cellX, cellY, cellZ] = [
      Math.floor(x / size),
      Math.floor(y / size),
      Math.floor(z / size),
    ];
    const own = toKey(cellX + CELLS / 2, cellY + CELLS / 2, cellZ + CELLS / 2);
    least = getLeastOf(cells.get(own), least, x, y, z, end);
    for (let i = cellX - 1; i <= cellX + 1; i++) {
      const wayX = getWayOut(x, i * size, size) ** 2;
      for (let j = cellY - 1; j <= cellY + 1; j++) {
        const wayY = wayX + getWayOut(y, j * size, size) ** 2;
        for (let k = cellZ - 1; k <= cellZ + 1; k++) {
          const key = toKey(i + CELLS / 2, j + CELLS / 2, k + CELLS / 2);
          if (key !== own && wayY + getWayOut(z, k * size, size) ** 2 < least) {
            least = getLeastOf(cells.get(key), least, x, y, z, end);
          }
        }
      }
    }
    return least;
  }

  // Most cells can be left out with one look.
  function getLeastOfAll({ size, cells }, least, x, y, z, end) {
    for (const cell of cells.values()) {
      const [cornerX, cornerY, cornerZ] = cell.corner;
      const wayToCell =
        getWayOut(x, cornerX, size) ** 2 +
        getWayOut(y, cornerY, size) ** 2 +
        getWayOut(z, cornerZ, size) ** 2;
      if (wayToCell < least) {
        least = getLeastOf(cell, least, x, y, z, end);
      }
    }
    return least;
  }

  return {
    add,
    // The dots that are here now, without the ones that come later. Gives the way from a place to the nearest of them, squared.
    now() {
      const end = all.length;
      if (end <= FEW_DOTS * 3) {
        return (x, y, z) => getLeastOf(everyone, ALONE ** 2, x, y, z, end);
      }
      return (x, y, z) => {
        let least = ALONE ** 2;
        for (const grid of grids) {
          least = getLeastAround(grid, least, x, y, z, end);
          // A dot outside of the cells around is farther away than one cell.
          if (least <= grid.size ** 2) {
            return least;
          }
        }
        return getLeastOfAll(grids.at(-1), least, x, y, z, end);
      };
    },
  };
}

// A heap: the dot at place i comes before the two at 2i + 1 and 2i + 2, so the first of all is at place 0. Moves the dot at a place down
// until that is true again.
function moveDown(heap, place, isBefore) {
  const dot = heap[place];
  for (let next = 2 * place + 1; next < heap.length; next = 2 * place + 1) {
    if (next + 1 < heap.length && isBefore(heap[next + 1], heap[next])) {
      next += 1;
    }
    if (!isBefore(heap[next], dot)) {
      break;
    }
    heap[place] = heap[next];
    place = next;
  }
  heap[place] = dot;
}

const PLACED = -1;

// Gives the dots of one rank their room. indexes: their numbers. squares: the way of each dot to what is in front of it, squared. It gets
// smaller here.
//
// The next dot has the most room of all that wait, so it takes room only from dots that are nearer to it than its own gap. That gap gets
// smaller with each dot, and so does the belt from south to north where these dots can be.
function placeRank(points, indexes, squares) {
  const getNorth = (dot) => points[dot * 3 + 1];
  const belt = indexes.toSorted((a, b) => getNorth(a) - getNorth(b));
  const placeInBelt = new Uint32Array(squares.length);
  belt.forEach((dot, at) => (placeInBelt[dot] = at));

  // The room of each dot as the heap knows it, or PLACED. A dot that lost some since then finds its right place only when it comes first:
  // that is enough, because no dot ever gets more room.
  const known = squares.slice();
  const isBefore = (a, b) => known[a] > known[b] || (known[a] === known[b] && a < b);
  const heap = [...indexes];
  for (let i = heap.length >> 1; i >= 0; i--) {
    moveDown(heap, i, isBefore);
  }

  // Keeps the ones that wait away from this dot, in the belt from its place to one end. step: 1 to the north, -1 to the south.
  function takeRoom(dot, step) {
    const [x, y, z] = [points[dot * 3], points[dot * 3 + 1], points[dot * 3 + 2]];
    for (let at = placeInBelt[dot] + step; at >= 0 && at < belt.length; at += step) {
      const other = belt[at];
      const wayNorth = (points[other * 3 + 1] - y) ** 2;
      if (wayNorth > squares[dot]) {
        break;
      }
      if (known[other] !== PLACED) {
        const away = (points[other * 3] - x) ** 2 + wayNorth + (points[other * 3 + 2] - z) ** 2;
        squares[other] = Math.min(squares[other], away);
      }
    }
  }

  while (known[heap[0]] !== PLACED) {
    const dot = heap[0];
    if (known[dot] > squares[dot]) {
      known[dot] = squares[dot];
    } else {
      known[dot] = PLACED;
      takeRoom(dot, 1);
      takeRoom(dot, -1);
    }
    moveDown(heap, 0, isBefore);
  }
}

// points: x, y and z of each dot. ranks: a dot with a higher number is more important. Of those with the same number, the next dot is
// always the one with the most room around it. inFront: what now() of a crowd gave. All of these dots give way to that crowd.
export function getGaps(points, ranks, inFront = createCrowd().now()) {
  const squares = new Float32Array(ranks.length);
  for (let i = 0; i < squares.length; i++) {
    squares[i] = inFront(points[i * 3], points[i * 3 + 1], points[i * 3 + 2]);
  }
  // The more important ones that have their room already.
  const placed = createCrowd();
  for (const rank of [...new Set(ranks)].sort((a, b) => b - a)) {
    const indexes = [...squares.keys()].filter((i) => ranks[i] === rank);
    const toPlaced = placed.now();
    for (const i of indexes) {
      const [x, y, z] = [points[i * 3], points[i * 3 + 1], points[i * 3 + 2]];
      squares[i] = Math.min(squares[i], toPlaced(x, y, z));
    }
    placeRank(points, indexes, squares);
    placed.add(indexes.flatMap((i) => [...points.subarray(i * 3, i * 3 + 3)]));
  }
  return squares.map(Math.sqrt);
}

// The saved cameras of all lists have their room before all others, so they give way only to each other. Gives { points, getGap }.
// getGap(camera): how far it is from every more important saved one, or undefined when it is none of them.
export function createSavedDots(cameras) {
  const points = toPoints(cameras);
  const gaps = getGaps(
    points,
    cameras.map(({ isGood }) => (isGood ? 1 : 0)),
  );
  const gapOf = new Map(cameras.map(({ id }, i) => [id, gaps[i]]));
  return { points, getGap: ({ id }) => gapOf.get(id) };
}

// How far each dot is from the nearest one of some others.
export function getWays(points, others) {
  const toOthers = createCrowd(others).now();
  const ways = new Float32Array(points.length / 3);
  for (let i = 0; i < ways.length; i++) {
    ways[i] = Math.sqrt(toOthers(points[i * 3], points[i * 3 + 1], points[i * 3 + 2]));
  }
  return ways;
}
