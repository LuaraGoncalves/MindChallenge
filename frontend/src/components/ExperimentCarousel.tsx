import { useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { motion } from 'motion/react';
import { ArrowLeft, ArrowRight, BookOpen, Brain, Cat, FlaskConical, Grid3x3, Layers, Moon, Palette, Puzzle, Shapes, Sparkles, Star, Sun, Zap } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useReducedMotionPreference } from '../hooks/useReducedMotionPreference';
import { SHAPES } from '../features/games/kids/shapes';
import { PUZZLE_SCENES } from '../features/games/adults/puzzleScenes';

type SceneProps = { on: boolean; animate: boolean };
type Demo = { slug: string; title: string; description: string; icon: LucideIcon; Scene: (props: SceneProps) => ReactNode };

/** Repetição suave para as prévias; sem repetição quando o movimento está desligado. */
function loop(animate: boolean, delay = 0, duration = 1.8) {
  return animate ? { duration, delay, repeat: Infinity, repeatType: 'mirror' as const, ease: 'easeInOut' as const } : { duration: 0 };
}

function MemoryScene({ on, animate }: SceneProps) {
  const faces = [Cat, Star, Star, Cat];
  return <div className="scene-memory">{faces.map((Icon, index) => {
    const looping = animate && !on;
    return <motion.span key={index} className={`scene-card ${on ? 'is-matched' : ''}`}
      animate={{ rotateY: looping ? [0, 0, 180, 180] : on ? 180 : 0 }}
      transition={looping ? { duration: 2.4, delay: index * 0.35, repeat: Infinity, repeatType: 'mirror' } : { duration: .4 }}>
      <span className="scene-card-back">MC</span>
      <span className="scene-card-front"><Icon size={22} /></span>
    </motion.span>;
  })}</div>;
}

function ShapesScene({ on, animate }: SceneProps) {
  const shapes = [SHAPES[3], SHAPES[4], SHAPES[2]];
  return <div className="scene-shapes">
    <div className="scene-shape-row">{shapes.map((shape) => <svg key={shape.id} viewBox="0 0 100 100" className="scene-slot">
      <path d={shape.path} fill="#173530" stroke="#7fa595" strokeWidth={4} strokeDasharray="8 6" /></svg>)}</div>
    <div className="scene-shape-row">{[shapes[1], shapes[2], shapes[0]].map((shape, index) => {
      const target = shapes.indexOf(shape);
      return <motion.svg key={shape.id} viewBox="0 0 100 100" className="scene-piece"
        animate={on ? { x: (target - index) * 62, y: -64, rotate: 0 } : { x: 0, y: animate ? [0, -8, 0] : 0, rotate: animate ? [0, index % 2 ? 8 : -8, 0] : 0 }}
        transition={on ? { duration: .5, delay: index * .12 } : loop(animate, index * .25)}>
        <path d={shape.path} fill={shape.color} stroke="#fff3d4" strokeWidth={4} /></motion.svg>;
    })}</div>
  </div>;
}

function ColorsScene({ on, animate }: SceneProps) {
  const pads = [['#d9534a', '#ff9d8c'], ['#3c7fc0', '#9cd0ff'], ['#d9a62e', '#ffe68a'], ['#3f9a6c', '#9ff0bf']];
  const order = [0, 3, 1, 2];
  return <div className="scene-colors">{pads.map(([color, light], index) => (
    <motion.span key={color} className="scene-pad" style={{ backgroundColor: color }}
      animate={on ? { backgroundColor: light, boxShadow: `0 0 18px ${light}` }
        : animate ? { backgroundColor: [color, color, light, color], boxShadow: ['0 0 0 transparent', '0 0 0 transparent', `0 0 18px ${light}`, '0 0 0 transparent'] }
          : { backgroundColor: color }}
      transition={on || !animate ? { duration: .3 } : { duration: 0.9, delay: order.indexOf(index) * 0.9, repeat: Infinity, repeatDelay: 2.7 }} />
  ))}</div>;
}

function LettersScene({ on, animate }: SceneProps) {
  return <div className="scene-letters">
    <span className="scene-emoji" aria-hidden="true">🐱</span>
    <div className="scene-word">{[...'GATO'].map((letter, index) => <span key={index} className="scene-slot-letter">{on ? letter : ''}</span>)}</div>
    <div className="scene-word">{[...'TGOA'].map((letter, index) => (
      <motion.span key={index} className="scene-tile" animate={{ opacity: on ? .25 : 1, y: on || !animate ? 0 : [0, -5, 0] }}
        transition={on ? { duration: .3 } : loop(animate, index * .2, 1.2)}>{letter}</motion.span>
    ))}</div>
  </div>;
}

function SudokuScene({ on, animate }: SceneProps) {
  const cells = [5, 0, 8, 0, 2, 0, 7, 0, 1];
  const answers = [0, 4, 0, 6, 0, 9, 0, 3, 0];
  return <div className="scene-sudoku">{cells.map((value, index) => {
    const hint = index === 3;
    return <motion.span key={index} className={`scene-cell ${value ? 'is-given' : ''} ${!value && on ? 'is-filled' : ''}`}
      animate={hint ? { backgroundColor: on ? '#d7e4c3' : animate ? ['#fbf1dc', '#f4c951', '#fbf1dc'] : '#f4c951' } : undefined}
      transition={hint && !on ? loop(animate, 0, 1.2) : { duration: .3 }}>{value || (on ? answers[index] : '')}</motion.span>;
  })}</div>;
}

function PuzzleScene({ on, animate }: SceneProps) {
  const image = PUZZLE_SCENES[2].image;
  const order = on ? [0, 1, 2, 3] : [3, 0, 2, 1];
  return <div className="scene-puzzle">{order.map((piece, slot) => (
    <motion.span key={piece} layout className="scene-puzzle-piece"
      style={{ backgroundImage: `url("${image}")`, backgroundPosition: `${(piece % 2) * 100}% ${Math.floor(piece / 2) * 100}%` }}
      animate={{ rotate: on || !animate ? 0 : [slot * 3 - 4, -(slot * 3 - 4), slot * 3 - 4] }}
      transition={on ? { duration: .45 } : loop(animate, slot * .15, 2.2)} />
  ))}</div>;
}

function SequenceScene({ on, animate }: SceneProps) {
  return <div className="scene-sequence">
    {[2, 4, 8, 16].map((term) => <span key={term} className="scene-term">{term}</span>)}
    <motion.span className={`scene-term is-missing ${on ? 'is-right' : ''}`}
      animate={{ scale: on || !animate ? 1 : [1, 1.12, 1] }} transition={on ? { duration: .3 } : loop(animate, 0, 1)}>
      {on ? 32 : '?'}
    </motion.span>
    <span className="scene-caption">{on ? 'Multiplica por 2' : 'Qual vem depois?'}</span>
  </div>;
}

function FlippedScene({ on, animate }: SceneProps) {
  const faces = [Moon, Sun, Star, Sun, Moon, Star];
  return <div className="scene-flipped">{faces.map((Icon, index) => (
    <motion.span key={index} className="scene-card small"
      animate={{ rotateY: on ? 180 : animate ? [180, 180, 0, 0] : 0 }}
      transition={on || !animate ? { duration: .4 } : { duration: 3, delay: index * .08, repeat: Infinity, repeatType: 'mirror' }}>
      <span className="scene-card-back"><Brain size={16} /></span>
      <span className="scene-card-front"><Icon size={18} /></span>
    </motion.span>
  ))}</div>;
}

function MathScene({ on, animate }: SceneProps) {
  return <div className="scene-math">
    <div className="scene-timer"><motion.span animate={{ width: animate && !on ? ['100%', '0%'] : '70%' }}
      transition={animate && !on ? { duration: 6, repeat: Infinity, ease: 'linear' } : { duration: .3 }} /></div>
    <p className="scene-equation">7 × 8 = <span className={on ? 'is-right' : ''}>{on ? 56 : '?'}</span></p>
    <span className="scene-caption">{on ? 'Certo! +15 pontos' : 'Responda antes do tempo acabar'}</span>
  </div>;
}

const demos: Demo[] = [
  { slug: 'memory-kids', title: 'Jogo da memória', description: 'Vire as cartas e encontre os pares.', icon: Layers, Scene: MemoryScene },
  { slug: 'shape-match', title: 'Encaixar formas', description: 'Leve cada forma até o contorno igual.', icon: Shapes, Scene: ShapesScene },
  { slug: 'color-sequence', title: 'Sequência de cores', description: 'Observe as cores e repita a ordem.', icon: Palette, Scene: ColorsScene },
  { slug: 'letters', title: 'Letras e palavras', description: 'Monte a palavra do desenho.', icon: BookOpen, Scene: LettersScene },
  { slug: 'sudoku', title: 'Sudoku', description: 'Números de 1 a 9 sem repetir.', icon: Grid3x3, Scene: SudokuScene },
  { slug: 'puzzle', title: 'Puzzle', description: 'Troque as peças até formar a imagem.', icon: Puzzle, Scene: PuzzleScene },
  { slug: 'logic-sequence', title: 'Sequência lógica', description: 'Descubra a regra do padrão.', icon: Sparkles, Scene: SequenceScene },
  { slug: 'flipped-cards', title: 'Cartas viradas', description: 'Memorize antes que as cartas virem.', icon: Layers, Scene: FlippedScene },
  { slug: 'math-rush', title: 'Desafio matemático', description: 'Contas rápidas contra o relógio.', icon: Zap, Scene: MathScene },
];

export function ExperimentCarousel({ motionEnabled, onPlay }: { motionEnabled: boolean; onPlay: (slug: string) => void }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [revealed, setRevealed] = useState<string[]>([]);
  const reducedMotion = useReducedMotionPreference();
  const animate = motionEnabled && !reducedMotion;
  const move = (direction: number) => {
    const next = Math.max(0, Math.min(demos.length - 1, active + direction));
    setActive(next);
    trackRef.current?.children[next]?.scrollIntoView({ behavior: animate ? 'smooth' : 'instant', block: 'nearest', inline: 'center' });
  };
  const toggle = (slug: string) => setRevealed((items) => items.includes(slug) ? items.filter((item) => item !== slug) : [...items, slug]);
  const stopDrag = { onPointerDown: (event: React.PointerEvent) => event.stopPropagation() };

  return <section id="demo" className="demo-section page-width" aria-labelledby="demo-title">
    <div className="section-heading"><span className="heading-emblem" aria-hidden="true"><FlaskConical size={25} /></span>
      <h2 id="demo-title">Mesa de experimentos</h2><span className="section-rule" /><span className="cloth-label">Prévias</span></div>
    <p className="section-intro">Uma prévia animada de cada jogo. Toque na mesa para ver a jogada e em “Jogar” para começar.</p>
    <div className="experiment-controls"><span>Arraste para explorar</span><div>
      <button type="button" className="icon-button" aria-label="Prévia anterior" onClick={() => move(-1)} disabled={active === 0}><ArrowLeft size={19} /></button>
      <button type="button" className="icon-button" aria-label="Próxima prévia" onClick={() => move(1)} disabled={active === demos.length - 1}><ArrowRight size={19} /></button>
    </div></div>
    <motion.div ref={trackRef} className="experiment-track" drag="x" dragConstraints={{ left: -(demos.length - 1) * 338, right: 0 }} dragElastic={.12}
      onDragEnd={(_, info) => { if (info.offset.x < -55) move(1); else if (info.offset.x > 55) move(-1); }}>
      {demos.map((demo, index) => {
        const Icon = demo.icon;
        const on = revealed.includes(demo.slug);
        return <motion.article className={`experiment-card${index === active ? ' is-current' : ''}`} key={demo.slug}
          whileTap={animate ? { scale: .98, y: -3 } : undefined} onTap={() => setActive(index)}>
          <div className="experiment-card-heading"><span><Icon size={18} /></span><small>EXPERIMENTO {String(index + 1).padStart(2, '0')}</small></div>
          <button type="button" className="experiment-stage" aria-pressed={on} aria-label={`Ver uma jogada de ${demo.title}`}
            {...stopDrag} onClick={() => { setActive(index); toggle(demo.slug); }}>
            <demo.Scene on={on} animate={animate} />
          </button>
          <h3>{demo.title}</h3>
          <p>{demo.description}</p>
          <button type="button" className="ribbon-button experiment-play" {...stopDrag} onClick={() => onPlay(demo.slug)}>
            Jogar <ArrowRight size={16} />
          </button>
        </motion.article>;
      })}
    </motion.div>
    <div className="experiment-dots" aria-label={`Prévia ${active + 1} de ${demos.length}`}>{demos.map((demo, i) =>
      <button key={demo.slug} className={i === active ? 'active' : ''} aria-label={`Mostrar ${demo.title}`} aria-pressed={i === active} onClick={() => move(i - active)} />)}</div>
  </section>;
}
