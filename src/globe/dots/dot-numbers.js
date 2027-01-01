// The numbers of all dots of one list, side by side, so the graphics card draws them in one go however many there are. More dots can come
// at any time.
import { InstancedBufferAttribute } from "three";

// geometry: of the dots. sizes: by the name of each attribute, how many numbers a dot has there.
export function createDotNumbers(geometry, sizes) {
  const names = Object.keys(sizes);
  let count = 0;
  let room = 0;

  // The room doubles, so more dots hardly ever cost a copy of the ones before.
  function makeRoom(needed) {
    if (needed <= room) {
      return;
    }
    room = Math.max(needed, 2 * room);
    // An attribute cannot grow. The graphics card lets go of the old ones, and takes the new ones with the next drawing.
    geometry.dispose();
    for (const name of names) {
      const array = new Float32Array(room * sizes[name]);
      array.set(geometry.getAttribute(name)?.array ?? []);
      geometry.setAttribute(name, new InstancedBufferAttribute(array, sizes[name]));
    }
  }

  // Also a list without a dot has its attributes.
  makeRoom(1);
  geometry.instanceCount = 0;

  // numbers: by name, those of the dots from this one on. Only these go to the graphics card.
  function put(start, numbers) {
    for (const [name, some] of Object.entries(numbers)) {
      const attribute = geometry.getAttribute(name);
      attribute.array.set(some, start * sizes[name]);
      attribute.addUpdateRange(start * sizes[name], some.length);
      attribute.needsUpdate = true;
    }
  }

  return {
    put,
    // Gives the number of the first new dot.
    add(more, numbers) {
      const start = count;
      makeRoom(start + more);
      put(start, numbers);
      count += more;
      geometry.instanceCount = count;
      return start;
    },
    // name: of an attribute with one number for each dot.
    get: (name, index) => geometry.getAttribute(name).array[index],
  };
}
