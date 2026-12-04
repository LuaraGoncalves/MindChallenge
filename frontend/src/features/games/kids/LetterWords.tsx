import { useState } from 'react';
import { motion } from 'motion/react';
import { BookOpen, Clock3, Delete, Lightbulb, Target, Trophy } from 'lucide-react';
import { Announcement, GameSection, GameTable, Scoreboard, Select } from '../GameLayout';
import { formatTime, shuffle, tierCopy, tierFor, useGameClock, usePauseWhenHidden, plural } from '../gameUtils';
import type { GameProps } from '../GameLayout';
import { VictoryModal } from '../VictoryModal';

type Word = { word: string; emoji: string; hint: string };

const WORDS: Record<'easy' | 'medium' | 'hard', Word[]> = {
  easy: [
    { word: 'SOL', emoji: '☀️', hint: 'Brilha no céu durante o dia' },
    { word: 'LUA', emoji: '🌙', hint: 'Aparece no céu à noite' },
    { word: 'UVA', emoji: '🍇', hint: 'Fruta pequena que vem em cacho' },
    { word: 'MAR', emoji: '🌊', hint: 'Tem ondas e água salgada' },
    { word: 'PÃO', emoji: '🍞', hint: 'Comemos no café da manhã' },
    { word: 'RUA', emoji: '🛣️', hint: 'Onde passam os carros' },
    { word: 'OVO', emoji: '🥚', hint: 'A galinha bota' },
    { word: 'CÉU', emoji: '☁️', hint: 'Lá em cima, onde ficam as nuvens' },
  ],
  medium: [
    { word: 'GATO', emoji: '🐱', hint: 'Faz miau' },
    { word: 'BOLA', emoji: '⚽', hint: 'Rola no campo de futebol' },
    { word: 'CASA', emoji: '🏠', hint: 'Onde a gente mora' },
    { word: 'PATO', emoji: '🦆', hint: 'Faz quá-quá' },
    { word: 'FLOR', emoji: '🌸', hint: 'Nasce no jardim e é perfumada' },
    { word: 'BOLO', emoji: '🎂', hint: 'Tem no aniversário' },
    { word: 'SAPO', emoji: '🐸', hint: 'Pula e mora perto da lagoa' },
    { word: 'LEÃO', emoji: '🦁', hint: 'O rei da selva' },
  ],
  hard: [
    { word: 'PEIXE', emoji: '🐟', hint: 'Nada no rio e no mar' },
    { word: 'TREM', emoji: '🚂', hint: 'Anda nos trilhos' },
    { word: 'LIVRO', emoji: '📖', hint: 'Tem páginas e histórias' },
    { word: 'CHUVA', emoji: '🌧️', hint: 'Água que cai das nuvens' },
    { word: 'BANANA', emoji: '🍌', hint: 'Fruta amarela e comprida' },
    { word: 'ESTRELA', emoji: '⭐', hint: 'Pisca no céu à noite' },
    { word: 'CAVALO', emoji: '🐴', hint: 'Animal que galopa' },
    { word: 'FOGUETE', emoji: '🚀', hint: 'Voa até o espaço' },
  ],
};
type Level = keyof typeof WORDS;
const ROUND_SIZE = 6;

type Tile = { id: number; letter: string };

function scramble(word: string): Tile[] {
  const tiles = [...word].map((letter, id) => ({ id, letter }));
  let mixed = shuffle(tiles);
  for (let attempt = 0; attempt < 5 && mixed.map((tile) => tile.letter).join('') === word; attempt += 1) mixed = shuffle(tiles);
  return mixed;
}

function newGame(level: Level) {
  return shuffle(WORDS[level]).slice(0, ROUND_SIZE);
}

export default function LetterWords({ canAnimate, onClose }: GameProps) {
  const [level, setLevel] = useState<Level>('medium');
  const [words, setWords] = useState(() => newGame('medium'));
  const [index, setIndex] = useState(0);
  const [tiles, setTiles] = useState(() => scramble(words[0].word));
  const [answer, setAnswer] = useState<Tile[]>([]);
  const [errors, setErrors] = useState(0);
  const [hints, setHints] = useState(0);
  const [showHint, setShowHint] = useState(false);
  const [message, setMessage] = useState('Toque nas letras na ordem certa para formar a palavra.');
  const [shake, setShake] = useState(0);
  const [paused, setPaused] = useState(false);
  const [started, setStarted] = useState(false);
  const [won, setWon] = useState(false);
  const [game, setGame] = useState(0);
  const [seconds, setSeconds] = useGameClock(started && !paused && !won);
  usePauseWhenHidden(() => { if (started && !won) setPaused(true); });

  const current = words[index];
  const score = Math.max(50, ROUND_SIZE * 120 - errors * 15 - hints * 30 - seconds);

  function restart(nextLevel: Level = level) {
    const next = newGame(nextLevel);
    setLevel(nextLevel); setWords(next); setIndex(0); setTiles(scramble(next[0].word)); setAnswer([]);
    setErrors(0); setHints(0); setShowHint(false); setPaused(false); setStarted(false); setWon(false);
    setSeconds(0); setGame((value) => value + 1); setMessage('Toque nas letras na ordem certa para formar a palavra.');
  }

  function pick(tile: Tile) {
    if (won || answer.some((item) => item.id === tile.id)) return;
    setStarted(true);
    const expected = current.word[answer.length];
    if (tile.letter !== expected) {
      setErrors((value) => value + 1);
      setShake((value) => value + 1);
      setMessage(`Quase! A letra ${answer.length + 1} não é “${tile.letter}”.`);
      return;
    }
    const next = [...answer, tile];
    setAnswer(next);
    if (next.length < current.word.length) { setMessage('Isso! Continue.'); return; }
    if (index + 1 === words.length) { setWon(true); setMessage(`Você formou ${current.word}! Todas as palavras completas.`); return; }
    setMessage(`Você formou ${current.word}! Próxima palavra…`);
    window.setTimeout(() => {
      setIndex(index + 1); setTiles(scramble(words[index + 1].word)); setAnswer([]); setShowHint(false);
    }, 900);
  }

  function undo() {
    setAnswer(answer.slice(0, -1));
  }

  function hint() {
    if (showHint) return;
    setShowHint(true);
    setHints((value) => value + 1);
    setStarted(true);
  }

  const tier = tierFor(ROUND_SIZE / (ROUND_SIZE + errors / 2 + hints));

  return (
    <GameSection id="letras-palavras" title="Letras e palavras" icon={BookOpen} onClose={onClose}
      intro="Olhe o desenho e monte a palavra com as letras embaralhadas."
      toolbar={<Select label="Dificuldade" value={level} onChange={(value) => restart(value)}
        options={[{ value: 'easy', label: 'Fácil · 3 letras' }, { value: 'medium', label: 'Médio · 4 letras' }, { value: 'hard', label: 'Difícil · 4 a 7 letras' }]} />}>
      <Scoreboard paused={paused} canPause={started && !won} onTogglePause={() => setPaused(!paused)} onRestart={() => restart()}
        items={[{ icon: BookOpen, value: `${index + (won ? 1 : 0)}/${words.length}`, label: 'palavras' },
          { icon: Target, value: errors, label: 'erros' }, { icon: Clock3, value: formatTime(seconds) }]} />
      <Announcement>{paused ? 'Partida pausada.' : message}</Announcement>
      <GameTable paused={paused} onResume={() => setPaused(false)}>
        <div className="word-card">
          <span className="word-emoji" role="img" aria-label={`Desenho: ${showHint ? current.hint : 'adivinhe a palavra'}`}>{current.emoji}</span>
          <p className="word-hint">{showHint ? current.hint : `${current.word.length} letras`}</p>
          <motion.div key={shake} className="word-slots" aria-label="Palavra montada"
            animate={shake && canAnimate ? { x: [0, -7, 7, -4, 4, 0] } : undefined} transition={{ duration: .35 }}>
            {[...current.word].map((_, position) => (
              <span key={position} className={`word-slot ${answer[position] ? 'is-filled' : ''}`}>{answer[position]?.letter ?? ''}</span>
            ))}
          </motion.div>
        </div>
        <div className="letter-tiles" aria-label="Letras disponíveis">
          {tiles.map((tile) => {
            const used = answer.some((item) => item.id === tile.id);
            return <button key={`${index}-${tile.id}`} className="letter-tile" disabled={used} aria-label={`Letra ${tile.letter}`}
              onClick={() => pick(tile)}>{tile.letter}</button>;
          })}
        </div>
        <div className="game-secondary-actions">
          <button className="victory-account-choice light" onClick={undo} disabled={!answer.length || answer.length === current.word.length}><Delete size={16} />Apagar letra</button>
          <button className="victory-account-choice light" onClick={hint} disabled={showHint}><Lightbulb size={16} />Dica</button>
        </div>
      </GameTable>
      {won && <VictoryModal key={game} gameSlug="letters" score={score} tier={tier} title={tierCopy[tier]} canAnimate={canAnimate} onReplay={() => restart()}
        message={errors === 0 ? 'Todas as palavras sem nenhum erro. Leitura de campeão!' : 'Você montou todas as palavras. Cada partida deixa a leitura mais rápida!'}
        stats={[{ icon: Trophy, label: `${score} pontos` }, { icon: Target, label: plural(errors, 'erro', 'erros') }, { icon: Lightbulb, label: plural(hints, 'dica', 'dicas') }, { icon: Clock3, label: formatTime(seconds) }]} />}
    </GameSection>
  );
}
