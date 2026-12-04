import test from 'node:test';
import assert from 'node:assert/strict';
import { conflicts, countSolutions, generateSolved, isSolved, makePuzzle } from '../src/features/games/adults/sudokuLogic.ts';
import { makeQuestion } from '../src/features/games/adults/sequenceLogic.ts';

test('sudoku gerado está completo e válido', () => {
  const board = generateSolved();
  assert.equal(board.length, 81);
  assert.ok(isSolved(board));
});

test('puzzle de sudoku tem solução única e casas vazias pedidas', () => {
  const { puzzle, solution } = makePuzzle(46);
  assert.equal(puzzle.filter((value) => value === 0).length, 46);
  assert.equal(countSolutions(puzzle), 1);
  puzzle.forEach((value, index) => { if (value) assert.equal(value, solution[index]); });
});

test('sudoku aponta números repetidos', () => {
  const board = generateSolved();
  const broken = [...board];
  broken[1] = broken[0];
  assert.ok(conflicts(broken).has(0));
  assert.ok(conflicts(broken).has(1));
  assert.equal(isSolved(broken), false);
});

test('sequência lógica tem 4 alternativas únicas com a resposta certa', () => {
  for (const level of ['easy', 'medium', 'hard']) {
    for (let round = 0; round < 200; round += 1) {
      const question = makeQuestion(level);
      assert.equal(question.options.length, 4, `${level}: ${JSON.stringify(question)}`);
      assert.equal(new Set(question.options).size, 4);
      assert.ok(question.options.includes(question.answer));
      assert.equal(question.terms.length, level === 'hard' ? 4 : 5);
    }
  }
});
