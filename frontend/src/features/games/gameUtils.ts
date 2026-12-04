import { useEffect, useRef, useState } from 'react';

export function formatTime(seconds: number) {
  return `${Math.floor(seconds / 60).toString().padStart(2, '0')}:${(seconds % 60).toString().padStart(2, '0')}`;
}

export function shuffle<T>(items: readonly T[]): T[] {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const other = Math.floor(Math.random() * (index + 1));
    [copy[index], copy[other]] = [copy[other], copy[index]];
  }
  return copy;
}

export function randomInt(min: number, max: number) {
  return min + Math.floor(Math.random() * (max - min + 1));
}

/** Conta segundos enquanto `running` for verdadeiro. */
export function useGameClock(running: boolean) {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => setSeconds((value) => value + 1), 1000);
    return () => window.clearInterval(timer);
  }, [running]);
  return [seconds, setSeconds] as const;
}

/** Chama `onHidden` quando a aba fica oculta, para pausar a partida. */
export function usePauseWhenHidden(onHidden: () => void) {
  const callback = useRef(onHidden);
  useEffect(() => { callback.current = onHidden; });
  useEffect(() => {
    const listener = () => { if (document.hidden) callback.current(); };
    document.addEventListener('visibilitychange', listener);
    return () => document.removeEventListener('visibilitychange', listener);
  }, []);
}

export function tierFor(ratio: number) {
  if (ratio >= 0.95) return 'perfect' as const;
  if (ratio >= 0.7) return 'excellent' as const;
  return 'phew' as const;
}

export const tierCopy = {
  perfect: 'PERFEITO!',
  excellent: 'EXCELENTE!',
  phew: 'UFA, PARABÉNS!',
} as const;

/** "1 erro", "2 erros". */
export function plural(count: number, singular: string, pluralForm: string) {
  return `${count} ${count === 1 ? singular : pluralForm}`;
}
