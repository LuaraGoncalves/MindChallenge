import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { Flag, Heart, Palette, Play, Trophy, Volume2, VolumeX } from 'lucide-react';
import { Announcement, GameSection, GameTable, Scoreboard, Select } from '../GameLayout';
import { randomInt, tierCopy, tierFor, usePauseWhenHidden, plural } from '../gameUtils';
import type { GameProps } from '../GameLayout';
import { VictoryModal } from '../VictoryModal';

const PADS = [
  { name: 'vermelho', color: '#d9534a', light: '#ff9d8c', tone: 262 },
  { name: 'azul', color: '#3c7fc0', light: '#9cd0ff', tone: 330 },
  { name: 'amarelo', color: '#d9a62e', light: '#ffe68a', tone: 392 },
  { name: 'verde', color: '#3f9a6c', light: '#9ff0bf', tone: 523 },
  { name: 'roxo', color: '#8256b8', light: '#d2b3ff', tone: 587 },
  { name: 'laranja', color: '#e07a2e', light: '#ffc48f', tone: 659 },
];

const LEVELS = {
  easy: { pads: 4, goal: 6, speed: 750, label: 'Fácil · 4 cores' },
  medium: { pads: 4, goal: 9, speed: 560, label: 'Médio · 4 cores' },
  hard: { pads: 6, goal: 12, speed: 430, label: 'Difícil · 6 cores' },
} as const;
type Level = keyof typeof LEVELS;
type Phase = 'idle' | 'showing' | 'input' | 'over';
const LIVES = 3;

let audioContext: AudioContext | undefined;
function beep(frequency: number, duration: number) {
  try {
    audioContext ??= new AudioContext();
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    oscillator.frequency.value = frequency;
    oscillator.type = 'triangle';
    gain.gain.setValueAtTime(0.08, audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + duration / 1000);
    oscillator.connect(gain).connect(audioContext.destination);
    oscillator.start();
    oscillator.stop(audioContext.currentTime + duration / 1000);
  } catch { /* Sem áudio disponível: o jogo continua apenas visual. */ }
}

export default function ColorSequence({ canAnimate, onClose }: GameProps) {
  const [level, setLevel] = useState<Level>('easy');
  const config = LEVELS[level];
  const [sequence, setSequence] = useState<number[]>([]);
  const [step, setStep] = useState(0);
  const [phase, setPhase] = useState<Phase>('idle');
  const [lit, setLit] = useState<number>();
  const [lives, setLives] = useState(LIVES);
  const [mistakes, setMistakes] = useState(0);
  const [completed, setCompleted] = useState(0);
  const [paused, setPaused] = useState(false);
  const [sound, setSound] = useState(true);
  const [message, setMessage] = useState('Aperte “Começar” e observe a ordem das cores.');
  const [game, setGame] = useState(0);
  const timers = useRef<number[]>([]);

  useEffect(() => () => timers.current.forEach(window.clearTimeout), []);

  function later(callback: () => void, delay: number) {
    timers.current.push(window.setTimeout(callback, delay));
  }
  function clearTimers() {
    timers.current.forEach(window.clearTimeout);
    timers.current = [];
  }

  function flash(pad: number, duration: number) {
    setLit(pad);
    if (sound) beep(PADS[pad].tone, duration);
    later(() => setLit(undefined), duration);
  }

  function show(items: number[]) {
    clearTimers();
    setPhase('showing');
    setStep(0);
    setMessage('Observe com atenção…');
    items.forEach((pad, index) => later(() => flash(pad, config.speed * 0.7), 600 + index * config.speed));
    later(() => { setPhase('input'); setMessage('Sua vez! Repita a sequência.'); }, 600 + items.length * config.speed);
  }

  function start() {
    const first = [randomInt(0, config.pads - 1)];
    setSequence(first); setLives(LIVES); setMistakes(0); setCompleted(0); setPaused(false);
    show(first);
  }

  function restart(nextLevel: Level = level) {
    clearTimers();
    setLevel(nextLevel); setSequence([]); setStep(0); setPhase('idle'); setLit(undefined); setLives(LIVES);
    setMistakes(0); setCompleted(0); setPaused(false); setGame((value) => value + 1);
    setMessage('Aperte “Começar” e observe a ordem das cores.');
  }

  function pause() {
    clearTimers();
    setLit(undefined);
    setPaused(true);
  }

  usePauseWhenHidden(() => { if (phase === 'showing' || phase === 'input') pause(); });

  function resume() {
    setPaused(false);
    show(sequence);
  }

  function press(pad: number) {
    if (phase !== 'input' || paused) return;
    flash(pad, 220);
    if (pad !== sequence[step]) {
      const remaining = lives - 1;
      setLives(remaining);
      setMistakes((value) => value + 1);
      if (remaining === 0) { setPhase('over'); setMessage('Acabaram as tentativas.'); return; }
      setPhase('showing');
      setMessage(`Ops! Era o ${PADS[sequence[step]].name}. Veja de novo.`);
      later(() => show(sequence), 900);
      return;
    }
    if (step + 1 < sequence.length) { setStep(step + 1); return; }
    const done = sequence.length;
    setCompleted(done);
    if (done >= config.goal) { setPhase('over'); setMessage('Sequência completa!'); return; }
    const next = [...sequence, randomInt(0, config.pads - 1)];
    setSequence(next);
    setPhase('showing');
    setMessage(`Isso! Agora com ${next.length} cores.`);
    later(() => show(next), 700);
  }

  const won = completed >= config.goal;
  const score = Math.max(0, completed * 100 + (won ? lives * 50 : 0) - mistakes * 20);
  const tier = won ? tierFor(lives / LIVES) : 'phew';

  return (
    <GameSection id="sequencia-cores" title="Sequência de cores" icon={Palette} onClose={onClose}
      intro="As cores acendem em uma ordem. Repita igualzinho — a cada acerto a sequência cresce."
      toolbar={<>
        <Select label="Dificuldade" value={level} onChange={(value) => restart(value)}
          options={(Object.keys(LEVELS) as Level[]).map((key) => ({ value: key, label: LEVELS[key].label }))} />
        <button className="icon-button sound-toggle" aria-pressed={sound} title={sound ? 'Desligar som' : 'Ligar som'}
          aria-label={sound ? 'Desligar som' : 'Ligar som'} onClick={() => setSound(!sound)}>{sound ? <Volume2 size={18} /> : <VolumeX size={18} />}</button>
      </>}>
      <Scoreboard paused={paused} canPause={phase === 'showing' || phase === 'input'} onTogglePause={() => paused ? resume() : pause()} onRestart={() => restart()}
        items={[{ icon: Flag, value: `${completed}/${config.goal}`, label: 'rodadas' },
          { icon: Heart, value: '♥'.repeat(lives) + '♡'.repeat(LIVES - lives), label: 'vidas' }]} />
      <Announcement>{paused ? 'Partida pausada.' : message}</Announcement>
      <GameTable paused={paused} onResume={resume}>
        <div className={`color-pads color-pads-${config.pads}`} aria-label="Botões coloridos">
          {PADS.slice(0, config.pads).map((pad, index) => (
            <motion.button key={pad.name} className="color-pad" aria-label={pad.name}
              aria-disabled={phase !== 'input'} data-lit={lit === index}
              style={{ background: lit === index ? pad.light : pad.color, boxShadow: lit === index ? `0 0 34px ${pad.light}` : undefined }}
              animate={{ scale: lit === index && canAnimate ? 1.06 : 1 }} transition={{ duration: .12 }}
              onClick={() => press(index)} />
          ))}
        </div>
        {phase === 'idle' && <div className="game-center-action"><button className="ribbon-button" onClick={start}><Play size={17} />Começar</button></div>}
      </GameTable>
      {phase === 'over' && <VictoryModal key={game} gameSlug="color-sequence" score={score} tier={tier} canAnimate={canAnimate} onReplay={() => restart()}
        kicker={won ? 'AVENTURA CONCLUÍDA' : 'FIM DA AVENTURA'}
        title={won ? tierCopy[tier] : 'BOA TENTATIVA!'}
        message={won ? `Você memorizou uma sequência de ${completed} cores!` : `Você completou ${completed} ${completed === 1 ? 'rodada' : 'rodadas'}. Treine mais um pouco e tente de novo!`}
        stats={[{ icon: Trophy, label: `${score} pontos` }, { icon: Flag, label: plural(completed, 'rodada', 'rodadas') }, { icon: Heart, label: plural(mistakes, 'erro', 'erros') }]} />}
    </GameSection>
  );
}
