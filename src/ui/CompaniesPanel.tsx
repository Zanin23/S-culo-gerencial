import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { cityById, citiesOf } from '../game/atlas';
import { SECTOR_ORDER, SECTORS } from '../game/constants';
import { techEffects } from '../game/economy';
import { tilesOfFaction } from '../game/map';
import {
  loadDetailCities,
  detailCitiesReady,
  subscribeDetailCities,
} from '../game/detailCities';
import {
  LOCAL_MARKET_UNITS,
  MAX_UNITS_PER_CITY,
  averageOperationShare,
  buildLevel,
  canOpenOperation,
  canOpenSector,
  cityMarketSize,
  operationCost,
  operationOutput,
  operationsOf,
  operationsSummary,
  paybackMonths,
  rangeLevel,
} from '../game/operations';
import { scoreOf } from '../game/progress';
import { playerPlaces } from '../game/places';
import { cityLabel } from '../game/names';
import type { SectorKey } from '../game/types';
import { useGameStore } from '../store/gameStore';
import { fmt, money, trendClass } from './format';
import { Icon } from './Icon';
import { Badge, Cost, ProgressBar, SectionHeader, cx } from './primitives';
import { ViewShell } from './ViewShell';

const MAX_CITIES = 26;

export function CompaniesPanel() {
  const game = useGameStore((s) => s.game)!;
  const openOperation = useGameStore((s) => s.openOperation);
  const upgradeOperation = useGameStore((s) => s.upgradeOperation);
  const closeOperation = useGameStore((s) => s.closeOperation);
  const setView = useGameStore((s) => s.setView);
  const viewCity = useGameStore((s) => s.viewCity);
  const playerId = game.playerFactionId;
  const player = game.factions[playerId];
  const tech = techEffects(player);
  const relevance = scoreOf(game, playerId);
  const tiles = useMemo(() => tilesOfFaction(game.tiles, playerId), [game.tiles, playerId]);
  const operations = useMemo(() => operationsOf(game, playerId), [game, playerId]);
  const summary = useMemo(
    () => operationsSummary(game, playerId, tech.operationsMult),
    [game, playerId, tech.operationsMult],
  );

  // O seletor de cidades usa o lote completo (5.759) assim que ele chega.
  const detailReady = useSyncExternalStore(subscribeDetailCities, detailCitiesReady, () => false);
  useEffect(() => { void loadDetailCities(); }, []);

  const [countryId, setCountryId] = useState(() => game.city?.countryId ?? tiles[0]?.id ?? '');
  const [sector, setSector] = useState<SectorKey>('quiosque');
  const cities = useMemo(() => {
    if (!countryId) return [];
    const ranked = citiesOf(countryId).slice().sort((a, b) => b.pop - a.pop);
    const pool = ranked.filter((city) => !operations.some((op) => op.cityId === city.id));
    const seatId = game.city?.countryId === countryId ? game.city.cityId : null;
    // A sede pode vir do lote detalhado (fora de `citiesOf`): entra sempre na lista.
    const seat = seatId
      ? pool.find((city) => city.id === seatId) ?? cityById(seatId)
      : undefined;
    const shortlist = pool.slice(0, MAX_CITIES);
    if (seat && !operations.some((op) => op.cityId === seat.id) && !shortlist.some((city) => city.id === seat.id)) {
      return [seat, ...shortlist.slice(0, MAX_CITIES - 1)];
    }
    return shortlist;
  }, [countryId, operations, detailReady, game.city]);
  const [cityId, setCityId] = useState('');
  useEffect(() => {
    if (!cities.some((city) => city.id === cityId)) setCityId(cities[0]?.id ?? '');
  }, [cities, cityId]);
  const city = cityById(cityId);
  const cost = city ? operationCost(city, sector, 1) : null;
  const blockReason = city
    ? canOpenOperation(game, playerId, city.id, relevance) ?? canOpenSector(game, playerId, city.id, sector, relevance) ?? (cost && player.stocks.creditos < cost.creditos ? `Faltam ${money(cost.creditos - player.stocks.creditos)} no caixa.` : null)
    : 'Escolha uma cidade.';
  const projected = city && !blockReason ? operationOutput(game, {
    id: 'preview',
    cityId: city.id,
    countryId: city.countryId,
    factionId: playerId,
    sector,
    units: 1,
    openedCycle: game.cycle,
  }, tech.operationsMult) : null;
  // A prévia não está em `game.operations`: soma a negócio nova à concorrência local.
  const rivalsUnits = game.operations.filter((op) => op.cityId === city?.id).reduce((sum, op) => sum + op.units, 0);
  const projectedShare = city ? 1 / (rivalsUnits + LOCAL_MARKET_UNITS + 1) : 0;

  // Rivalidade: quem mais opera na cidade escolhida.
  const rivals = useMemo(() => {
    if (!city) return [];
    const counts = new Map<string, number>();
    for (const op of game.operations) {
      if (op.cityId !== city.id) continue;
      counts.set(op.factionId, (counts.get(op.factionId) ?? 0) + op.units);
    }
    return [...counts.entries()]
      .filter(([id]) => id !== playerId)
      .map(([id, units]) => ({ id, units }));
  }, [city, game.operations, playerId]);

  const countries = new Set(operations.map((op) => op.countryId)).size;
  const marginPct = summary.revenue > 0 ? summary.net / summary.revenue : 0;

  return (
    <ViewShell
      eyebrow="Abrir negócio → lucrar todo mês → melhorar"
      title="Meus negócios"
      subtitle="Comece pequeno, veja o lucro entrar todo dia e abra negócios maiores conforme libera. Cada card mostra custo, lucro por mês e payback."
      icon="Building2"
      actions={<Badge tone="gold" icon="Coins">{money(summary.net, true)}/mês nos negócios</Badge>}
    >
      <div className="summary-grid summary-grid--4">
        <div className="summary-card">
          <span className="summary-card__label"><Icon name="Store" size={14} /> Negócios</span>
          <strong>{operations.length}</strong>
          <span className="summary-card__delta">{countries} {countries === 1 ? 'país' : 'países'} com negócio</span>
          <small>Um negócio por cidade. Amplie o tamanho dele em Melhorias.</small>
        </div>
        <div className="summary-card summary-card--gold">
          <span className="summary-card__label"><Icon name="TrendingUp" size={14} /> Receita</span>
          <strong>{money(summary.revenue)}</strong>
          <span className="summary-card__delta">por mês</span>
          <small>{money(summary.upkeep)} de manutenção, {money(summary.supply)} de insumos e {money(summary.operating)} de operação.</small>
        </div>
        <div className="summary-card">
          <span className="summary-card__label"><Icon name="Coins" size={14} /> Resultado</span>
          <strong className={cx(trendClass(summary.net))}>{money(summary.net, true)}</strong>
          <span className="summary-card__delta">margem de {Math.round(marginPct * 100)}%</span>
          <small>Sem contar salários e melhorias do país.</small>
        </div>
        <div className="summary-card">
          <span className="summary-card__label"><Icon name="Handshake" size={14} /> Participação</span>
          <strong>{Math.round(averageOperationShare(game, playerId) * 100)}%</strong>
          <span className="summary-card__delta">nos mercados ativos</span>
          <small>Rivais dividem o mercado; negócio maior pega fatia maior.</small>
        </div>
      </div>

      <div className="view-card">
        <SectionHeader eyebrow="Sede + negócios" title="Meus lugares" icon="MapPin" />
        <div className="places-list">
          {playerPlaces(game).map((place) => (
            <button key={place.id} type="button" className="place-card" onClick={() => viewCity(place.cityId, place.operationId ?? null)}>
              <Badge tone={place.kind === 'sede' ? 'gold' : 'teal'} icon={place.kind === 'sede' ? 'Landmark' : 'Store'}>{place.kind === 'sede' ? 'Sede' : 'Negócio'}</Badge>
              <strong>{place.label}</strong>
              <small>{place.detail} · {place.countryName}. Clique para ver a cidade.</small>
            </button>
          ))}
        </div>
      </div>

      <div className="view-card">
        <SectionHeader
          eyebrow="Seus negócios"
          title={operations.length ? 'Negócios abertos' : 'Nenhum negócio aberto ainda'}
          icon="Store"
          action={
            operations.length ? (
              <button className="text-button" type="button" onClick={() => setView('units')}>
                Melhorar negócios <Icon name="ChevronRight" size={13} />
              </button>
            ) : (
              <span className="muted tiny">Comece pelo carrinho ou café</span>
            )
          }
        />
        {operations.length ? (
          <div className="ops-grid">
            {operations.map((operation) => {
              const out = operationOutput(game, operation, tech.operationsMult);
              const host = cityById(operation.cityId);
              const country = game.tiles[operation.countryId];
              const meta = SECTORS[operation.sector];
              const upgradeCost = host ? operationCost(host, operation.sector, operation.units + 1) : null;
              return (
                <div className="ops-row" key={operation.id}>
                  <span className="ops-row__icon" style={{ color: meta.color }}>
                    <Icon name={meta.icon} size={17} />
                  </span>
                  <div className="ops-row__name">
                    <strong>{host?.name ?? operation.cityId}</strong>
                    <small>{meta.name} · {country?.name ?? operation.countryId} · {fmt(host?.pop ?? 0)} hab</small>
                    <small className="ops-row__build">
                      prédio {buildLevel(operation)}/3 · novidades {rangeLevel(operation)}/3
                    </small>
                  </div>
                  <div className="ops-row__share">
                    <span className="muted tiny">participação</span>
                    <strong>{Math.round(out.share * 100)}%</strong>
                    <ProgressBar value={out.share * 100} max={100} tone="teal" thin />
                  </div>
                  <div className="ops-row__money">
                    <span className="muted tiny">receita / custo</span>
                    <strong className="tone-teal">{money(out.revenue)}</strong>
                    <small>−{money(out.upkeep + out.supply + out.operating)}</small>
                  </div>
                  <div className="ops-row__level">
                    <span className="muted tiny">tamanho</span>
                    <strong>{operation.units} / {MAX_UNITS_PER_CITY}</strong>
                  </div>
                  <div className="ops-row__actions">
                    <button
                      className="button button--tiny"
                      type="button"
                      disabled={operation.units >= MAX_UNITS_PER_CITY || !host || !upgradeCost || player.stocks.creditos < upgradeCost.creditos}
                      title={upgradeCost ? `Ampliar tamanho por ${money(upgradeCost.creditos)}` : undefined}
                      onClick={() => upgradeOperation(operation.id)}
                    >
                      {operation.units >= MAX_UNITS_PER_CITY ? 'Máximo' : 'Ampliar'}
                    </button>
                    <button className="button button--tiny" type="button" onClick={() => host && viewCity(host.id, operation.id)}>Ver cidade</button>
                    <button className="button button--tiny" type="button" onClick={() => setView('units')}>Melhorar</button>
                    <button
                      className="button button--tiny button--ghost"
                      type="button"
                      onClick={() => closeOperation(operation.id)}
                    >
                      Vender
                    </button>
                  </div>
                  {operation.units < MAX_UNITS_PER_CITY && upgradeCost ? (
                    <span className="ops-row__cost muted tiny">
                      ampliar tamanho: <b>{money(upgradeCost.creditos)}</b> · lucro atual <b>{money(out.net, true)}/mês</b>
                    </span>
                  ) : null}
                </div>
              );
            })}
          </div>
        ) : (
          <p className="muted small">
Abra o primeiro negócio abaixo: carrinho de comida ou café na cidade da sede. É barato e já lucra todo dia.
          </p>
        )}
      </div>

      <div className="view-card">
        <SectionHeader eyebrow="Catálogo" title="Abrir novo negócio" icon="Plus" />
        <div className="ops-open">
          <label className="ops-field">
            <span className="eyebrow">País</span>
            <select value={countryId} onChange={(event) => setCountryId(event.target.value)}>
              {tiles.length ? tiles.map((tile) => (
                <option key={tile.id} value={tile.id}>{tile.name}</option>
              )) : <option value="">Nenhum país com licença</option>}
            </select>
          </label>
          <label className="ops-field">
            <span className="eyebrow">Cidade</span>
            <select value={cityId} onChange={(event) => setCityId(event.target.value)} disabled={!cities.length}>
              {cities.length ? cities.map((option) => (
                <option key={option.id} value={option.id}>
                  {cityLabel(option.name)} · {fmt(option.pop)} hab{game.city?.cityId === option.id ? ' · sede' : ''}
                </option>
              )) : <option value="">Nenhuma cidade livre nesta lista</option>}
            </select>
          </label>
          <div className="ops-field ops-field--wide">
            <span className="eyebrow">Tipo de negócio — do pequeno ao gigante</span>
            <div className="catalog-grid">
              {SECTOR_ORDER.map((key) => {
                const def = SECTORS[key];
                const locked = operations.length < def.unlockBusinesses || relevance < def.relevance;
                const preview = city ? operationOutput(game, { id:'preview', cityId:city.id, countryId:city.countryId, factionId:playerId, sector:key, units:1, openedCycle:game.cycle }, tech.operationsMult) : null;
                const cardCost = city ? operationCost(city, key, 1).creditos : def.cost;
                const payback = preview ? paybackMonths(cardCost, preview.net) : null;
                return (
                  <button key={key} type="button" className={cx('catalog-card', sector === key && 'is-active', locked && 'is-locked')} onClick={() => setSector(key)}>
                    <Icon name={def.icon} size={20} />
                    <strong>{def.name}</strong>
                    <small>{def.description}</small>
                    <small>Custa <b>{money(cardCost)}</b>{preview ? <> · lucra <b>{money(preview.net, true)}/mês</b>{payback ? <> · se paga em <b>{payback.toFixed(1).replace('.', ',')} meses</b></> : null}</> : null}</small>
                    {locked ? <small><Icon name="Lock" size={10} /> {operations.length < def.unlockBusinesses ? `Libera com ${def.unlockBusinesses} negócios abertos (você tem ${operations.length})` : `Precisa de ${def.relevance} pontos (você tem ${Math.round(relevance)})`}</small> : <small className="catalog-card__money">Liberado</small>}
                  </button>
                );
              })}
            </div>
          </div>
          <p className="ops-hint">
            {SECTORS[sector].description} Cidade maior = mercado maior, mas abrir custa mais.
          </p>
          {city ? (
            <div className="ops-preview">
              <span><Icon name="Map" size={13} /> Mercado da cidade: <strong>{money(cityMarketSize(city))}/mês</strong></span>
              <span><Icon name="Users" size={13} /> {fmt(city.pop)} habitantes</span>
              <span><Icon name="Store" size={13} /> sua fatia do mercado: <strong>{Math.round(projectedShare * 100)}%</strong></span>
              {rivals.length ? (
                <span className="tone-red"><Icon name="AlertTriangle" size={13} /> {rivals.length} companhia(s) já operam aqui</span>
              ) : (
                <span className="tone-teal"><Icon name="Check" size={13} /> sem rivais na cidade</span>
              )}
              {projected ? (
                <span><Icon name="Coins" size={13} /> lucro: <strong className="tone-teal">{money(projected.net, true)}</strong>/mês</span>
              ) : null}
              {projected && cost && projected.net > 0 ? (
                <span><Icon name="RotateCcw" size={13} /> se paga em <strong>~{(cost.creditos / projected.net).toFixed(1).replace('.', ',')} meses</strong></span>
              ) : null}
            </div>
          ) : null}
          {blockReason ? <p className="ops-block"><Icon name="Lock" size={13} /> {blockReason}</p> : null}
          <div className="ops-submit">
            <Cost cost={cost} stocks={player.stocks} />
            <button
              className="button button--primary"
              type="button"
              disabled={!city || !cost || Boolean(blockReason)}
              onClick={() => city && openOperation(city.id, sector)}
            >
              <Icon name="Plus" size={15} /> Abrir {SECTORS[sector].short}
            </button>
          </div>
        </div>
      </div>
    </ViewShell>
  );
}
