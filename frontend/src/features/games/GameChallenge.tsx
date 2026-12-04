import { lazy, Suspense } from 'react';
import type { ComponentType, LazyExoticComponent } from 'react';
import type { GameProps } from './GameLayout';

const games: Record<string, LazyExoticComponent<ComponentType<GameProps>>> = {
  'shape-match': lazy(() => import('./kids/ShapeMatch')),
  'color-sequence': lazy(() => import('./kids/ColorSequence')),
  letters: lazy(() => import('./kids/LetterWords')),
  sudoku: lazy(() => import('./adults/Sudoku')),
  puzzle: lazy(() => import('./adults/JigsawPuzzle')),
  'logic-sequence': lazy(() => import('./adults/LogicSequence')),
  'flipped-cards': lazy(() => import('./adults/FlippedCards')),
  'math-rush': lazy(() => import('./adults/MathRush')),
};

export function GameChallenge({ slug, ...props }: GameProps & { slug: string }) {
  const Game = games[slug];
  if (!Game) return null;
  return (
    <Suspense fallback={<div className="memory-message" role="status">Preparando o tabuleiro…</div>}>
      <Game {...props} />
    </Suspense>
  );
}
