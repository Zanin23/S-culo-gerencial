import { useEffect, useState } from 'react';
import { FACTIONS, GAME, RESOURCES } from './game/constants';
import { eventById, type EventEffect } from './game/events';
import { nextStep } from './game/guidance';
import { rankOf, scoreParts, VICTORY_TARGET } from './game/progress';
import type { CycleReport, ResourceKey } from './game/types';
import { SPEED_DAYS_PER_SECOND, useGameStore } from './store/gameStore';
import { ChroniclePanel } from './ui/ChroniclePanel';
import { CompaniesPanel } from './ui/CompaniesPanel';
import { CityView } from './ui/CityView';
import { BuildPanel } from './ui/BuildPanel';
import { ConstructionPanel } from './ui/ConstructionPanel';
import { DiplomacyPanel } from './ui/DiplomacyPanel';
import { EconomyPanel } from './ui/EconomyPanel';
import { ExpansionPanel } from './ui/ExpansionPanel';
import { fmt, money, trendClass } from './ui/format';
import { Icon } from './ui/Icon';
import { MapView } from './ui/MapView';
import { NavRail } from './ui/NavRail';
import { ObjectivesPanel } from './ui/ObjectivesPanel';
import { OverviewPanel } from './ui/OverviewPanel';
import { Badge, cx, Modal, ProgressBar } from './ui/primitives';
import { SeatScreen } from './ui/SeatScreen';
import { SettingsPanel } from './ui/SettingsPanel';
import { StartScreen } from './ui/StartScreen';
import { TechPanel } from './ui/TechPanel';
import { TerritoryPanel } from './ui/TerritoryPanel';
import { TopBar } from './ui/TopBar';

const VIEWS = {
  map: MapView,
  city: CityView,
  units: BuildPanel,
  companies: CompaniesPanel,
  economy: EconomyPanel,
  construction: ConstructionPanel,
  tech: TechPanel,
  expansion: ExpansionPanel,
  diplomacy: DiplomacyPanel,
  objectives: ObjectivesPanel,
  chronicle: ChroniclePanel,
  settings: SettingsPanel,
} as const;

/** Teclas 1–6 percorrem as telas principais; 0 abre o relatório; U abre as obras. */
const KEY_VIEWS = ['map', 'city', 'companies', 'units', 'economy', 'objectives'] as const;

const HELP_CARDS = [
  { icon: 'Store', title: '1. Abra um negócio', body: 'Comece pequeno: carrinho de comida ou café. Veja custo, lucro por mês e em quantos meses ele se paga.' },
  { icon: 'Play', title: '2. O tempo corre sozinho', body: 'Cada segundo é 1 dia no normal. O caixa sobe ou desce todo dia. Espaço pausa; os botões no topo aceleram.' },
  { icon: 'Sparkles', title: '3. Melhore o que vende', body: 'Equipe, marketing, qualidade e prédio maior aumentam o lucro do mesmo negócio.' },
  { icon: 'Globe2', title: '4. Entre em países novos', body: 'Clique em qualquer país no mapa. Se for neutro, pague a licença e abra negócios nas cidades dele.' },
  { icon: 'MapPin', title: '5. Veja seus lugares', body: 'Sede e cada negócio ficam em Meus lugares. Clique para ver a cidade em 3D com a etiqueta do negócio.' },
  { icon: 'Award', title: 'Meta', body: `${VICTORY_TARGET} pontos de tamanho do grupo vencem. Pontos vêm de países, negócios, receita, pesquisas e acordos.` },
];

export function App() {
  const booted = useGameStore((s) => s.booted);
  const screen = useGameStore((s) => s.screen);
  const boot = useGameStore((s) => s.boot);
  const view = useGameStore((s) => s.view);
  const selectedTileId = useGameStore((s) => s.selectedTileId);
  const [helpOpen, setHelpOpen] = useState(false);

  useEffect(() => {
    boot();
  }, [boot]);

  useEffect(() => {
    let frame = 0;
    let last = performance.now();
    let carry = 0;
    const loop = (now: number) => {
      frame = requestAnimationFrame(loop);
      const elapsed = Math.min(1000, now - last);
      last = now;
      const store = useGameStore.getState();
      if (store.screen !== 'game' || store.speed === 0 || document.hidden) { carry = 0; return; }
      carry += (elapsed / 1000) * SPEED_DAYS_PER_SECOND[store.speed];
      const days = Math.min(10, Math.floor(carry));
      if (days > 0) {
        carry -= days;
        store.advanceDays(days);
      }
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) return;
      const store = useGameStore.getState();
      if (store.screen !== 'game') return;
      if (event.key === '?') {
        event.preventDefault();
        setHelpOpen((open) => !open);
        return;
      }
      if (event.key === 'Escape') {
        if (store.selectedTileId) store.selectTile(null);
        return;
      }
      if (event.key === ' ' || event.code === 'Space') {
        if (helpOpen || store.confirm) return;
        event.preventDefault();
        store.togglePause();
        return;
      }
      if (event.key.toLowerCase() === 'u') {
        event.preventDefault();
        store.setView('units');
        return;
      }
      if (/^[0-9]$/.test(event.key)) {
        event.preventDefault();
        const keyView = event.key === '0' ? 'chronicle' : KEY_VIEWS[Number(event.key) - 1];
        if (keyView) store.setView(keyView);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [helpOpen]);

  if (!booted) {
    return (
      <div className="boot-screen">
        <h1>{GAME.name}</h1>
        <p className="eyebrow">Registro da companhia</p>
        <div className="boot-screen__bar"><span /></div>
      </div>
    );
  }

  if (screen === 'seat') {
    return <SeatScreen />;
  }

  if (screen === 'menu') {
    return (
      <>
        <StartScreen onHelp={() => setHelpOpen(true)} />
        <HelpModal open={helpOpen} onClose={() => setHelpOpen(false)} />
      </>
    );
  }

  const View = VIEWS[view];

  return (
    <>
      <div className="game-shell">
        <TopBar onHelp={() => setHelpOpen(true)} />
        <NextStepBar />
        <div className="game-body">
          <NavRail />
          <main className={cx('game-main', `game-main--${view}`)}>
            {view === 'map' ? (
              <div className="map-workspace">
                <MapView />
                <aside className="context-slot">{selectedTileId ? <TerritoryPanel /> : <OverviewPanel />}</aside>
              </div>
            ) : (
              <div className="view-workspace"><View /></div>
            )}
          </main>
        </div>
      </div>
      <HelpModal open={helpOpen} onClose={() => setHelpOpen(false)} />
      <ConfirmDialog />
      <EventModal />
      <EndGameModal />
      <Toasts />
    </>
  );
}

function NextStepBar() {
  const game = useGameStore((s) => s.game);
  const setView = useGameStore((s) => s.setView);
  if (!game || game.phase !== 'playing') return null;
  const step = nextStep(game);
  return (
    <div className="next-step-bar" aria-label="Próximo passo">
      <span className="next-step-bar__loop">Abrir negócio → Lucrar todo mês → Melhorar → Novas cidades e países → Maior grupo</span>
      <span className="next-step-bar__step"><Icon name={step.icon} size={15} /><strong>{step.title}</strong><span>{step.body}</span></span>
      <button type="button" className="button button--primary button--small" onClick={() => setView(step.view)}>{step.action} <Icon name="ChevronRight" size={13} /></button>
    </div>
  );
}

function HelpModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Como jogar em 1 minuto"
      eyebrow="Guia rápido"
      icon="BookOpen"
      subtitle="Abrir negócio → lucrar todo mês → melhorar → abrir em novas cidades e países → virar o maior grupo."
      size="lg"
    >
      <div className="help-grid">
        {HELP_CARDS.map((card) => (
          <section className="help-card" key={card.title}>
            <span className="help-card__icon"><Icon name={card.icon} size={16} /></span>
            <h3>{card.title}</h3>
            <p>{card.body}</p>
          </section>
        ))}
      </div>
      <div className="help-footer">
        <div>
          <strong>Indicadores e atalhos</strong>
          <p>Espaço pausa ou continua. Teclas 1–6 abrem as telas principais. ? abre este guia.</p>
        </div>
        <div>
          <strong>Rivais</strong>
          <p>Três grupos rivais abrem negócios, melhoram e entram em países novos enquanto o tempo corre.</p>
        </div>
      </div>
    </Modal>
  );
}

function ConfirmDialog() {
  const confirm = useGameStore((s) => s.confirm);
  const cancel = useGameStore((s) => s.cancelConfirm);
  const accept = useGameStore((s) => s.confirmAction);
  return (
    <Modal
      open={Boolean(confirm)}
      onClose={cancel}
      title={confirm?.title}
      eyebrow="Confirmação"
      icon="AlertTriangle"
      size="sm"
      footer={
        <>
          <button className="button button--ghost" onClick={cancel} type="button">Cancelar</button>
          <button className={cx('button', confirm?.tone === 'danger' ? 'button--danger' : 'button--primary')} onClick={accept} type="button">
            {confirm?.confirmLabel ?? 'Confirmar'}
          </button>
        </>
      }
    >
      <p className="muted">{confirm?.body}</p>
    </Modal>
  );
}

function EventModal() {
  const game = useGameStore((s) => s.game);
  const dismissed = useGameStore((s) => s.eventDismissed);
  const dismiss = useGameStore((s) => s.dismissEvent);
  const resolve = useGameStore((s) => s.resolveEvent);
  if (!game?.pendingEventId || dismissed) return null;
  const event = eventById(game.pendingEventId);
  if (!event) return null;

  return (
    <Modal
      open
      onClose={dismiss}
      title={event.title}
      eyebrow={`Evento · ${event.category}`}
      icon={event.icon}
      subtitle="O tempo continua correndo enquanto você decide."
      size="md"
    >
      <div className="event-prose">
        <p>{event.description}</p>
      </div>
      <div className="event-choices">
        {event.choices.map((choice) => (
          <button
            key={choice.id}
            className={cx('event-choice', `event-choice--${choice.tone ?? 'neutral'}`)}
            onClick={() => resolve(choice.id)}
            type="button"
          >
            <span className="event-choice__marker" aria-hidden="true" />
            <span className="event-choice__body">
              <strong>{choice.label}</strong>
              <span>{choice.description}</span>
              <small className="event-choice__effect">{describeEffect(choice.effect)}</small>
            </span>
            <span className="event-choice__tone">{choice.tone === 'good' ? 'Favorável' : choice.tone === 'bad' ? 'Arriscado' : 'Neutro'}</span>
          </button>
        ))}
      </div>
      <button className="button button--ghost button--block" onClick={dismiss} type="button">
        <Icon name="Moon" size={13} /> Deixar para depois
      </button>
    </Modal>
  );
}

function describeEffect(effect: EventEffect): string {
  const parts: string[] = [];
  // Dinheiro usa a mesma forma curta dos painéis (R$ 1,2 mi); insumos vão em negócios.
  const delta = (key: string, value: number) => (
    key === 'creditos'
      ? money(value, true)
      : `${value > 0 ? '+' : '−'}${fmt(Math.abs(value))} ${RESOURCES[key as ResourceKey].short}`
  );
  const cost = (key: string, value: number) => (
    key === 'creditos' ? money(Math.abs(value)) : `${fmt(Math.abs(value))} ${RESOURCES[key as ResourceKey].short}`
  );
  if (effect.stockDelta) {
    for (const [key, value] of Object.entries(effect.stockDelta)) {
      if (!value) continue;
      parts.push(delta(key, value));
    }
  }
  if (effect.allStockDelta) {
    const entries = Object.entries(effect.allStockDelta).filter(([, value]) => value);
    if (entries.length) parts.push(entries.map(([key, value]) => delta(key, value ?? 0)).join(' · '));
  }
  if (effect.cost) {
    for (const [key, value] of Object.entries(effect.cost)) {
      if (!value) continue;
      parts.push(`custa ${cost(key, value)}`);
    }
  }
  if (effect.unrest) parts.push(`desordem ${effect.unrest > 0 ? '+' : ''}${effect.unrest}`);
  if (effect.relations) parts.push(`relações ${effect.relations > 0 ? '+' : ''}${effect.relations}`);
  if (effect.modifier) parts.push(`${effect.modifier.label} por ${effect.modifier.cycles} meses`);
  return parts.length ? parts.join(' · ') : effect.log;
}

function EndGameModal() {
  const game = useGameStore((s) => s.game);
  const startNewGame = useGameStore((s) => s.startNewGame);
  const goToMenu = useGameStore((s) => s.goToMenu);
  if (!game || game.phase === 'playing') return null;
  const playerDef = FACTIONS[game.playerFactionId];
  const parts = scoreParts(game, game.playerFactionId);
  const score = parts.reduce((sum, part) => sum + part.value, 0);
  const rank = rankOf(score);
  const victory = game.phase === 'victory';
  return (
    <Modal
      open
      title={victory ? 'O mercado reconhece a nova líder' : 'A companhia encerrou as atividades'}
      eyebrow={victory ? 'Campanha vencida' : 'Campanha encerrada'}
      icon={victory ? 'Crown' : 'Flame'}
      size="md"
      hideClose
      footer={
        <>
          <button className="button button--ghost" onClick={goToMenu} type="button">Voltar ao menu</button>
          <button className="button button--primary" onClick={() => startNewGame()} type="button"><Icon name="RotateCcw" size={14} /> Nova campanha</button>
        </>
      }
    >
      <div className="endgame-card">
        <span className="endgame-card__icon" style={{ color: playerDef.color }}><Icon name={victory ? 'Crown' : 'Flame'} size={38} /></span>
        <div className="eyebrow">{playerDef.name} · mês {game.cycle}</div>
        <h3>{victory ? 'Liderança consolidada' : 'Fim da companhia'}</h3>
        <p>
          {victory
            ? `O conselho encerra a disputa com ${score} pontos. As rivais reconhecem a nova líder do setor.`
            : 'O capital caiu e a campanha termina aqui. Um novo mundo pode ser fundado nas configurações ou na tela inicial.'}
        </p>
      </div>
      <div className="endgame-stats">
        <div><span>Pontuação</span><strong>{score}</strong></div>
        <div><span>Posição</span><strong>{rank.name}</strong></div>
        <div><span>Países</span><strong>{game.tiles ? Object.values(game.tiles).filter((tile) => tile.owner === game.playerFactionId).length : 0}</strong></div>
        <div><span>Meses</span><strong>{game.cycle}</strong></div>
      </div>
      <div className="endgame-rules">
        {parts.slice(0, 4).map((part) => (
          <div className="endgame-rule" key={part.label}>
            <span><Icon name="TrendingUp" size={14} /></span>
            <div><strong>{part.label} · {part.value}</strong><p>{part.detail}</p></div>
          </div>
        ))}
      </div>
      <div className="endgame-progress">
        <ProgressBar value={score} max={VICTORY_TARGET} tone={victory ? 'teal' : 'gold'} />
        <small>{score} de {VICTORY_TARGET} pontos para vencer</small>
      </div>
    </Modal>
  );
}

function Toasts() {
  const toasts = useGameStore((s) => s.toasts);
  const remove = useGameStore((s) => s.removeToast);
  if (!toasts.length) return null;
  const icons: Record<string, string> = { success: 'Check', error: 'AlertTriangle', info: 'Info', warning: 'AlertTriangle', operation: 'Store' };
  return (
    <div className="toast-stack" aria-live="polite">
      {toasts.map((toast) => (
        <div className={cx('toast', `toast--${toast.kind}`)} key={toast.id}>
          <span className="toast__icon"><Icon name={icons[toast.kind] ?? 'Info'} size={15} /></span>
          <div className="toast__body">
            <strong>{toast.title}</strong>
            {toast.message ? <p>{toast.message}</p> : null}
          </div>
          <button className="toast__close" onClick={() => remove(toast.id)} aria-label="Dispensar" type="button"><Icon name="X" size={12} /></button>
        </div>
      ))}
    </div>
  );
}
