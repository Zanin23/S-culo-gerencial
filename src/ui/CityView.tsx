import { useMemo, useState } from 'react';
import { COUNTRY_BY_ID, cityById } from '../game/atlas';
import { getCityPlan } from '../game/cityPlan';
import { FACTIONS, HQ_STAGES, MAX_HQ_BUILD, SECTORS } from '../game/constants';
import { developmentOf, moneyOf, SALARY_PER_POP, TAX_PER_POP, territoryProduction } from '../game/economy';
import { HQ_DISTRICTS, seatBuildLevel } from '../game/hq';
import { cityLabel } from '../game/names';
import { playerPlaces } from '../game/places';
import { operationOutput } from '../game/operations';
import { techEffects } from '../game/economy';
import { useGameStore } from '../store/gameStore';
import { CityStage } from './city3d/CityStage';
import { fmt, money, trendClass } from './format';
import { Icon } from './Icon';
import { Badge, cx, ProgressBar, SectionHeader } from './primitives';

/** Pisos do corte da sede: o número visível mostra até onde a maquete está aberta. */
const FLOOR_LABELS: Array<[number, string]> = [
  [1, 'Térreo'],
  [2, 'Escritório'],
  [3, 'Reuniões'],
  [4, 'Direção'],
];

export function CityView() {
  const game = useGameStore((s) => s.game);
  const cityMode = useGameStore((s) => s.cityMode);
  const setCityMode = useGameStore((s) => s.setCityMode);
  const setView = useGameStore((s) => s.setView);
  const openSeat = useGameStore((s) => s.openSeat);
  const viewedCityId = useGameStore((s) => s.viewedCityId);
  const viewedOperationId = useGameStore((s) => s.viewedOperationId);
  const viewCity = useGameStore((s) => s.viewCity);
  const speed = useGameStore((s) => s.speed);
  const [tab, setTab] = useState<'gestao' | 'sede'>('gestao');
  const [floor, setFloor] = useState(1);

  const seat = game?.city ?? null;
  const viewedId = viewedCityId ?? seat?.cityId ?? null;
  const operation = game?.operations.find((op) => op.id === viewedOperationId)
    ?? game?.operations.find((op) => op.factionId === game.playerFactionId && op.cityId === viewedId)
    ?? null;
  const isSeatCity = Boolean(seat && viewedId === seat.cityId && !operation);
  const plan = useMemo(() => (viewedId ? getCityPlan(viewedId, 0) : null), [viewedId]);
  const plot = useMemo(() => {
    if (!plan) return null;
    if (isSeatCity && seat) return plan.plots.find((candidate) => candidate.id === seat.plotId) ?? plan.plots[0] ?? null;
    const seed = (operation?.id ?? viewedId ?? '').split('').reduce((sum, ch) => sum + ch.charCodeAt(0), 0);
    return plan.plots[seed % Math.max(1, plan.plots.length)] ?? null;
  }, [plan, seat, isSeatCity, operation, viewedId]);
  const city = viewedId ? cityById(viewedId) : null;
  const country = city ? COUNTRY_BY_ID[city.countryId] : null;
  const markerLabel = operation ? `${SECTORS[operation.sector].short.toUpperCase()} · ${cityLabel(city?.name).toUpperCase()}` : 'SEDE · CONCÓRDIA';
  const markerStage = operation ? Math.min(3, operation.units - 1 + (operation.build ?? 0)) : undefined;
  const hqLevel = game ? seatBuildLevel(game) : 0;
  const hqStage = HQ_STAGES[hqLevel];

  if (!game) return null;

  if (!seat || !plan || !city || !plot) {
    return (
      <div className="view-workspace">
        <div className="city-empty">
          <Icon name="Building2" size={28} />
          <h2>Nenhuma sede fundada</h2>
          <p>
            Escolha uma cidade real no mapa-múndi, veja o terreno e as ruas geradas e marque o lote da sua
            primeira construção. O distrito escolhido altera comércio, indústria ou defesa da capital.
          </p>
          <button type="button" className="button button--primary" onClick={() => openSeat('existing')}>
            <Icon name="Landmark" size={15} /> Escolher cidade-sede
          </button>
        </div>
      </div>
    );
  }

  const capital = game.tiles[city.countryId];
  const player = game.factions[game.playerFactionId];
  const production = capital ? territoryProduction(game, capital, player) : null;
  const dev = capital ? developmentOf(capital) : 0;
  const district = HQ_DISTRICTS[seat.district];
  const flow = production
    ? [
      { key: 'receita', label: 'Operação e edifícios', value: moneyOf(production.base) + moneyOf(production.nodes) + moneyOf(production.buildings), tone: 'teal' },
      { key: 'comercio', label: 'Rede comercial', value: production.commerceBase, tone: 'teal' },
      { key: 'vendas', label: 'Vendas urbanas', value: (capital?.pop ?? 0) * TAX_PER_POP, tone: 'teal' },
      { key: 'custos', label: 'Pessoal e manutenção', value: -(capital?.pop ?? 0) * SALARY_PER_POP - production.upkeep, tone: 'red' },
    ]
    : [];

  return (
    <div className="view-workspace city-view">
      <div className="city-layout">
        <section className="city-main">
          <CityStage
            cityId={city.id}
            mode={isSeatCity ? cityMode : 'overview'}
            plotId={plot.id}
            floor={floor}
            stage={markerStage ?? hqLevel}
            markerLabel={markerLabel}
            timeScale={speed === 0 ? 0 : speed === 1 ? 1 : speed === 2 ? 2.2 : 4}
            onEnterBuilding={() => setCityMode('interior')}
            onFail={() => setCityMode('overview')}
          >
            <div className="city-toolbar">
              <div className="segmented" role="tablist" aria-label="Câmera da cidade">
                <button
                  type="button"
                  className={cx(cityMode === 'overview' && 'is-active')}
                  onClick={() => setCityMode('overview')}
                  role="tab"
                  aria-selected={cityMode === 'overview'}
                >
                  <Icon name="Map" size={13} /> Cidade
                </button>
                <button
                  type="button"
                  className={cx(cityMode === 'building' && 'is-active')}
                  onClick={() => setCityMode('building')}
                  role="tab"
                  aria-selected={cityMode === 'building'}
                >
                  <Icon name="Building2" size={13} /> {isSeatCity ? 'Sede' : 'Negócio'}
                </button>
                <button
                  type="button"
                  className={cx(cityMode === 'interior' && 'is-active')}
                  onClick={() => setCityMode('interior')}
                  role="tab"
                  aria-selected={cityMode === 'interior'}
                >
                  <Icon name="DoorOpen" size={13} /> Interior
                </button>
              </div>
              <button type="button" className="button button--quiet button--small" onClick={() => setView('map')}>
                <Icon name="Globe2" size={13} /> Mapa-múndi
              </button>
            </div>

            <div className="city-caption">
              <strong>{cityLabel(city.name)}</strong>
              <span>{country?.name} · {country?.continent} · {fmt(city.pop)} hab.</span>
              <div className="city-caption__meta">
                <span>{operation ? SECTORS[operation.sector].name : `Distrito ${seat.district}`}</span>
                <span>{isSeatCity ? 'Sua sede' : operation ? 'Seu negócio nesta cidade' : 'Cidade do seu grupo'}</span>
                <span><b>{fmt(plan.stats.blocks)}</b> quadras</span>
                <span>
                  <b>{cityMode === 'building' ? `${floor} pisos` : cityMode === 'interior' ? 'interior' : 'visão geral'}</b>
                </span>
              </div>
            </div>

            {isSeatCity && cityMode === 'building' && (
              <div className="city-floors" role="group" aria-label="Pisos no corte da sede">
                <span className="city-floors__label">Pisos</span>
                {FLOOR_LABELS.map(([level, label]) => (
                  <button
                    key={level}
                    type="button"
                    className={cx('city-floors__button', floor === level && 'is-active')}
                    aria-pressed={floor === level}
                    title={`${label} — até ${level} ${level === 1 ? 'piso' : 'pisos'} visíveis`}
                    onClick={() => setFloor(level)}
                  >
                    {level}
                  </button>
                ))}
              </div>
            )}

            {isSeatCity && cityMode === 'interior' && (
              <div className="city-inside">
                <div>
                  <strong>Sala de comando</strong>
                  <span>Vista real para os prédios vizinhos através das janelas.</span>
                </div>
                <button type="button" className="button button--ghost button--small" onClick={() => setCityMode('building')}>
                  <Icon name="ChevronLeft" size={13} /> Voltar à fachada
                </button>
              </div>
            )}
          </CityStage>
        </section>

        <aside className="city-side">
          <header className="city-side__head">
            <div>
              <div className="eyebrow">{operation ? `${SECTORS[operation.sector].name} · seu negócio` : 'Sede do grupo'}</div>
              <h2>{cityLabel(city.name)}</h2>
              <span>{country?.name} · {operation ? `lucra ${money(operationOutput(game, operation, techEffects(game.factions[game.playerFactionId]).operationsMult).net, true)}/mês` : `sede desde o mês ${seat.foundedCycle}`}</span>
            </div>
            <span className="crest" style={{ borderColor: FACTIONS.concordia.color, color: FACTIONS.concordia.color }}>
              {FACTIONS.concordia.short.slice(0, 1)}
            </span>
          </header>

          <div className="context-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'gestao'}
              className={cx('context-tab', tab === 'gestao' && 'is-active')}
              onClick={() => setTab('gestao')}
            >
              Gestão
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'sede'}
              className={cx('context-tab', tab === 'sede' && 'is-active')}
              onClick={() => setTab('sede')}
            >
              Sede
            </button>
          </div>

          <div className="places-list" style={{ padding: '10px 14px 0' }}>
            {playerPlaces(game).map((place) => (
              <button key={place.id} type="button" className="place-card" onClick={() => viewCity(place.cityId, place.operationId ?? null)}>
                <Badge tone={place.kind === 'sede' ? 'gold' : 'teal'} icon={place.kind === 'sede' ? 'Landmark' : 'Store'}>{place.kind === 'sede' ? 'Sede' : 'Negócio'}</Badge>
                <strong>{place.label}</strong>
                <small>{place.countryName} · clique para ver esta cidade</small>
              </button>
            ))}
          </div>
          <div className="city-side__scroll">
            {tab === 'gestao' ? (
              <>
                <div className="city-kpis">
                  <div>
                    <span>Desenvolvimento</span>
                    <strong>{dev}</strong>
                    <ProgressBar value={dev} max={90} tone="teal" thin />
                  </div>
                  <div>
                    <span>População</span>
                    <strong>{fmt(capital?.pop ?? 0)}</strong>
                    <small>nível da cidade/país</small>
                  </div>
                  <div>
                    <span>Distrito</span>
                    <strong>{seat.district}</strong>
                    <small>{district.label}</small>
                  </div>
                </div>

                <section>
                  <SectionHeader eyebrow="Dinheiro local" title="Entradas e custos do país" icon="Factory" />
                  <div className="city-flow">
                    {flow.map((entry) => (
                      <div className="city-flow__row" key={entry.key}>
                        <span className="city-flow__icon" style={{ color: entry.tone === 'red' ? '#e39a80' : 'var(--gold)' }}>
                          <Icon name={entry.tone === 'red' ? 'ArrowDownRight' : 'ArrowUpRight'} size={16} />
                        </span>
                        <span>{entry.label}</span>
                        <b className={trendClass(entry.value)}>{money(entry.value, true)}</b>
                      </div>
                    ))}
                    {!flow.length && <p className="city-side__muted">Sem movimento registrado.</p>}
                  </div>
                </section>

                <section>
                  <SectionHeader eyebrow="Melhorias do país" title="O que já existe aqui" icon="Landmark" />
                  <div className="city-buildings">
                    {capital
                      ? (Object.entries(capital.buildings) as Array<[keyof typeof capital.buildings, number]>)
                        .filter(([, level]) => level > 0)
                        .sort((a, b) => b[1] - a[1])
                        .map(([key, level]) => (
                          <span key={key} className="city-building-chip">
                            {key}<b>{level}</b>
                          </span>
                        ))
                      : null}
                  </div>
                  <button type="button" className="button button--ghost button--block" onClick={() => setView('construction')}>
                    <Icon name="Hammer" size={14} /> Melhorar este país
                  </button>
                </section>
              </>
            ) : (
              <>
                <section>
                  <SectionHeader
                    eyebrow="Construção da sede"
                    title={hqStage.name}
                    icon="Blocks"
                    action={<Badge tone="gold" icon="Building2">{hqStage.floors} pisos</Badge>}
                  />
                  <p className="city-side__text">{hqStage.description}</p>
                  <ProgressBar value={hqLevel} max={MAX_HQ_BUILD} tone="gold" thin />
                  <div className="seat-facts">
                    <span><b>+{Math.round(hqStage.commerce * 100)}%</b> comércio local</span>
                    <span><b>{HQ_STAGES.slice(0, hqLevel + 1).reduce((sum, item) => sum + item.admin, 0)}</b> vagas extras</span>
                  </div>
                  <button type="button" className="button button--gold button--block" onClick={() => setView('units')}>
                    <Icon name="Blocks" size={14} /> Melhorar a sede
                  </button>
                </section>

                <section>
                  <SectionHeader eyebrow="Lote escolhido" title={seat.plotId} icon="Building2" />
                  <p className="city-side__text">{district.description}</p>
                  <ul className="seat-choice__effects">
                    <li className={district.commerce >= 0 ? 'is-pos' : 'is-neg'}>
                      {district.commerce >= 0 ? '+' : ''}{Math.round(district.commerce * 100)}% comércio
                    </li>
                    <li className={district.production > 0 ? 'is-pos' : 'is-neg'}>
                      {district.production >= 0 ? '+' : ''}{Math.round(district.production * 100)}% indústria e extração
                    </li>
                    <li className={district.defense >= 0 ? 'is-pos' : 'is-neg'}>
                      {district.defense >= 0 ? '+' : ''}{Math.round(district.defense * 100)}% defesa
                    </li>
                  </ul>
                </section>

                <section>
                  <SectionHeader eyebrow="Malha urbana" title="Dados da cidade" icon="Route" />
                  <div className="seat-facts seat-facts--stack">
                    <span><b>{fmt(plan.stats.roadKm)}</b> km de vias</span>
                    <span><b>{plan.stats.blocks}</b> quadras</span>
                    <span><b>{plan.stats.buildings}</b> edifícios</span>
                    <span><b>{Math.round(plan.stats.waterRatio * 100)}%</b> de água</span>
                    <span><b>{Math.round(plan.stats.parkArea / 10000)}</b> ha de áreas verdes</span>
                    <span><b>{Math.round(plan.stats.tallest)} m</b> edifício mais alto</span>
                  </div>
                </section>

                <section>
                  <SectionHeader eyebrow="Câmera" title="Ver de perto" icon="Eye" />
                  <div className="city-camera">
                    <button type="button" className="button button--ghost" onClick={() => setCityMode('building')}>
                      <Icon name="Building2" size={14} /> Abrir o corte da sede
                    </button>
                    <button type="button" className="button button--ghost" onClick={() => setCityMode('interior')}>
                      <Icon name="DoorOpen" size={14} /> Entrar no prédio
                    </button>
                  </div>
                </section>
              </>
            )}
          </div>

          <footer className="city-side__foot">
            <Badge tone="teal" icon="Map">{fmt(Object.keys(game.tiles).length)} países</Badge>
            <span className="city-side__muted">Clique num lugar acima para trocar de cidade.</span>
          </footer>
        </aside>
      </div>
    </div>
  );
}

export function MiniCityBadge({ cityId }: { cityId: string }) {
  const city = cityById(cityId);
  return <span className="mini-city">{cityLabel(city?.name)}</span>;
}
