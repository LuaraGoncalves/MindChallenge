import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { motion } from 'motion/react';
import { Check, Flame, Play, Target, Timer, Trophy, X, Zap } from 'lucide-react';
import { Announcement, GameSection, GameTable, Scoreboard, Select } from '../GameLayout';
import { randomInt, tierCopy, tierFor, usePauseWhenHidden } from '../gameUtils';
import type { GameProps } from '../GameLayout';
import { VictoryModal } from '../VictoryModal';

type Level = 'easy' | 'medium' | 'hard';
type Question = { text: string; answer: number };
const DURATION = 60;

function makeQuestion(level: Level): Question {
  const ops = level === 'easy' ? ['+', '−'] : level === 'medium' ? ['+', '−', '×'] : ['+', '−', '×', '÷'];
  const op = ops[randomInt(0, ops.length - 1)];
  const max = level === 'easy' ? 20 : level === 'medium' ? 50 : 99;
  if (op === '+') { const a = randomInt(2, max); const b = randomInt(2, max); return { text: `${a} + ${b}`, answer: a + b }; }
  if (op === '−') { const a = randomInt(5, max); const b = randomInt(1, a); return { text: `${a} − ${b}`, answer: a - b }; }
  const tableMax = level === 'hard' ? 15 : 10;
  const a = randomInt(2, tableMax);
  const b = randomInt(2, tableMax);
  if (op === '×') return { text: `${a} × ${b}`, answer: a * b };
  return { text: `${a * b} ÷ ${a}`, answer: b };
}

const POINTS: Record<Level, number> = { easy: 10, medium: 15, hard: 20 };

export default function MathRush({ canAnimate, onClose }: GameProps) {
  const [level, setLevel] = useState<Level>('medium');
  const [question, setQuestion] = useState(() => makeQuestion('medium'));
  const [input, setInput] = useState('');
  const [timeLeft, setTimeLeft] = useState(DURATION);
  const [phase, setPhase] = useState<'idle' | 'playing' | 'over'>('idle');
  const [paused, setPaused] = useState(false);
  const [score, setScore] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [wrong, setWrong] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string; id: number }>();
  const [game, setGame] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  usePauseWhenHidden(() => { if (phase === 'playing') setPaused(true); });

  useEffect(() => {
    if (phase !== 'playing' || paused) return;
    const timer = window.setInterval(() => setTimeLeft((value) => {
      if (value <= 1) { setPhase('over'); return 0; }
      return value - 1;
    }), 1000);
    return () => window.clearInterval(timer);
  }, [phase, paused]);

  useEffect(() => { if (phase === 'playing' && !paused) inputRef.current?.focus(); }, [phase, paused, question]);

  function start() {
    setPhase('playing'); setPaused(false); setTimeLeft(DURATION); setScore(0); setCorrect(0); setWrong(0);
    setStreak(0); setBestStreak(0); setInput(''); setFeedback(undefined); setQuestion(makeQuestion(level));
  }

  function restart(nextLevel: Level = level) {
    setLevel(nextLevel); setPhase('idle'); setPaused(false); setTimeLeft(DURATION); setScore(0); setCorrect(0); setWrong(0);
    setStreak(0); setBestStreak(0); setInput(''); setFeedback(undefined); setQuestion(makeQuestion(nextLevel)); setGame((value) => value + 1);
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (phase !== 'playing' || paused || input.trim() === '') return;
    const value = Number(input.replace(',', '.'));
    if (value === question.answer) {
      const nextStreak = streak + 1;
      const multiplier = Math.min(3, 1 + Math.floor(nextStreak / 5) * 0.5);
      setScore(score + Math.round(POINTS[level] * multiplier));
      setCorrect(correct + 1);
      setStreak(nextStreak);
      setBestStreak(Math.max(bestStreak, nextStreak));
      setFeedback({ ok: true, text: nextStreak >= 5 ? `Sequência de ${nextStreak}! Pontos ×${String(multiplier).replace('.', ',')}` : 'Certo!', id: Date.now() });
    } else {
      setWrong(wrong + 1);
      setStreak(0);
      setFeedback({ ok: false, text: `${question.text} = ${question.answer}`, id: Date.now() });
    }
    setInput('');
    let next = makeQuestion(level);
    while (next.text === question.text) next = makeQuestion(level);
    setQuestion(next);
  }

  const total = correct + wrong;
  const tier = tierFor(total ? correct / total : 0);
  const multiplier = Math.min(3, 1 + Math.floor(streak / 5) * 0.5);

  return (
    <GameSection id="desafio-matematico" title="Desafio matemático" icon={Zap} onClose={onClose}
      intro={`Resolva o máximo de contas em ${DURATION} segundos. Acertos seguidos multiplicam os pontos.`}
      toolbar={<Select label="Dificuldade" value={level} onChange={(value) => restart(value)}
        options={[{ value: 'easy', label: 'Fácil · + e −' }, { value: 'medium', label: 'Médio · + − ×' }, { value: 'hard', label: 'Difícil · + − × ÷' }]} />}>
      <Scoreboard paused={paused} canPause={phase === 'playing'} onTogglePause={() => setPaused(!paused)} onRestart={() => restart()}
        items={[{ icon: Timer, value: `${timeLeft} s` }, { icon: Trophy, value: score, label: 'pontos' },
          { icon: Flame, value: `${streak}`, label: multiplier > 1 ? `seguidos · ×${String(multiplier).replace('.', ',')}` : 'seguidos' }]} />
      <Announcement>{paused ? 'Partida pausada.' : phase === 'idle' ? 'Aperte “Começar” quando estiver pronto.' : feedback?.text ?? 'Digite a resposta e aperte Enter.'}</Announcement>
      <GameTable paused={paused} onResume={() => setPaused(false)}>
        {phase === 'idle' ? <div className="game-center-action"><button className="ribbon-button" onClick={start}><Play size={17} />Começar</button></div> : <>
          <div className="math-timer" aria-hidden="true"><span style={{ width: `${(timeLeft / DURATION) * 100}%` }} data-low={timeLeft <= 10} /></div>
          <motion.p key={question.text + correct + wrong} className="math-question" initial={{ opacity: 0, y: canAnimate ? -12 : 0 }} animate={{ opacity: 1, y: 0 }}>
            {question.text} = ?
          </motion.p>
          <form className="math-form" onSubmit={submit}>
            <label className="sr-only" htmlFor="math-answer">Resposta para {question.text}</label>
            <input id="math-answer" ref={inputRef} inputMode="numeric" autoComplete="off" value={input} disabled={phase !== 'playing'}
              onChange={(event) => setInput(event.target.value.replace(/[^0-9-]/g, '').slice(0, 5))} placeholder="?" />
            <button className="ribbon-button" type="submit" disabled={phase !== 'playing'}>Responder</button>
          </form>
          {feedback && <motion.p key={feedback.id} className={`math-feedback ${feedback.ok ? 'is-right' : 'is-wrong'}`}
            initial={{ opacity: 0, scale: canAnimate ? .8 : 1 }} animate={{ opacity: 1, scale: 1 }} aria-hidden="true">
            {feedback.ok ? <Check size={18} /> : <X size={18} />}{feedback.text}</motion.p>}
        </>}
      </GameTable>
      {phase === 'over' && <VictoryModal key={game} gameSlug="math-rush" score={score} tier={tier} canAnimate={canAnimate} onReplay={() => restart()}
        kicker="TEMPO ESGOTADO" title={total === 0 || correct / total < 0.5 ? 'BOA TENTATIVA!' : tierCopy[tier]}
        message={`Você resolveu ${correct} ${correct === 1 ? 'conta' : 'contas'} em ${DURATION} segundos${bestStreak >= 5 ? `, com ${bestStreak} acertos seguidos` : ''}.`}
        stats={[{ icon: Trophy, label: `${score} pontos` }, { icon: Target, label: `${correct}/${total} acertos` }, { icon: Flame, label: `${bestStreak} seguidos` }]} />}
    </GameSection>
  );
}
