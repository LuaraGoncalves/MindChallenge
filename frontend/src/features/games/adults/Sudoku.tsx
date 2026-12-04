import { useMemo, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { Brain, Clock3, Eraser, Grid3x3, Lightbulb, Target, Trophy } from 'lucide-react';
import { Announcement, GameSection, GameTable, Scoreboard, Select } from '../GameLayout';
import { formatTime, tierCopy, tierFor, useGameClock, usePauseWhenHidden, plural } from '../gameUtils';
import type { GameProps } from '../GameLayout';
import { VictoryModal } from '../VictoryModal';
import { conflicts, isSolved, makePuzzle } from './sudokuLogic';
import type { Board } from './sudokuLogic';

const LEVELS = {
  easy: { holes: 38, base: 800, label: 'Fácil · 38 casas vazias' },
  medium: { holes: 46, base: 1200, label: 'Médio · 46 casas vazias' },
  hard: { holes: 54, base: 1600, label: 'Difícil · 54 casas vazias' },
} as const;
type Level = keyof typeof LEVELS;

function create(level: Level) {
  const { puzzle, solution } = makePuzzle(LEVELS[level].holes);
  return { givens: puzzle, solution, board: [...puzzle] };
}

export default function Sudoku({ canAnimate, onClose }: GameProps) {
  const [level, setLevel] = useState<Level>('easy');
  const [state, setState] = useState(() => create('easy'));
  const [selected, setSelected] = useState<number>();
  const [errors, setErrors] = useState(0);
  const [hints, setHints] = useState(0);
  const [paused, setPaused] = useState(false);
  const [started, setStarted] = useState(false);
  const [won, setWon] = useState(false);
  const [game, setGame] = useState(0);
  const [seconds, setSeconds] = useGameClock(started && !paused && !won);
  usePauseWhenHidden(() => { if (started && !won) setPaused(true); });

  const { givens, solution, board } = state;
  const clashes = useMemo(() => conflicts(board), [board]);
  const filled = board.filter(Boolean).length;
  const score = Math.max(100, LEVELS[level].base - errors * 30 - hints * 60 - Math.floor(seconds / 2));
  const selectedValue = selected !== undefined ? board[selected] : 0;

  function restart(nextLevel: Level = level) {
    setLevel(nextLevel); setState(create(nextLevel)); setSelected(undefined); setErrors(0); setHints(0);
    setPaused(false); setStarted(false); setWon(false); setSeconds(0); setGame((value) => value + 1);
  }

  function write(value: number, index = selected) {
    if (index === undefined || givens[index] || won || paused) return;
    setStarted(true);
    const next: Board = [...board];
    next[index] = value;
    if (value && board[index] !== value && conflicts(next).has(index)) setErrors((count) => count + 1);
    setState({ ...state, board: next });
    if (isSolved(next)) setWon(true);
  }

  function hint() {
    const target = selected !== undefined && !givens[selected] && board[selected] !== solution[selected]
      ? selected : board.findIndex((value, index) => value !== solution[index]);
    if (target < 0) return;
    setHints((count) => count + 1);
    setSelected(target);
    write(solution[target], target);
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (selected === undefined) return;
    const move: Record<string, number> = { ArrowUp: -9, ArrowDown: 9, ArrowLeft: -1, ArrowRight: 1 };
    if (event.key in move) {
      event.preventDefault();
      const next = selected + move[event.key];
      if (next >= 0 && next < 81 && !(Math.abs(move[event.key]) === 1 && Math.floor(next / 9) !== Math.floor(selected / 9))) {
        setSelected(next);
        (event.currentTarget.children[next] as HTMLElement | undefined)?.focus();
      }
    } else if (/^[1-9]$/.test(event.key)) write(Number(event.key));
    else if (['Backspace', 'Delete', '0'].includes(event.key)) write(0);
  }

  const tier = tierFor(1 - (errors + hints * 2) / 20);
  const row = selected !== undefined ? Math.floor(selected / 9) : -1;
  const col = selected !== undefined ? selected % 9 : -1;
  const box = selected !== undefined ? Math.floor(row / 3) * 3 + Math.floor(col / 3) : -1;

  return (
    <GameSection id="sudoku" title="Sudoku" icon={Grid3x3} onClose={onClose}
      intro="Preencha cada linha, coluna e quadrado 3×3 com os números de 1 a 9, sem repetir."
      footer="Use o teclado: setas para andar, 1–9 para escrever, Backspace para apagar."
      toolbar={<Select label="Dificuldade" value={level} onChange={(value) => restart(value)}
        options={(Object.keys(LEVELS) as Level[]).map((key) => ({ value: key, label: LEVELS[key].label }))} />}>
      <Scoreboard paused={paused} canPause={started && !won} onTogglePause={() => setPaused(!paused)} onRestart={() => restart()}
        items={[{ icon: Brain, value: `${filled}/81`, label: 'casas' }, { icon: Target, value: errors, label: 'conflitos' },
          { icon: Clock3, value: formatTime(seconds) }]} />
      <Announcement>{paused ? 'Partida pausada.' : won ? 'Tabuleiro completo!' : clashes.size ? 'Há números repetidos marcados em vermelho.' : selected === undefined ? 'Escolha uma casa vazia para começar.' : 'Escolha um número.'}</Announcement>
      <GameTable paused={paused} onResume={() => setPaused(false)} className="sudoku-table">
        <div className="sudoku-grid" role="grid" aria-label="Tabuleiro de Sudoku" onKeyDown={onKeyDown}>
          {board.map((value, index) => {
            const r = Math.floor(index / 9);
            const c = index % 9;
            const b = Math.floor(r / 3) * 3 + Math.floor(c / 3);
            const classes = ['sudoku-cell',
              givens[index] ? 'is-given' : 'is-input',
              index === selected ? 'is-selected' : '',
              r === row || c === col || b === box ? 'is-related' : '',
              value && value === selectedValue ? 'is-same' : '',
              clashes.has(index) ? 'is-conflict' : '',
              c % 3 === 2 && c < 8 ? 'edge-right' : '', r % 3 === 2 && r < 8 ? 'edge-bottom' : ''].filter(Boolean).join(' ');
            return <button key={index} role="gridcell" className={classes} tabIndex={index === (selected ?? 0) ? 0 : -1}
              aria-label={`Linha ${r + 1}, coluna ${c + 1}: ${value || 'vazia'}${givens[index] ? ', fixa' : ''}${clashes.has(index) ? ', em conflito' : ''}`}
              aria-selected={index === selected} onClick={() => setSelected(index)}>{value || ''}</button>;
          })}
        </div>
        <div className="number-pad" aria-label="Números">
          {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((value) => {
            const used = board.filter((cell) => cell === value).length;
            return <button key={value} onClick={() => write(value)} disabled={used >= 9} aria-label={`Escrever ${value}`}>{value}</button>;
          })}
          <button onClick={() => write(0)} aria-label="Apagar casa" title="Apagar casa"><Eraser size={18} /></button>
          <button onClick={hint} aria-label="Pedir dica" title="Dica (custa pontos)"><Lightbulb size={18} /></button>
        </div>
      </GameTable>
      {won && <VictoryModal key={game} gameSlug="sudoku" score={score} tier={tier} title={tierCopy[tier]} canAnimate={canAnimate} onReplay={() => restart()}
        message={errors === 0 && hints === 0 ? 'Sem conflitos e sem dicas. Raciocínio impecável!' : 'Tabuleiro resolvido! Cada número no lugar certo.'}
        stats={[{ icon: Trophy, label: `${score} pontos` }, { icon: Target, label: plural(errors, 'conflito', 'conflitos') }, { icon: Lightbulb, label: plural(hints, 'dica', 'dicas') }, { icon: Clock3, label: formatTime(seconds) }]} />}
    </GameSection>
  );
}
