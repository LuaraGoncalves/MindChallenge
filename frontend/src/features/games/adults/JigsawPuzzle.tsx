import { useState } from 'react';
import { motion } from 'motion/react';
import { Clock3, Eye, Hash, Move, Puzzle, Trophy } from 'lucide-react';
import { Announcement, GameSection, GameTable, Scoreboard, Select } from '../GameLayout';
import { formatTime, shuffle, tierCopy, tierFor, useGameClock, usePauseWhenHidden, plural } from '../gameUtils';
import type { GameProps } from '../GameLayout';
import { VictoryModal } from '../VictoryModal';
import { PUZZLE_SCENES as SCENES } from './puzzleScenes';


function shuffledOrder(size: number) {
  const solved = Array.from({ length: size * size }, (_, index) => index);
  let order = shuffle(solved);
  while (order.every((piece, index) => piece === index)) order = shuffle(solved);
  return order;
}

export default function JigsawPuzzle({ canAnimate, onClose }: GameProps) {
  const [size, setSize] = useState(3);
  const [sceneId, setSceneId] = useState(SCENES[0].id);
  const [order, setOrder] = useState(() => shuffledOrder(3));
  const [selected, setSelected] = useState<number>();
  const [moves, setMoves] = useState(0);
  const [showNumbers, setShowNumbers] = useState(false);
  const [preview, setPreview] = useState(false);
  const [paused, setPaused] = useState(false);
  const [started, setStarted] = useState(false);
  const [won, setWon] = useState(false);
  const [game, setGame] = useState(0);
  const [seconds, setSeconds] = useGameClock(started && !paused && !won);
  usePauseWhenHidden(() => { if (started && !won) setPaused(true); });

  const scene = SCENES.find((item) => item.id === sceneId) ?? SCENES[0];
  const correct = order.filter((piece, index) => piece === index).length;
  const pieces = size * size;
  const score = Math.max(100, pieces * 45 - Math.max(0, moves - pieces) * 8 - seconds);

  function restart(nextSize = size, nextScene = sceneId) {
    setSize(nextSize); setSceneId(nextScene); setOrder(shuffledOrder(nextSize)); setSelected(undefined); setMoves(0);
    setPaused(false); setStarted(false); setWon(false); setSeconds(0); setPreview(false); setGame((value) => value + 1);
  }

  function choose(slot: number) {
    if (won) return;
    setStarted(true);
    if (selected === undefined) { setSelected(slot); return; }
    if (selected === slot) { setSelected(undefined); return; }
    const next = [...order];
    [next[selected], next[slot]] = [next[slot], next[selected]];
    setOrder(next);
    setMoves(moves + 1);
    setSelected(undefined);
    if (next.every((piece, index) => piece === index)) setWon(true);
  }

  const tier = tierFor(pieces / Math.max(pieces, moves));

  return (
    <GameSection id="puzzle" title="Puzzle" icon={Puzzle} onClose={onClose}
      intro="Toque em duas peças para trocá-las de lugar até reconstruir a imagem."
      toolbar={<>
        <Select label="Imagem" value={sceneId} onChange={(value) => restart(size, value)} options={SCENES.map((item) => ({ value: item.id, label: item.name }))} />
        <Select label="Dificuldade" value={size} onChange={(value) => restart(value)}
          options={[{ value: 3, label: 'Fácil · 3×3' }, { value: 4, label: 'Médio · 4×4' }, { value: 5, label: 'Difícil · 5×5' }]} />
      </>}>
      <Scoreboard paused={paused} canPause={started && !won} onTogglePause={() => setPaused(!paused)} onRestart={() => restart()}
        items={[{ icon: Puzzle, value: `${correct}/${pieces}`, label: 'no lugar' }, { icon: Move, value: moves, label: 'trocas' },
          { icon: Clock3, value: formatTime(seconds) }]} />
      <Announcement>{paused ? 'Partida pausada.' : won ? 'Imagem reconstruída!' : selected !== undefined ? 'Agora escolha a peça para trocar.' : 'Escolha uma peça.'}</Announcement>
      <GameTable paused={paused} onResume={() => setPaused(false)} className="puzzle-table">
        <div className="puzzle-layout">
          <div className="puzzle-grid" style={{ gridTemplateColumns: `repeat(${size}, 1fr)` }} aria-label={`Peças do puzzle ${scene.name}`}>
            {order.map((piece, slot) => {
              const x = (piece % size) / (size - 1) * 100;
              const y = Math.floor(piece / size) / (size - 1) * 100;
              const inPlace = piece === slot;
              return <motion.button key={piece} layout={canAnimate} transition={{ duration: .22 }}
                className={`puzzle-piece ${slot === selected ? 'is-selected' : ''} ${inPlace && showNumbers ? 'is-placed' : ''}`}
                style={{ backgroundImage: `url("${scene.image}")`, backgroundSize: `${size * 100}%`, backgroundPosition: `${x}% ${y}%` }}
                aria-pressed={slot === selected}
                aria-label={`Posição ${slot + 1}: peça ${piece + 1}${inPlace ? ', no lugar certo' : ''}`}
                onClick={() => choose(slot)}>{showNumbers && <span>{piece + 1}</span>}</motion.button>;
            })}
          </div>
          {preview && <img className="puzzle-preview" src={scene.image} alt={`Imagem completa: ${scene.name}`} />}
        </div>
        <div className="game-secondary-actions">
          <button className="victory-account-choice light" aria-pressed={preview} onClick={() => setPreview(!preview)}><Eye size={16} />{preview ? 'Esconder modelo' : 'Ver modelo'}</button>
          <button className="victory-account-choice light" aria-pressed={showNumbers} onClick={() => setShowNumbers(!showNumbers)}><Hash size={16} />{showNumbers ? 'Esconder números' : 'Mostrar números'}</button>
        </div>
      </GameTable>
      {won && <VictoryModal key={game} gameSlug="puzzle" score={score} tier={tier} title={tierCopy[tier]} canAnimate={canAnimate} onReplay={() => restart()}
        message={`“${scene.name}” está inteira de novo! ${moves <= pieces ? 'Quase nenhuma troca desperdiçada.' : 'Tente com menos trocas na próxima.'}`}
        stats={[{ icon: Trophy, label: `${score} pontos` }, { icon: Move, label: plural(moves, 'troca', 'trocas') }, { icon: Clock3, label: formatTime(seconds) }]} />}
    </GameSection>
  );
}
