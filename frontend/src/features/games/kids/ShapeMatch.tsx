import { useState } from 'react';
import { motion } from 'motion/react';
import { Check, Clock3, Flag, Shapes, Target, Trophy } from 'lucide-react';
import { Announcement, GameSection, GameTable, Scoreboard, Select } from '../GameLayout';
import { formatTime, shuffle, tierCopy, tierFor, useGameClock, usePauseWhenHidden, plural } from '../gameUtils';
import type { GameProps } from '../GameLayout';
import { VictoryModal } from '../VictoryModal';
import { SHAPES } from './shapes';
import type { Shape } from './shapes';


const ROUNDS = 3;

function newRound(count: number) {
  const shapes = shuffle(SHAPES).slice(0, count);
  return { tray: shuffle(shapes), slots: shuffle(shapes) };
}

function ShapeIcon({ shape, silhouette = false }: { shape: Shape; silhouette?: boolean }) {
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true">
      <path d={shape.path} fill={silhouette ? '#173530' : shape.color}
        stroke={silhouette ? '#7fa595' : '#fff3d4'} strokeWidth={silhouette ? 3 : 4}
        strokeDasharray={silhouette ? '7 5' : undefined} strokeLinejoin="round" />
    </svg>
  );
}

export default function ShapeMatch({ canAnimate, onClose }: GameProps) {
  const [count, setCount] = useState(4);
  const [round, setRound] = useState(1);
  const [board, setBoard] = useState(() => newRound(4));
  const [placed, setPlaced] = useState<string[]>([]);
  const [selected, setSelected] = useState<string>();
  const [errors, setErrors] = useState(0);
  const [feedback, setFeedback] = useState('Escolha uma forma e depois toque no encaixe com o mesmo contorno.');
  const [wrongSlot, setWrongSlot] = useState<string>();
  const [paused, setPaused] = useState(false);
  const [started, setStarted] = useState(false);
  const [won, setWon] = useState(false);
  const [game, setGame] = useState(0);
  const [seconds, setSeconds] = useGameClock(started && !paused && !won);
  usePauseWhenHidden(() => { if (started && !won) setPaused(true); });

  const total = count * ROUNDS;
  const correct = (round - 1) * count + placed.length;
  const score = Math.max(50, total * 60 - errors * 20 - seconds * 2);

  function restart(nextCount = count) {
    setCount(nextCount); setRound(1); setBoard(newRound(nextCount)); setPlaced([]); setSelected(undefined);
    setErrors(0); setPaused(false); setStarted(false); setWon(false); setSeconds(0); setGame((value) => value + 1);
    setFeedback('Escolha uma forma e depois toque no encaixe com o mesmo contorno.');
  }

  function place(slotId: string, shapeId = selected) {
    if (!shapeId || placed.includes(slotId) || won) return;
    setStarted(true);
    if (shapeId !== slotId) {
      setErrors((value) => value + 1);
      setWrongSlot(slotId);
      window.setTimeout(() => setWrongSlot(undefined), 450);
      setFeedback('Esse encaixe tem outro contorno. Tente de novo!');
      return;
    }
    const next = [...placed, slotId];
    setPlaced(next);
    setSelected(undefined);
    const name = SHAPES.find((shape) => shape.id === slotId)?.name;
    if (next.length < count) { setFeedback(`Muito bem! O ${name} encaixou.`); return; }
    if (round === ROUNDS) { setWon(true); setFeedback('Todas as formas encaixadas!'); return; }
    setFeedback(`Rodada ${round} concluída! Novas formas chegando.`);
    window.setTimeout(() => { setRound(round + 1); setBoard(newRound(count)); setPlaced([]); }, 700);
  }

  const tier = tierFor(total / (total + errors));

  return (
    <GameSection id="encaixar-formas" title="Encaixar formas" icon={Shapes} onClose={onClose}
      intro="Arraste cada forma colorida até o contorno igual. Também dá para tocar na forma e depois no encaixe."
      toolbar={<Select label="Dificuldade" value={count} onChange={restart}
        options={[{ value: 4, label: 'Fácil · 4 formas' }, { value: 6, label: 'Médio · 6 formas' }, { value: 8, label: 'Difícil · 8 formas' }]} />}>
      <Scoreboard paused={paused} canPause={started && !won} onTogglePause={() => setPaused(!paused)} onRestart={() => restart()}
        items={[{ icon: Flag, value: `${round}/${ROUNDS}`, label: 'rodada' }, { icon: Target, value: `${correct}/${total}`, label: 'encaixes' },
          { icon: Clock3, value: formatTime(seconds) }]} />
      <Announcement>{paused ? 'Partida pausada.' : feedback}</Announcement>
      <GameTable paused={paused} onResume={() => setPaused(false)}>
        <div className="shape-board" aria-label="Encaixes">
          {board.slots.map((shape) => {
            const done = placed.includes(shape.id);
            return (
              <motion.button key={`${round}-${shape.id}`} className={`shape-slot ${done ? 'is-done' : ''}`}
                animate={wrongSlot === shape.id && canAnimate ? { x: [0, -8, 8, -5, 5, 0] } : { x: 0 }} transition={{ duration: .35 }}
                aria-label={done ? `Encaixe do ${shape.name}, preenchido` : `Encaixe com contorno de ${shape.name}`}
                aria-disabled={done}
                onClick={() => place(shape.id)}
                onDragOver={(event) => { if (!done) event.preventDefault(); }}
                onDrop={(event) => { event.preventDefault(); place(shape.id, event.dataTransfer.getData('text/plain')); }}>
                <ShapeIcon shape={shape} silhouette={!done} />
                {done && <Check className="memory-match-check" size={18} />}
              </motion.button>
            );
          })}
        </div>
        <div className="shape-tray" aria-label="Formas para encaixar">
          {board.tray.filter((shape) => !placed.includes(shape.id)).map((shape) => (
            <button key={`${round}-${shape.id}`} className="shape-piece" draggable
              aria-pressed={selected === shape.id} aria-label={`Forma: ${shape.name}`}
              onDragStart={(event) => { event.dataTransfer.setData('text/plain', shape.id); setSelected(shape.id); }}
              onClick={() => { setSelected(selected === shape.id ? undefined : shape.id); setStarted(true); }}>
              <ShapeIcon shape={shape} />
            </button>
          ))}
        </div>
      </GameTable>
      {won && <VictoryModal key={game} gameSlug="shape-match" score={score} tier={tier} title={tierCopy[tier]} canAnimate={canAnimate} onReplay={() => restart()}
        message={errors === 0 ? 'Nenhum encaixe errado! Seus olhos são de águia.' : 'Você encaixou todas as formas. Que tal tentar com mais formas?'}
        stats={[{ icon: Trophy, label: `${score} pontos` }, { icon: Target, label: plural(errors, 'erro', 'erros') }, { icon: Clock3, label: formatTime(seconds) }]} />}
    </GameSection>
  );
}
