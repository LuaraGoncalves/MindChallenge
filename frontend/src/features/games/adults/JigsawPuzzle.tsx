import { useState } from 'react';
import { motion } from 'motion/react';
import { Clock3, Eye, Hash, Move, Puzzle, Trophy } from 'lucide-react';
import { Announcement, GameSection, GameTable, Scoreboard, Select } from '../GameLayout';
import { formatTime, shuffle, tierCopy, tierFor, useGameClock, usePauseWhenHidden, plural } from '../gameUtils';
import type { GameProps } from '../GameLayout';
import { VictoryModal } from '../VictoryModal';

const svg = (body: string) => `data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400">${body}</svg>`)}`;

const SCENES = [
  { id: 'harbor', name: 'Porto ao entardecer', image: svg(`
    <defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4b26b"/><stop offset=".6" stop-color="#e3765a"/><stop offset="1" stop-color="#8f3f4f"/></linearGradient>
    <linearGradient id="w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2f6d78"/><stop offset="1" stop-color="#173a46"/></linearGradient></defs>
    <rect width="400" height="260" fill="url(#s)"/><circle cx="290" cy="170" r="52" fill="#ffd98a"/>
    <path d="M0 220 L70 150 L120 190 L190 120 L260 200 L320 160 L400 210 V260 H0Z" fill="#6d3a46"/>
    <rect y="250" width="400" height="150" fill="url(#w)"/>
    <path d="M60 300 h120 l-20 30 h-80z" fill="#5a2f22"/><path d="M118 300 V200 L170 290 Z" fill="#f3dfba"/><path d="M114 300 V215 L75 290 Z" fill="#e8c890"/>
    <g stroke="#ffd98a" stroke-width="4" stroke-linecap="round" opacity=".7"><path d="M250 290 h70"/><path d="M265 315 h45"/><path d="M240 345 h90"/></g>
    <rect x="330" y="80" width="10" height="10" fill="#fff4d8"/><rect x="40" y="60" width="6" height="6" fill="#fff4d8"/>`) },
  { id: 'forest', name: 'Floresta encantada', image: svg(`
    <rect width="400" height="400" fill="#183c36"/><circle cx="80" cy="80" r="40" fill="#f3dfba"/><circle cx="96" cy="70" r="36" fill="#183c36"/>
    <g fill="#f4c951"><circle cx="200" cy="60" r="3"/><circle cx="320" cy="40" r="2"/><circle cx="260" cy="100" r="2.5"/><circle cx="360" cy="120" r="2"/></g>
    <path d="M0 300 Q100 230 200 290 T400 270 V400 H0Z" fill="#2c5a3f"/>
    <g fill="#24614a"><path d="M40 330 L90 140 L140 330Z"/><path d="M250 320 L310 110 L370 320Z"/></g>
    <g fill="#1d4d3b"><path d="M140 340 L200 170 L260 340Z"/></g>
    <rect x="195" y="330" width="12" height="40" fill="#5a3726"/><rect x="85" y="320" width="10" height="35" fill="#5a3726"/><rect x="305" y="315" width="10" height="40" fill="#5a3726"/>
    <path d="M0 360 Q200 330 400 370 V400 H0Z" fill="#5b8f4d"/>
    <g fill="#d9534a"><circle cx="150" cy="372" r="9"/><circle cx="330" cy="380" r="7"/></g><g fill="#fff3d4"><circle cx="147" cy="369" r="2"/><circle cx="153" cy="374" r="1.5"/><circle cx="328" cy="378" r="1.5"/></g>`) },
  { id: 'castle', name: 'Castelo na colina', image: svg(`
    <rect width="400" height="400" fill="#8ec5d6"/><g fill="#fff6e6"><ellipse cx="90" cy="80" rx="50" ry="18"/><ellipse cx="310" cy="60" rx="60" ry="20"/></g>
    <path d="M0 310 Q200 200 400 300 V400 H0Z" fill="#6aa457"/><path d="M0 350 Q200 290 400 360 V400 H0Z" fill="#4e8a44"/>
    <g fill="#c7a884"><rect x="130" y="150" width="140" height="120"/><rect x="115" y="110" width="40" height="160"/><rect x="245" y="110" width="40" height="160"/></g>
    <g fill="#a54137"><path d="M110 112 L135 60 L160 112Z"/><path d="M240 112 L265 60 L290 112Z"/></g>
    <path d="M180 270 V220 a20 20 0 0 1 40 0 V270Z" fill="#493226"/>
    <g fill="#493226"><rect x="128" y="140" width="14" height="20"/><rect x="258" y="140" width="14" height="20"/><rect x="160" y="180" width="14" height="18"/><rect x="226" y="180" width="14" height="18"/></g>
    <path d="M200 150 V110" stroke="#493226" stroke-width="3"/><path d="M200 110 l26 8 -26 8z" fill="#d3ab57"/>`) },
];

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
