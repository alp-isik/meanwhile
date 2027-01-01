// Small typing mistakes: how many letters differ between what was typed and a name.

// How many letters differ between what was typed and each start of a name: none of it, its first letter, its first two, and so on, a bit
// further than what was typed. Two letters in the wrong order count as one.
function countMistakesOfStarts(typed, name) {
  const width = Math.min(name.length, typed.length + 2) + 1;
  let before = [];
  let above = Array.from({ length: width }, (_, column) => column);
  for (let row = 1; row <= typed.length; row++) {
    const line = [row];
    for (let column = 1; column < width; column++) {
      const isSame = typed[row - 1] === name[column - 1];
      line[column] = Math.min(
        above[column] + 1,
        line[column - 1] + 1,
        above[column - 1] + (isSame ? 0 : 1),
      );
      const isSwapped =
        row > 1 &&
        column > 1 &&
        typed[row - 1] === name[column - 2] &&
        typed[row - 2] === name[column - 1];
      if (isSwapped) {
        line[column] = Math.min(line[column], before[column - 2] + 1);
      }
    }
    before = above;
    above = line;
  }
  return above;
}

export const countMistakes = (typed, name) => Math.min(...countMistakesOfStarts(typed, name));

// "reykjavic" is Reykjavík: one mistake in all of a name, and not in its first letter. "pizza" is not the start of Jizzax.
export const isOneMistakeAway = (typed, name) =>
  name[0] === typed[0] && countMistakesOfStarts(typed, name)[name.length] === 1;
