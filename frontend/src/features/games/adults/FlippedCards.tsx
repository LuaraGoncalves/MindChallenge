import { useEffect, useState } from 'react';
import { useMachine } from '@xstate/react';
import { motion } from 'motion/react';
import { Anchor, Bell, Bird, Brain, Bug, Cat, Check, Clock3, Compass, Crown, Eye, Feather, Fish, Flame, Flower2, Gem, Key, Layers, Leaf, Moon, Mountain, Rocket, Shell, Snowflake, Star, Sun, Trophy, Umbrella } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { memoryMachine } from '../../memory/memoryMachine';
import type { MemoryCard } from '../../memory/memoryMachine';
import { Announcement, GameSection, GameTable, Scoreboard, Select } from '../GameLayout';
import { formatTime, shuffle, tierCopy, tierFor, usePauseWhenHidden, plural } from '../gameUtils';
import type { GameProps } from '../GameLayout';
import { VictoryModal } from '../VictoryModal';

const SYMBOLS: { name: string; icon: LucideIcon; color: string }[] = [
  { name: 'âncora', icon: Anchor, color: '#2f6d8c' }, { name: 'sino', icon: Bell, color: '#b8862b' },
  { name: 'pássaro', icon: Bird, color: '#3b8f7a' }, { name: 'besouro', icon: Bug, color: '#6d8a2f' },
  { name: 'gato', icon: Cat, color: '#8c4f2f' }, { name: 'coroa', icon: Crown, color: '#c79a2c' },
  { name: 'pena', icon: Feather, color: '#6a5aa8' }, { name: 'peixe', icon: Fish, color: '#2f7fa8' },
  { name: 'chama', icon: Flame, color: '#d0602f' }, { name: 'flor', icon: Flower2, color: '#c24f7a' },
  { name: 'joia', icon: Gem, color: '#2f8ca0' }, { name: 'chave', icon: Key, color: '#9b7a2a' },
  { name: 'folha', icon: Leaf, color: '#3f8f4a' }, { name: 'lua', icon: Moon, color: '#4a5a9a' },
  { name: 'montanha', icon: Mountain, color: '#5f6f6a' }, { name: 'foguete', icon: Rocket, color: '#a54137' },
  { name: 'concha', icon: Shell, color: '#c27a5a' }, { name: 'floco de neve', icon: Snowflake, color: '#3a8fbf' },
  { name: 'estrela', icon: Star, color: '#d3a02c' }, { name: 'sol', icon: Sun, color: '#e08a1f' },
  { name: 'guarda-chuva', icon: Umbrella, color: '#7a4a9a' }, { name: 'bússola', icon: Compass, color: '#246d68' },
];

const LEVELS = {
  easy: { pairs: 8, preview: 5, columns: 4, label: 'Fácil · 8 pares, 5 s' },
  medium: { pairs: 10, preview: 4, columns: 5, label: 'Médio · 10 pares, 4 s' },
  hard: { pairs: 15, preview: 4, columns: 6, label: 'Difícil · 15 pares, 4 s' },
} as const;
type Level = keyof typeof LEVELS;

function makeDeck(pairs: number): MemoryCard[] {
  return shuffle(shuffle(SYMBOLS.map((symbol, id) => ({ ...symbol, id }))).slice(0, pairs)
    .flatMap((symbol) => [
      { key: `${symbol.id}-a`, character: { id: symbol.id, name: symbol.name, image: '' } },
      { key: `${symbol.id}-b`, character: { id: symbol.id, name: symbol.name, image: '' } },
    ]));
}

export default function FlippedCards({ canAnimate, onClose }: GameProps) {
  const [level, setLevel] = useState<Level>('easy');
  const config = LEVELS[level];
  const [initialDeck] = useState(() => makeDeck(LEVELS.easy.pairs));
  const [state, send] = useMachine(memoryMachine, { input: { cards: initialDeck } });
  const [previewLeft, setPreviewLeft] = useState<number>(LEVELS.easy.preview);
  const [game, setGame] = useState(0);
  const { cards, revealed, matched, attempts, seconds } = state.context;
  const paused = state.matches('paused');
  const playing = state.matches('playing');
  const won = state.matches('won');
  const previewing = previewLeft > 0;
  const locked = previewing || paused || won || state.matches({ playing: 'mismatch' });
  const score = Math.max(100, config.pairs * 120 - Math.max(0, attempts - config.pairs) * 30 - seconds * 2);
  usePauseWhenHidden(() => { if (!won && !previewing) send({ type: 'PAUSE' }); });

  useEffect(() => {
    if (!previewing || paused) return;
    const timer = window.setTimeout(() => setPreviewLeft((value) => value - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [previewing, previewLeft, paused]);

  useEffect(() => {
    if (!playing || !state.context.started) return;
    const timer = window.setInterval(() => send({ type: 'TICK' }), 1000);
    return () => window.clearInterval(timer);
  }, [playing, state.context.started, send]);

  function restart(nextLevel: Level = level) {
    setLevel(nextLevel);
    setPreviewLeft(LEVELS[nextLevel].preview);
    setGame((value) => value + 1);
    send({ type: 'RESTART', cards: makeDeck(LEVELS[nextLevel].pairs) });
  }

  const tier = tierFor(config.pairs / Math.max(config.pairs, attempts));

  return (
    <GameSection id="cartas-viradas" title="Cartas viradas" icon={Layers} onClose={onClose}
      intro="Todas as cartas aparecem por poucos segundos. Memorize as posições e depois encontre os pares."
      toolbar={<Select label="Dificuldade" value={level} onChange={(value) => restart(value)}
        options={(Object.keys(LEVELS) as Level[]).map((key) => ({ value: key, label: LEVELS[key].label }))} />}>
      <Scoreboard paused={paused} canPause={!won && !previewing} onTogglePause={() => send({ type: paused ? 'RESUME' : 'PAUSE' })} onRestart={() => restart()}
        items={[{ icon: Layers, value: `${matched.length / 2}/${config.pairs}`, label: 'pares' }, { icon: Brain, value: attempts, label: 'tentativas' },
          { icon: Clock3, value: formatTime(seconds) }]} />
      <Announcement>{previewing ? `Memorize! As cartas viram em ${previewLeft} s.` : won ? 'Todos os pares encontrados!' : paused ? 'Partida pausada.'
        : state.matches({ playing: 'mismatch' }) ? 'Não formam par. Lembre-se onde estavam!' : 'Encontre os pares.'}</Announcement>
      <GameTable paused={paused} onResume={() => send({ type: 'RESUME' })}>
        <div className="memory-grid flip-grid" style={{ gridTemplateColumns: `repeat(${config.columns}, minmax(0, 1fr))` }} aria-label="Cartas viradas">
          {cards.map((card, index) => {
            const symbol = SYMBOLS[Number(card.character.id)];
            const Icon = symbol.icon;
            const isMatched = matched.includes(card.key);
            const isFaceUp = previewing || isMatched || revealed.includes(card.key);
            return <button key={card.key} className={`memory-card flip-card ${isMatched ? 'is-matched' : ''}`}
              aria-label={`Carta ${index + 1}: ${isFaceUp ? symbol.name : 'virada para baixo'}${isMatched ? ', par encontrado' : ''}`}
              aria-pressed={isFaceUp} aria-disabled={locked || isFaceUp}
              onClick={() => { if (!locked) send({ type: 'FLIP', key: card.key }); }}>
              <motion.span className="memory-card-inner" initial={false}
                animate={{ rotateY: isFaceUp ? 180 : 0 }} transition={{ duration: canAnimate ? .32 : 0 }}>
                <span className="memory-card-back" aria-hidden="true"><span className="card-back-border"><Eye size={26} /></span></span>
                <span className="memory-card-front" aria-hidden="true" style={{ color: symbol.color }}>
                  <Icon className="flip-symbol" strokeWidth={1.8} />
                  {isMatched && <Check className="memory-match-check" size={16} />}
                </span>
              </motion.span>
            </button>;
          })}
        </div>
      </GameTable>
      {won && <VictoryModal key={game} gameSlug="flipped-cards" score={score} tier={tier} title={tierCopy[tier]} canAnimate={canAnimate} onReplay={() => restart()}
        message={attempts === config.pairs ? 'Memória fotográfica! Nenhuma tentativa desperdiçada.' : 'Todos os pares encontrados. Sua memória visual está em forma!'}
        stats={[{ icon: Trophy, label: `${score} pontos` }, { icon: Brain, label: plural(attempts, 'tentativa', 'tentativas') }, { icon: Clock3, label: formatTime(seconds) }]} />}
    </GameSection>
  );
}
