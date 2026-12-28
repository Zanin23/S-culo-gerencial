import { useMemo } from 'react';
import { FACTIONS, GAME } from '../game/constants';
import { computeEconomy } from '../game/economy';
import { scoreOf, VICTORY_TARGET } from '../game/progress';
import { gameDate } from '../game/time';
import { useGameStore, type GameSpeed } from '../store/gameStore';
import { money, trendClass } from './format';
import { Icon } from './Icon';
import { cx, Ring, Tooltip } from './primitives';

const SPEEDS: Array<{ speed: GameSpeed; label: string; icon: string; hint: string }> = [
  { speed: 0, label: 'Pausar', icon: 'Pause', hint: 'Pausar o tempo (espaço)' },
  { speed: 1, label: 'Normal', icon: 'Play', hint: 'Normal: 1 dia por segundo, mês em 30s' },
  { speed: 2, label: 'Rápido', icon: 'FastForward', hint: 'Rápido: mês em 10s' },
  { speed: 3, label: 'Muito rápido', icon: 'ChevronsRight', hint: 'Muito rápido: mês em 3s' },
];

export function TopBar({ onHelp }: { onHelp: () => void }) {
  const game = useGameStore((s) => s.game)!;
  const setView = useGameStore((s) => s.setView);
  const speed = useGameStore((s) => s.speed);
  const setSpeed = useGameStore((s) => s.setSpeed);
  const goToMenu = useGameStore((s) => s.goToMenu);
  const openEvent = useGameStore((s) => s.openEvent);
  const player = game.factions[game.playerFactionId];
  const faction = FACTIONS[game.playerFactionId];
  const eco = useMemo(() => computeEconomy(game, game.playerFactionId), [game]);
  const score = useMemo(() => scoreOf(game, game.playerFactionId), [game]);
  const operations = game.operations.filter((op) => op.factionId === player.id);
  const countries = Object.values(game.tiles).filter((tile) => tile.owner === player.id).length;
  const profit = eco.finance.net;

  return (
    <header className="topbar">
      <button className="brand" onClick={() => setView('map')} title="Voltar ao mapa">
        <span className="brand__mark" aria-hidden="true"><span /><span /><span /></span>
        <span className="brand__type">
          <span className="brand__name">{GAME.name.split(' ').map((word) => <span key={word}>{word}</span>)}</span>
          <span className="brand__world">Abra negócios · lucre · cresça</span>
        </span>
      </button>

      <div className="clock-block" aria-label="Relógio do jogo">
        <div className="clock-meta">
          <strong>{gameDate(game)}</strong>
          <span className={cx('cycle-state', speed === 0 && 'is-paused')}><i /> {speed === 0 ? 'Pausado' : 'Tempo correndo'}</span>
        </div>
        <div className="speed-controls" role="group" aria-label="Velocidade do tempo">
          {SPEEDS.map((item) => (
            <Tooltip key={item.speed} text={item.hint}>
              <button type="button" className={cx('speed-button', speed === item.speed && 'is-active')} onClick={() => setSpeed(item.speed)} aria-label={item.label} aria-pressed={speed === item.speed}>
                <Icon name={item.icon} size={15} />
              </button>
            </Tooltip>
          ))}
        </div>
      </div>

      <div className="res-strip" aria-label="Indicadores do seu grupo">
        <Tooltip text={`Caixa agora: ${money(player.stocks.creditos)}\nLucro projetado: ${money(profit, true)} por mês`}>
          <button type="button" className={cx('res-chip', player.stocks.creditos < 300_000 && 'is-low')} onClick={() => setView('economy')}>
            <span className="res-chip__icon" style={{ color: 'var(--gold)' }}><Icon name="Coins" size={19} /></span>
            <span className="res-chip__body"><span className="res-chip__label">Caixa</span><strong>{money(player.stocks.creditos)}</strong></span>
            <span className={cx('res-chip__net', trendClass(profit))}>{money(profit, true)}/mês</span>
          </button>
        </Tooltip>
        <Tooltip text={`${operations.length} negócios em ${countries} países`}>
          <button type="button" className="res-chip" onClick={() => setView('companies')}>
            <span className="res-chip__icon" style={{ color: '#c6a5ea' }}><Icon name="Store" size={19} /></span>
            <span className="res-chip__body"><span className="res-chip__label">Negócios</span><strong>{operations.length}</strong></span>
            <span className="res-chip__net muted">{countries} países</span>
          </button>
        </Tooltip>
      </div>

      <button className="score-chip" onClick={() => setView('objectives')} type="button" title="Pontos de tamanho do grupo. Chegue a 360 para vencer.">
        <Ring percent={Math.min(100, (score / VICTORY_TARGET) * 100)} size={38} stroke={3} color="var(--gold)" />
        <span><span className="eyebrow">Tamanho do grupo</span><strong>{score} <small>/ {VICTORY_TARGET} pontos</small></strong></span>
        <Icon name="ChevronRight" size={14} />
      </button>

      <div className="top-actions">
        {game.pendingEventId ? (
          <button className="event-chip" onClick={openEvent} type="button"><span className="event-chip__pulse" /><Icon name="AlertTriangle" size={14} /> Decisão pendente</button>
        ) : null}
        <Tooltip text="Como jogar" side="bottom"><button className="icon-button" onClick={onHelp} type="button" aria-label="Como jogar"><Icon name="HelpCircle" size={17} /></button></Tooltip>
        <div className="brand-crest" title={`${faction.name} — ${faction.epithet}`}><span style={{ background: faction.color }} /><span className="brand-crest__letter">{faction.short.slice(0, 1)}</span></div>
        <Tooltip text="Menu principal" side="bottom"><button className="icon-button" onClick={goToMenu} type="button" aria-label="Menu principal"><Icon name="Menu" size={17} /></button></Tooltip>
      </div>
    </header>
  );
}
