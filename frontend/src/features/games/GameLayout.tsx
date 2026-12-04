import { useEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import { ArrowLeft, Pause, Play, RotateCcw } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

export type GameProps = { canAnimate: boolean; onClose: () => void };

type SectionProps = {
  id: string;
  title: string;
  icon: LucideIcon;
  intro: string;
  toolbar?: ReactNode;
  footer?: ReactNode;
  onClose: () => void;
  children: ReactNode;
};

export function GameSection({ id, title, icon: Icon, intro, toolbar, footer, onClose, children }: SectionProps) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true });
    headingRef.current?.scrollIntoView({ behavior: 'instant', block: 'start' });
  }, []);

  return (
    <section id={id} className="memory-section game-section page-width" aria-labelledby={`${id}-title`}>
      <div className="section-heading">
        <span className="heading-emblem"><Icon size={27} /></span>
        <h2 id={`${id}-title`} tabIndex={-1} ref={headingRef}>{title}</h2>
        <span className="section-rule" />
        <button className="back-top" onClick={onClose}><ArrowLeft size={16} />Voltar ao mural</button>
      </div>
      <div className="memory-toolbar"><p>{intro}</p>{toolbar}</div>
      <div className="memory-workbench">{children}</div>
      {footer && <p className="memory-credits">{footer}</p>}
    </section>
  );
}

export type ScoreItem = { icon: LucideIcon; value: ReactNode; label?: string };

type ScoreboardProps = {
  items: ScoreItem[];
  paused?: boolean;
  canPause?: boolean;
  onTogglePause?: () => void;
  onRestart: () => void;
};

export function Scoreboard({ items, paused = false, canPause = true, onTogglePause, onRestart }: ScoreboardProps) {
  return (
    <div className="memory-scoreboard">
      {items.map(({ icon: Icon, value, label }, index) => (
        <span key={label ?? index}><Icon size={18} /><strong>{value}</strong>{label && ` ${label}`}</span>
      ))}
      <div className="memory-actions">
        {onTogglePause && <button className="icon-button" title={paused ? 'Continuar partida' : 'Pausar partida'}
          aria-label={paused ? 'Continuar partida' : 'Pausar partida'} disabled={!canPause}
          onClick={onTogglePause}>{paused ? <Play size={18} /> : <Pause size={18} />}</button>}
        <button className="icon-button" title="Reiniciar partida" aria-label="Reiniciar partida" onClick={onRestart}><RotateCcw size={18} /></button>
      </div>
    </div>
  );
}

export function Announcement({ children }: { children: ReactNode }) {
  return <p className="memory-announcement" role="status" aria-live="polite">{children}</p>;
}

export function PauseOverlay({ onResume }: { onResume: () => void }) {
  return (
    <div className="memory-pause">
      <Pause size={30} /><h3>Uma pausa na aventura</h3>
      <button className="ribbon-button" onClick={onResume}><Play size={17} />Continuar</button>
    </div>
  );
}

/** Mesa do jogo: esconde o conteúdo durante a pausa sem perder o estado. */
export function GameTable({ paused, onResume, className = '', children }: { paused: boolean; onResume: () => void; className?: string; children: ReactNode }) {
  return (
    <div className={`memory-table game-table ${className}`}>
      <div className="game-surface" inert={paused}>{children}</div>
      {paused && <PauseOverlay onResume={onResume} />}
    </div>
  );
}

export function Select<T extends string | number>({ label, value, options, onChange }: {
  label: string; value: T; options: { value: T; label: string }[]; onChange: (value: T) => void;
}) {
  return (
    <label>{label} <select value={value} aria-label={label}
      onChange={(event) => onChange((typeof value === 'number' ? Number(event.target.value) : event.target.value) as T)}>
      {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
    </select></label>
  );
}
