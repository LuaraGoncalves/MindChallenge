/** Lógica pura do Sudoku: o tabuleiro é um array de 81 números, 0 = vazio. */
export type Board = number[];

function shuffled(values: number[]) {
  const copy = [...values];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const other = Math.floor(Math.random() * (index + 1));
    [copy[index], copy[other]] = [copy[other], copy[index]];
  }
  return copy;
}

export function peers(index: number) {
  const row = Math.floor(index / 9);
  const col = index % 9;
  const boxRow = row - (row % 3);
  const boxCol = col - (col % 3);
  const result = new Set<number>();
  for (let i = 0; i < 9; i += 1) {
    result.add(row * 9 + i);
    result.add(i * 9 + col);
    result.add((boxRow + Math.floor(i / 3)) * 9 + boxCol + (i % 3));
  }
  result.delete(index);
  return [...result];
}

const PEERS = Array.from({ length: 81 }, (_, index) => peers(index));

export function canPlace(board: Board, index: number, value: number) {
  return PEERS[index].every((peer) => board[peer] !== value);
}

/** Casa vazia com menos candidatos (acelera bastante a busca). */
function bestEmptyCell(board: Board): { index: number; candidates: number[] } | undefined {
  let best: { index: number; candidates: number[] } | undefined;
  for (let index = 0; index < 81; index += 1) {
    if (board[index]) continue;
    const candidates = [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((value) => canPlace(board, index, value));
    if (!best || candidates.length < best.candidates.length) best = { index, candidates };
    if (candidates.length <= 1) break;
  }
  return best;
}

function solve(board: Board, random: boolean, limit: number): number {
  const cell = bestEmptyCell(board);
  if (!cell) return 1;
  const { index } = cell;
  let count = 0;
  const candidates = random ? shuffled(cell.candidates) : cell.candidates;
  for (const value of candidates) {
    board[index] = value;
    count += solve(board, random, limit - count);
    if (count >= limit) {
      if (random) return count;
      board[index] = 0;
      return count;
    }
    board[index] = 0;
  }
  return count;
}

export function generateSolved(): Board {
  const board: Board = Array(81).fill(0);
  solve(board, true, 1);
  return board;
}

export function countSolutions(board: Board, limit = 2) {
  return solve([...board], false, limit);
}

/** Remove números mantendo solução única, até atingir `holes` casas vazias (ou o máximo possível). */
export function makePuzzle(holes: number): { puzzle: Board; solution: Board } {
  const solution = generateSolved();
  const puzzle = [...solution];
  let removed = 0;
  for (const index of shuffled(Array.from({ length: 81 }, (_, i) => i))) {
    if (removed >= holes) break;
    const backup = puzzle[index];
    puzzle[index] = 0;
    if (countSolutions(puzzle) === 1) removed += 1;
    else puzzle[index] = backup;
  }
  return { puzzle, solution };
}

export function conflicts(board: Board) {
  const result = new Set<number>();
  board.forEach((value, index) => {
    if (value && PEERS[index].some((peer) => board[peer] === value)) result.add(index);
  });
  return result;
}

export function isSolved(board: Board) {
  return board.every((value) => value > 0) && conflicts(board).size === 0;
}
