import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { motion } from 'motion/react';
import { Heart, Medal, RotateCcw, Sparkles, X } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { rankingApi, saveLocalScore } from '../../api/ranking';
import type { RankingEntry } from '../../api/ranking';

export type VictoryTier = 'perfect' | 'excellent' | 'phew';
export type VictoryStat = { icon: LucideIcon; label: string };

const tiers: Record<VictoryTier, { icon: LucideIcon }> = {
  perfect: { icon: Sparkles },
  excellent: { icon: Medal },
  phew: { icon: Heart },
};

type Props = {
  gameSlug: string;
  score: number;
  tier: VictoryTier;
  title: string;
  message: string;
  stats: VictoryStat[];
  canAnimate: boolean;
  kicker?: string;
  onReplay: () => void;
};

function getSavedPlayerName() {
  try { return localStorage.getItem('mindchallenge:player-name') ?? ''; } catch { return ''; }
}

export function VictoryModal({ gameSlug, score, tier, title, message, stats, canAnimate, kicker = 'AVENTURA CONCLUÍDA', onReplay }: Props) {
  const [playerName, setPlayerName] = useState(getSavedPlayerName);
  const [password, setPassword] = useState('');
  const [saveMode, setSaveMode] = useState<'choose' | 'local' | 'account' | 'register'>('choose');
  const [account, setAccount] = useState('');
  const [authenticated, setAuthenticated] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [ranking, setRanking] = useState<RankingEntry[]>([]);
  const [rankingLoading, setRankingLoading] = useState(true);
  const Icon = tiers[tier].icon;

  useEffect(() => {
    rankingApi.top(gameSlug).then(setRanking).catch(() => setRanking([])).finally(() => setRankingLoading(false));
    rankingApi.me().then((user) => { setAuthenticated(true); setAccount(user.username); }).catch(() => setAuthenticated(false));
  }, [gameSlug]);

  async function submitScore(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleanName = account.trim();
    if (!cleanName || !password || submitting || submitted) return;
    setSubmitting(true);
    setSubmitError('');
    try {
      const user = saveMode === 'register' ? await rankingApi.register(cleanName, password) : await rankingApi.login(cleanName, password);
      setAuthenticated(true);
      setAccount(user.username);
      setPassword('');
      await rankingApi.submit(user.username, score, gameSlug);
      setSubmitted(true);
      setRanking(await rankingApi.top(gameSlug));
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : 'Falha ao enviar sua pontuação.');
    } finally { setSubmitting(false); }
  }

  async function submitAuthenticated() {
    setSubmitting(true);
    try {
      await rankingApi.submit(account, score, gameSlug);
      setSubmitted(true);
      setRanking(await rankingApi.top(gameSlug));
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : 'Não foi possível salvar.');
    } finally { setSubmitting(false); }
  }

  function saveScoreLocally() {
    const cleanName = playerName.trim() || 'Jogador';
    try { localStorage.setItem('mindchallenge:player-name', cleanName); } catch { /* O placar atual ainda fica visível até fechar o jogo. */ }
    saveLocalScore({ playerName: cleanName, gameSlug, score });
    setSubmitError('');
    setSubmitted(true);
  }

  return (
    <motion.div className={`victory-backdrop victory-${tier}`} role="dialog" aria-modal="true" aria-labelledby="victory-title"
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <motion.section className="victory-modal" initial={{ opacity: 0, scale: canAnimate ? .72 : 1, y: canAnimate ? 35 : 0, rotate: canAnimate ? -2 : 0 }}
        animate={{ opacity: 1, scale: 1, y: 0, rotate: 0 }} transition={{ type: 'spring', stiffness: 220, damping: 18 }}>
        <button className="victory-close icon-button" aria-label="Fechar resultado" onClick={onReplay}><X size={19} /></button>
        <div className="victory-burst" aria-hidden="true"><span /><span /><span /><span /><span /><span /></div>
        <div className="victory-emblem"><Icon size={35} /></div>
        <span className="victory-kicker">{kicker}</span>
        <h3 id="victory-title">{title}</h3>
        <p className="victory-copy">{message}</p>
        <div className="victory-stats">{stats.map(({ icon: StatIcon, label }) => <span key={label}><StatIcon size={17} />{label}</span>)}</div>
        {score <= 0 && <p className="victory-copy">Faça pelo menos um ponto para entrar no placar.</p>}
        {score > 0 && !submitted && saveMode === 'choose' && <div className="victory-save-options"><p>Onde quer guardar esta pontuação?</p>
          <button type="button" className="ribbon-button" onClick={() => setSaveMode('local')}>Salvar só neste aparelho</button>
          <button type="button" className="victory-account-choice" onClick={() => { setSaveMode('account'); setSubmitError(''); }}>Entrar ou criar conta para o placar online</button>
        </div>}
        {!submitted && saveMode === 'local' && <div className="victory-score-form"><label htmlFor="ranking-player-name">Seu nome no histórico deste aparelho</label>
          <div><input id="ranking-player-name" value={playerName} onChange={(event) => setPlayerName(event.target.value)} maxLength={40} placeholder="Como quer aparecer?" />
            <button className="ribbon-button" type="button" onClick={saveScoreLocally}>Salvar resultado</button></div>
          <button type="button" className="victory-account-choice local-back" onClick={() => setSaveMode('choose')}>Voltar às opções de salvamento</button>
          {submitError && <p className="ranking-error" role="alert">{submitError}</p>}
        </div>}
        {!submitted && (saveMode === 'account' || saveMode === 'register') && <form className="victory-score-form" onSubmit={submitScore}>
          <label htmlFor="ranking-account">Nome da conta</label><input id="ranking-account" value={account} onChange={(event) => setAccount(event.target.value)} minLength={3} maxLength={30} pattern="[A-Za-z0-9_.-]+" required placeholder="3 a 30 letras ou números" />
          {!authenticated && <><label htmlFor="ranking-password">Senha</label><input id="ranking-password" type="password" value={password} onChange={(event) => setPassword(event.target.value)} minLength={12} maxLength={72} required autoComplete={saveMode === 'register' ? 'new-password' : 'current-password'} placeholder="Pelo menos 12 caracteres" /></>}
          <div className="account-form-actions"><button className="ribbon-button" type="submit" disabled={submitting || authenticated}>{submitting ? 'Enviando…' : authenticated ? `Conectado como ${account}` : 'Entrar e salvar'}</button>
            <button type="button" className="victory-account-choice" onClick={() => { setSaveMode(saveMode === 'register' ? 'account' : 'register'); setSubmitError(''); }}>{saveMode === 'register' ? 'Já tenho conta' : 'Criar conta'}</button></div>
          {submitError && <><p className="ranking-error" role="alert">{submitError} Você ainda pode salvar localmente.</p><button type="button" className="victory-account-choice local-back" onClick={() => { setPlayerName(account); setSaveMode('local'); }}>Salvar esta partida só neste aparelho</button></>}
          {authenticated && <button type="button" className="ribbon-button account-save-score" disabled={submitting} onClick={submitAuthenticated}>Salvar no placar online</button>}
        </form>}
        {submitted && <p className="ranking-success" role="status">{saveMode === 'local' ? 'Resultado salvo neste aparelho.' : 'Seu resultado entrou no ranking online!'}</p>}
        <div className="victory-leaderboard"><h4>Melhores aventureiros</h4>{rankingLoading ? <p role="status">Carregando placar…</p> : ranking.length ? <ol>{ranking.slice(0, 5).map((entry, index) => <li key={entry.id}><span>{index + 1}. {entry.playerName}</span><strong>{entry.score}</strong></li>)}</ol> : <p>O placar online aparecerá aqui quando estiver disponível.</p>}</div>
        <button className="victory-replay" onClick={onReplay}><RotateCcw size={16} />Jogar novamente</button>
      </motion.section>
    </motion.div>
  );
}
