export type SequenceQuestion = { terms: number[]; answer: number; options: number[]; rule: string };
export type SequenceLevel = 'easy' | 'medium' | 'hard';

const rand = (min: number, max: number) => min + Math.floor(Math.random() * (max - min + 1));

type Pattern = (length: number) => { values: number[]; rule: string };

const arithmetic: Pattern = (length) => {
  const start = rand(1, 30);
  const step = rand(2, 12) * (Math.random() < 0.25 ? -1 : 1);
  const first = step < 0 ? start + Math.abs(step) * length : start;
  return { values: Array.from({ length }, (_, i) => first + step * i), rule: step > 0 ? `Soma ${step} a cada passo.` : `Subtrai ${-step} a cada passo.` };
};

const geometric: Pattern = (length) => {
  const ratio = rand(2, 3);
  const start = rand(1, ratio === 2 ? 6 : 3);
  return { values: Array.from({ length }, (_, i) => start * ratio ** i), rule: `Multiplica por ${ratio} a cada passo.` };
};

const squares: Pattern = (length) => {
  const offset = rand(1, 6);
  return { values: Array.from({ length }, (_, i) => (i + offset) ** 2), rule: `Quadrados perfeitos: ${offset}², ${offset + 1}², ${offset + 2}²…` };
};

const fibonacci: Pattern = (length) => {
  const values = [rand(1, 5), rand(2, 8)];
  while (values.length < length) values.push(values[values.length - 1] + values[values.length - 2]);
  return { values, rule: 'Cada número é a soma dos dois anteriores.' };
};

const alternating: Pattern = (length) => {
  const a = rand(4, 9);
  const b = rand(1, a - 1);
  const values = [rand(5, 20)];
  for (let i = 1; i < length; i += 1) values.push(values[i - 1] + (i % 2 ? a : -b));
  return { values, rule: `Alterna: soma ${a}, depois subtrai ${b}.` };
};

const growingStep: Pattern = (length) => {
  const start = rand(1, 15);
  const firstStep = rand(1, 4);
  const values = [start];
  for (let i = 0; i < length - 1; i += 1) values.push(values[i] + firstStep + i);
  return { values, rule: `A diferença cresce de 1 em 1: +${firstStep}, +${firstStep + 1}, +${firstStep + 2}…` };
};

const doublePlus: Pattern = (length) => {
  const add = Math.random() < 0.5 ? rand(1, 3) : -rand(1, 2);
  // Começa em 3 ou mais para a sequência sempre crescer, mesmo subtraindo.
  const values = [rand(3, 6)];
  for (let i = 1; i < length; i += 1) values.push(values[i - 1] * 2 + add);
  return { values, rule: `Dobra e ${add > 0 ? `soma ${add}` : `subtrai ${-add}`}.` };
};

const PATTERNS: Record<SequenceLevel, Pattern[]> = {
  easy: [arithmetic, arithmetic, geometric, squares],
  medium: [arithmetic, geometric, squares, fibonacci, alternating, growingStep],
  hard: [fibonacci, alternating, growingStep, doublePlus, squares, geometric],
};

export function makeQuestion(level: SequenceLevel): SequenceQuestion {
  const shown = level === 'hard' ? 4 : 5;
  const patterns = PATTERNS[level];
  const { values, rule } = patterns[rand(0, patterns.length - 1)](shown + 1);
  const answer = values[shown];
  const terms = values.slice(0, shown);
  const gap = Math.max(1, Math.abs(answer - terms[shown - 1]));
  const candidates = [answer + 1, answer - 1, answer + 2, answer - 2, answer + gap, answer - gap, terms[shown - 1] + gap * 2, answer * 2, answer + 10]
    .filter((value) => value !== answer && value >= 0);
  const distractors = [...new Set(candidates)].sort(() => Math.random() - 0.5).slice(0, 3);
  for (let extra = 3; distractors.length < 3; extra += 1) if (!distractors.includes(answer + extra)) distractors.push(answer + extra);
  const options = [...distractors, answer].sort(() => Math.random() - 0.5);
  return { terms, answer, options, rule };
}
