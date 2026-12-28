import { useMemo, useState } from 'react';
import { adminCapacityOfState, projectSlotsOf } from '../game/economy';
import { tilesOfFaction } from '../game/map';
import { countryAccess } from '../game/commands';
import { projectDaysLeft, projectProgress } from '../game/time';
import { useGameStore } from '../store/gameStore';
import { money } from './format';
import { Icon } from './Icon';
import { Badge, ProgressBar, SectionHeader } from './primitives';
import { ClaimCard } from './TerritoryPanel';
import { ViewShell } from './ViewShell';

export function ExpansionPanel() {
  const game = useGameStore((s) => s.game)!;
  const setView = useGameStore((s) => s.setView);
  const playerId = game.playerFactionId;
  const player = game.factions[playerId];
  const owned = tilesOfFaction(game.tiles, playerId);
  const capacity = adminCapacityOfState(game, playerId);
  const activeExpansions = game.projects.filter((p) => p.factionId === playerId && p.kind === 'expansao');
  const reserved = owned.length + activeExpansions.length;
  const [query, setQuery] = useState('');

  const targets = useMemo(() => Object.values(game.tiles)
    .filter((tile) => tile.owner === null)
    .filter((tile) => !query || tile.name.toLowerCase().includes(query.toLowerCase()) || tile.continent.toLowerCase().includes(query.toLowerCase()))
    .map((tile) => ({ tile, access: countryAccess(game, playerId, tile) }))
    .sort((a, b) => Number(b.access.adjacent) - Number(a.access.adjacent) || a.access.cost - b.access.cost || b.tile.pop - a.tile.pop)
    .slice(0, query ? 24 : 18), [game, playerId, query]);

  return (
    <ViewShell eyebrow="Crescer no mapa" title="Países novos" subtitle="Qualquer país neutro pode ser licenciado. Vizinho é mais barato e leva 1 mês; país distante entra direto, custa mais e leva 2 meses." icon="Target" actions={<Badge tone="teal" icon="Coins">{money(player.stocks.creditos)} em caixa</Badge>}>
      <div className="summary-grid summary-grid--4">
        <div className="summary-card summary-card--teal"><span className="summary-card__label"><Icon name="Map" size={14} /> Países que sua equipe cuida</span><strong>{reserved} <small>/ {capacity}</small></strong><ProgressBar value={reserved} max={capacity} tone={reserved >= capacity ? 'red' : 'teal'} thin /><small>{reserved >= capacity ? 'Construa Escritório Central para liberar mais' : `${capacity - reserved} vaga(s) livre(s)`}</small></div>
        <div className="summary-card"><span className="summary-card__label"><Icon name="Globe2" size={14} /> Países neutros</span><strong>{Object.values(game.tiles).filter((t) => t.owner === null).length}</strong><span className="summary-card__delta">todos clicáveis no mapa</span><small>Busque abaixo ou clique direto no país</small></div>
        <div className="summary-card"><span className="summary-card__label"><Icon name="Coins" size={14} /> Caixa</span><strong>{money(player.stocks.creditos)}</strong><span className="summary-card__delta">licença paga à vista</span><small>Custa mais conforme seu grupo cresce</small></div>
        <div className="summary-card"><span className="summary-card__label"><Icon name="Hammer" size={14} /> Obras e licenças</span><strong>{game.projects.filter((p) => p.factionId === playerId).length} <small>/ {projectSlotsOf(player)}</small></strong><small>{activeExpansions.length} licença(s) em preparação</small></div>
      </div>
      {reserved >= capacity ? <div className="warning-banner"><Icon name="AlertTriangle" size={18} /><div><strong>Sua equipe está no limite</strong><p>Construa Escritório Central num país seu para cuidar de mais países.</p></div><button className="button button--tiny button--gold" onClick={() => setView('construction')} type="button">Melhorar país</button></div> : null}
      {activeExpansions.length ? <section className="view-card"><SectionHeader eyebrow="Em preparação" title="Licenças a caminho" icon="Target" /><div className="project-grid">{activeExpansions.map((project) => <div className="project-card" key={project.id}><span className="project-card__icon"><Icon name="Target" size={17} /></span><div><strong>{project.label}</strong><ProgressBar value={projectProgress(game, project) * 100} max={100} tone="teal" thin /><small>Pronta em {projectDaysLeft(game, project)} dias</small></div></div>)}</div></section> : null}
      <section>
        <SectionHeader eyebrow="Escolha o país" title="Vizinhos primeiro, mundo depois" icon="Map" action={<input aria-label="Buscar país" placeholder="Buscar país ou continente…" value={query} onChange={(e) => setQuery(e.target.value)} style={{ padding: '8px 10px', borderRadius: 10 }} />} />
        <div className="claim-grid">{targets.map(({ tile }) => <ClaimCard key={tile.id} tile={tile} game={game} />)}</div>
      </section>
      <section className="view-card expansion-rules"><SectionHeader eyebrow="Regra simples" title="Como funciona" icon="Info" /><div className="rules-grid">
        <div><span>1</span><strong>Escolha</strong><p>Qualquer país neutro, vizinho ou do outro lado do mundo.</p></div>
        <div><span>2</span><strong>Pague</strong><p>Vizinho mais barato. Distante paga prêmio de entrada.</p></div>
        <div><span>3</span><strong>Espere</strong><p>1 mês vizinho, 2 meses distante. A barra mostra o progresso.</p></div>
        <div><span>4</span><strong>Abra negócios</strong><p>Depois da licença, abra negócios nas cidades daquele país.</p></div>
      </div></section>
    </ViewShell>
  );
}
