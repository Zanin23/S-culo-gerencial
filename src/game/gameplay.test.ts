import { describe, expect, it } from 'vitest';
import { CITIES, citiesOf } from './atlas';
import { countryAccess, improveOperation, openOperation, startExpansion } from './commands';
import { SECTORS, SECTOR_ORDER } from './constants';
import { advanceDays } from './cycle';
import { computeEconomy } from './economy';
import { canOpenSector, operationCost, operationOutput, paybackMonths } from './operations';
import { playerPlaces } from './places';
import { scoreOf } from './progress';
import { createInitialState, migrateSave } from './state';
import { getCityPlan } from './cityPlan';

const lisbon = () => citiesOf('PRT').slice().sort((a, b) => b.pop - a.pop)[0];
const founded = () => createInitialState(42, 1, {
  cityId: lisbon().id,
  plotId: `${lisbon().id}-lote-01`,
  district: 'Centro',
});

describe('jogabilidade simples em tempo real', () => {
  it('catálogo começa pequeno, preserva setores antigos e desbloqueia aos poucos', () => {
    expect(SECTOR_ORDER).toHaveLength(15);
    expect(SECTOR_ORDER.slice(0, 3)).toEqual(['quiosque', 'cafe', 'varejo']);
    for (const old of ['fazenda', 'varejo', 'porto', 'industria', 'fabrica', 'financas'] as const) {
      expect(SECTORS[old]).toBeTruthy();
    }
    const state = founded();
    expect(canOpenSector(state, 'concordia', lisbon().id, 'quiosque', 0)).toBeNull();
    expect(canOpenSector(state, 'concordia', lisbon().id, 'restaurante', 0)).toContain('Libera depois de abrir 2 negócios');
    expect(canOpenSector(state, 'concordia', lisbon().id, 'shopping', 0)).toContain('Libera depois de abrir 8 negócios');
  });

  it('primeiro negócio lucra rápido e se paga em faixa sã', () => {
    const state = founded();
    const opened = openOperation(state, 'concordia', lisbon().id, 'quiosque');
    expect(opened.ok).toBe(true);
    const op = opened.state.operations[0];
    const out = operationOutput(opened.state, op);
    const cost = operationCost(lisbon(), 'quiosque', 1).creditos;
    expect(out.net).toBeGreaterThan(0);
    expect(paybackMonths(cost, out.net)).toBeGreaterThan(3);
    expect(paybackMonths(cost, out.net)).toBeLessThan(24);
  });

  it('melhorias de equipe/marketing/qualidade sobem o lucro e têm teto', () => {
    let state = openOperation(founded(), 'concordia', lisbon().id, 'cafe').state;
    state.factions.concordia.stocks.creditos += 10_000_000;
    const opId = state.operations[0].id;
    const before = operationOutput(state, state.operations[0]).net;
    for (const key of ['team', 'marketing', 'quality'] as const) {
      const result = improveOperation(state, 'concordia', opId, key);
      expect(result.ok).toBe(true);
      state = result.state;
    }
    expect(operationOutput(state, state.operations[0]).net).toBeGreaterThan(before);
    for (let i = 0; i < 2; i += 1) state = improveOperation(state, 'concordia', opId, 'team').state;
    expect(improveOperation(state, 'concordia', opId, 'team').ok).toBe(false);
  });

  it('tempo anda por dia, fecha o mês em 30 dias e evento não trava o relógio', () => {
    const state = founded();
    const cash = state.factions.concordia.stocks.creditos;
    const monthlyNet = computeEconomy(state, 'concordia').finance.net;
    const oneDay = advanceDays(state, 1);
    expect(oneDay.ok).toBe(true);
    expect(oneDay.state.cycle).toBe(1);
    expect(oneDay.state.day).toBe(1);
    expect(oneDay.state.factions.concordia.stocks.creditos).toBeCloseTo(cash + monthlyNet / 30, 0);

    const withEvent = founded();
    withEvent.pendingEventId = 'jazida';
    const month = advanceDays(withEvent, 30);
    expect(month.ok).toBe(true);
    expect(month.state.cycle).toBe(2);
    expect(month.state.day).toBe(0);
  });

  it('qualquer país neutro tem caminho claro: vizinho barato, distante direto mais caro', () => {
    const state = founded();
    state.factions.concordia.stocks.creditos = 100_000_000;
    const france = countryAccess(state, 'concordia', state.tiles.FRA);
    const brazil = countryAccess(state, 'concordia', state.tiles.BRA);
    const rival = countryAccess(state, 'concordia', state.tiles.ITA);
    expect(france.status).toBe('available');
    expect(france.months).toBe(1);
    expect(brazil.status).toBe('available');
    expect(brazil.months).toBe(2);
    expect(brazil.cost).toBeGreaterThan(france.cost);
    expect(brazil.reason).toContain('pode entrar direto');
    expect(rival.status).toBe('rival');
    expect(rival.reason).toContain('não comprar a licença');

    const started = startExpansion(state, 'concordia', 'BRA');
    expect(started.ok).toBe(true);
    const done = advanceDays(started.state, 60);
    expect(done.state.tiles.BRA.owner).toBe('concordia');
  });

  it('meus lugares lista sede e negócio fora da sede; cidade gerada não quebra', () => {
    let state = founded();
    const madrid = citiesOf('ESP').slice().sort((a, b) => b.pop - a.pop)[0];
    state = openOperation(state, 'concordia', madrid.id, 'cafe').state;
    const places = playerPlaces(state);
    expect(places[0].kind).toBe('sede');
    expect(places.some((place) => place.cityId === madrid.id && place.label.includes('Café'))).toBe(true);
    expect(getCityPlan(madrid.id, 0).plots.length).toBeGreaterThan(0);
  });

  it('fundação mundial troca a base sem ganhar Portugal/Espanha de graça', () => {
    const saoPaulo = CITIES.filter((city) => city.countryId === 'BRA').sort((a, b) => b.pop - a.pop)[0];
    const state = createInitialState(42, 1, {
      cityId: saoPaulo.id,
      plotId: `${saoPaulo.id}-lote-01`,
      district: 'Centro',
    });
    const owned = Object.values(state.tiles).filter((tile) => tile.owner === 'concordia');
    expect(state.tiles.BRA.owner).toBe('concordia');
    expect(state.tiles.PRT.owner).toBeNull();
    expect(state.tiles.ESP.owner).toBeNull();
    expect(owned).toHaveLength(2);
    expect(state.factions.concordia.capitalId).toBe('BRA');
    expect(state.tiles.ITA.isCapital).toBe(true);
    expect(state.tiles.GBR.isCapital).toBe(true);
    expect(state.tiles.TUR.isCapital).toBe(true);
    expect(scoreOf(state, 'concordia')).toBeGreaterThan(0);
  });

  it('migração v6 ganha dia e melhorias zeradas sem perder setor antigo', () => {
    const legacy = JSON.parse(JSON.stringify(founded())) as Record<string, unknown>;
    legacy.version = 6;
    delete legacy.day;
    legacy.operations = [{
      id: 'op-old', factionId: 'concordia', cityId: lisbon().id, countryId: 'PRT',
      sector: 'varejo', units: 1, build: 0, range: 0, openedCycle: 1,
    }];
    const migrated = migrateSave(legacy) as ReturnType<typeof founded>;
    expect(migrated.version).toBe(7);
    expect(migrated.day).toBe(0);
    expect(migrated.operations[0].sector).toBe('varejo');
    expect(migrated.operations[0].team).toBe(0);
    expect(migrated.operations[0].marketing).toBe(0);
    expect(migrated.operations[0].quality).toBe(0);
    expect(migrated.settings.showDigest).toBe(false);
  });
});
