import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { Brain, MoveUp } from 'lucide-react';
import { MotionConfig } from 'motion/react';
import { ChallengeSections } from './components/ChallengeSections';
import { Hero } from './components/Hero';
import { ExperimentCarousel } from './components/ExperimentCarousel';
import { useReducedMotionPreference } from './hooks/useReducedMotionPreference';
import { rankingApi } from './api/ranking';
import { PlayerAccountDialog } from './features/memory/PlayerAccountDialog';
import { GameChallenge } from './features/games/GameChallenge';
import { hideSplash } from './splash';

const MemoryChallenge = lazy(() => import('./features/memory/MemoryChallenge'));
const AdminPanel = lazy(() => import('./features/admin/AdminPanel'));
gsap.registerPlugin(useGSAP);

function GameApp() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [motionEnabled, setMotionEnabled] = useState(true);
  const [activeGame, setActiveGame] = useState<string>();
  const [accountOpen, setAccountOpen] = useState(false);
  const [accountName, setAccountName] = useState('');
  const returnFocusRef = useRef<HTMLElement | null>(null);
  const reducedMotion = useReducedMotionPreference();
  const canAnimate = motionEnabled && !reducedMotion;

  function playGame(slug: string) {
    if (!activeGame) returnFocusRef.current = document.activeElement as HTMLElement;
    setActiveGame(slug);
    // O jogo aparece logo abaixo do mural; se já estava aberto, rola até ele.
    if (slug === activeGame) document.querySelector('.game-section h2, #memoria h2')?.scrollIntoView({ behavior: canAnimate ? 'smooth' : 'instant' });
  }

  function closeGame() {
    setActiveGame(undefined);
    returnFocusRef.current?.focus();
  }

  useEffect(() => { rankingApi.me().then((account) => setAccountName(account.username)).catch(() => setAccountName('')); }, []);

  useGSAP(() => {
    if (!canAnimate) return;
    const arrival = gsap.timeline({ defaults: { ease: 'power3.out' } });
    arrival.from('.welcome-paper', { y: -32, rotation: -3, duration: 0.85 })
      .from('.hanging-ribbon', { y: -45, rotation: 8, duration: 0.65, stagger: 0.12 }, '<0.15')
      .from('.wax-seal', { scale: 1.5, rotation: -25, duration: 0.4 }, '-=0.15');
  }, { scope: containerRef, dependencies: [canAnimate], revertOnUpdate: true });

  return (
    <MotionConfig reducedMotion={canAnimate ? 'never' : 'always'} skipAnimations={!canAnimate}
      transition={{ duration: canAnimate ? 0.28 : 0, ease: [0.16, 1, 0.3, 1] }}>
    <div ref={containerRef} className="quest-app" data-motion={motionEnabled ? 'on' : 'off'}>
      <a className="skip-link" href="#desafios">Pular para os desafios</a>
      <Hero motionEnabled={motionEnabled} accountName={accountName} onToggleMotion={() => setMotionEnabled(!motionEnabled)} onAccount={() => {
        if (accountName) rankingApi.logout().then(() => setAccountName('')).catch(() => setAccountName(''));
        else setAccountOpen(true);
      }} />
      {accountOpen && <PlayerAccountDialog onClose={() => setAccountOpen(false)} onLogin={setAccountName} />}
      <main>
        <ChallengeSections canAnimate={canAnimate} onPlay={playGame} />
        {activeGame === 'memory-kids' && <Suspense fallback={<div className="memory-message" role="status">Preparando o tabuleiro…</div>}>
          <MemoryChallenge canAnimate={canAnimate} onClose={closeGame} />
        </Suspense>}
        {activeGame && activeGame !== 'memory-kids' && <GameChallenge key={activeGame} slug={activeGame} canAnimate={canAnimate} onClose={closeGame} />}
        <ExperimentCarousel motionEnabled={canAnimate} onPlay={playGame} />
      </main>
      <footer className="site-footer page-width">
        <a className="brand-mark" href="#inicio"><Brain size={24} />MindChallenge</a>
        <p>Feito para mentes curiosas. © 2026 MindChallenge.</p>
        <a className="back-top" href="#inicio">Voltar ao topo <MoveUp size={16} /></a>
      </footer>
    </div>
    </MotionConfig>
  );
}

export default function App() {
  if (window.location.pathname.replace(/\/$/, '') === '/admin') {
    hideSplash();
    return <Suspense fallback={<p role="status">Carregando administração…</p>}><AdminPanel /></Suspense>;
  }
  return <GameApp />;
}
