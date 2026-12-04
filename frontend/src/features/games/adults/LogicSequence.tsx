import { useState } from 'react';
import { motion } from 'motion/react';
import { ArrowRight, Check, Clock3, Sparkles, Target, Trophy, X } from 'lucide-react';
import { Announcement, GameSection, GameTable, Scoreboard, Select } from '../GameLayout';
import { formatTime, tierCopy, tierFor, useGameClock, usePauseWhenHidden } from '../gameUtils';
import type { GameProps } from '../GameLayout';
import { VictoryModal } from '../VictoryModal';
import { makeQuestion } from './sequenceLogic';
import type { SequenceLevel, SequenceQuestion } from './sequenceLogic';

const TOTAL = 10;
const LEVEL_POINTS: Record<SequenceLevel, number> = { easy: 80, medium: 110, hard: 150 };

function makeQuestions(level: SequenceLevel) {
  const questions: SequenceQuestion[] = [];
  const seen = new Set<string>();
  for (let attempt = 0; questions.length < TOTAL && attempt < 200; attempt += 1) {
    const question = makeQuestion(level);
    const key = question.terms.join(',');
    if (seen.has(key)) continue;
    seen.add(key);
    questions.push(question);
  }
  while (questions.length < TOTAL) questions.push(makeQuestion(level));
  return questions;
}

export default function LogicSequence({ canAnimate, onClose }: GameProps) {
  const [level, setLevel] = useState<SequenceLevel>('medium');
  const [questions, setQuestions] = useState<SequenceQuestion[]>(() => makeQuestions('medium'));
  const [index, setIndex] = useState(0);
  const [chosen, setChosen] = useState<number>();
  const [correct, setCorrect] = useState(0);
  const [questionStart, setQuestionStart] = useState(0);
  const [bonus, setBonus] = useState(0);
  const [paused, setPaused] = useState(false);
  const [started, setStarted] = useState(false);
  const [finished, setFinished] = useState(false);
  const [game, setGame] = useState(0);
  const [seconds, setSeconds] = useGameClock(started && !paused && !finished);
  usePauseWhenHidden(() => { if (started && !finished) setPaused(true); });

  const question = questions[index];
  const answered = chosen !== undefined;
  const score = correct * LEVEL_POINTS[level] + bonus;

  function restart(nextLevel: SequenceLevel = level) {
    setLevel(nextLevel); setQuestions(makeQuestions(nextLevel)); setIndex(0); setChosen(undefined); setCorrect(0);
    setBonus(0); setQuestionStart(0); setPaused(false); setStarted(false); setFinished(false); setSeconds(0); setGame((value) => value + 1);
  }

  function answer(option: number) {
    if (answered || paused) return;
    setStarted(true);
    setChosen(option);
    if (option === question.answer) {
      setCorrect(correct + 1);
      // Bônus por responder rápido: até 50 pontos nos primeiros 5 segundos da pergunta.
      setBonus(bonus + Math.max(0, 50 - Math.max(0, seconds - questionStart - 5) * 5));
    }
  }

  function next() {
    if (index + 1 === TOTAL) { setFinished(true); return; }
    setIndex(index + 1);
    setChosen(undefined);
    setQuestionStart(seconds);
  }

  const tier = tierFor(correct / TOTAL);

  return (
    <GameSection id="sequencia-logica" title="Sequência lógica" icon={Sparkles} onClose={onClose}
      intro="Descubra a regra escondida e escolha o próximo número. Respostas rápidas valem bônus."
      toolbar={<Select label="Dificuldade" value={level} onChange={(value) => restart(value)}
        options={[{ value: 'easy', label: 'Fácil' }, { value: 'medium', label: 'Médio' }, { value: 'hard', label: 'Difícil · 4 pistas' }]} />}>
      <Scoreboard paused={paused} canPause={started && !finished} onTogglePause={() => setPaused(!paused)} onRestart={() => restart()}
        items={[{ icon: Sparkles, value: `${index + 1}/${TOTAL}`, label: 'pergunta' }, { icon: Target, value: correct, label: 'acertos' },
          { icon: Clock3, value: formatTime(seconds) }]} />
      <Announcement>{paused ? 'Partida pausada.' : !answered ? 'Qual número vem depois?' : chosen === question.answer ? `Correto! ${question.rule}` : `A resposta era ${question.answer}. ${question.rule}`}</Announcement>
      <GameTable paused={paused} onResume={() => setPaused(false)}>
        <motion.div key={`${game}-${index}`} className="sequence-terms" aria-label="Sequência"
          initial={{ opacity: 0, x: canAnimate ? 30 : 0 }} animate={{ opacity: 1, x: 0 }}>
          {question.terms.map((term, position) => <span key={position} className="sequence-term">{term}</span>)}
          <span className={`sequence-term is-missing ${answered ? (chosen === question.answer ? 'is-right' : 'is-wrong') : ''}`}>{answered ? question.answer : '?'}</span>
        </motion.div>
        <div className="answer-options" aria-label="Alternativas">
          {question.options.map((option) => {
            const state = !answered ? '' : option === question.answer ? 'is-right' : option === chosen ? 'is-wrong' : 'is-faded';
            return <button key={option} className={`answer-option ${state}`} aria-disabled={answered} onClick={() => answer(option)}>
              {option}{state === 'is-right' && <Check size={18} />}{state === 'is-wrong' && <X size={18} />}
            </button>;
          })}
        </div>
        {answered && <div className="game-center-action inline"><button className="ribbon-button" onClick={next} autoFocus>
          {index + 1 === TOTAL ? 'Ver resultado' : 'Próxima'}<ArrowRight size={17} /></button></div>}
      </GameTable>
      {finished && <VictoryModal key={game} gameSlug="logic-sequence" score={score} tier={tier} canAnimate={canAnimate} onReplay={() => restart()}
        title={correct / TOTAL < 0.5 ? 'BOA TENTATIVA!' : tierCopy[tier]}
        message={`Você acertou ${correct} de ${TOTAL} sequências. ${correct === TOTAL ? 'Nenhum padrão escapou!' : 'Os padrões ficam mais fáceis de ver com prática.'}`}
        stats={[{ icon: Trophy, label: `${score} pontos` }, { icon: Target, label: `${correct}/${TOTAL} acertos` }, { icon: Clock3, label: formatTime(seconds) }]} />}
    </GameSection>
  );
}
