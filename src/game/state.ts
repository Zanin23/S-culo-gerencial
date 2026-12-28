import {
  EMPTY_FLOW,
  EMPTY_STOCKS,
  FACTIONS,
  GAME,
  MARKET_BASE,
  STARTING_STOCKS,
} from './constants';
import { CITY_BY_ID, COUNTRY_BY_ID, cityById } from './atlas';
import { EMPTY_RELATION, RELATION_SEED, relationKey } from './diplomacy';
import { createTiles, neighborsOf, START_SEATS } from './map';
import { Rng } from './rng';
import { AI_START_CASH, LEGACY_MONEY_SCALE } from './money';
import { scoreOf } from './progress';
import type {
  CycleSnapshot,
  Faction,
  FactionId,
  GameState,
  LogEntry,
  LogKind,
  Relation,
  Stocks,
} from './types';


export const SAVE_KEY = 'management-century.save.v7';
/** Chaves de versões anteriores do jogo: lidas uma vez e migradas. */
export const LEGACY_SAVE_KEYS = ['management-century.save.v6', 'management-century.save.v5', 'management-century.save.v4', 'management-century.save.v3', 'management-century.save.v2', 'tessera.save.v2'];
export const SAVE_VERSION = GAME.saveVersion;

const AI_START: Stocks = {
  creditos: AI_START_CASH,
  alimentos: 90,
  energia: 46,
  materias: 92,
  bens: 20,
  influencia: 26,
  conhecimento: 7,
};

function newFaction(id: FactionId, capitalId: string, stocks: Stocks): Faction {
  return {
    id,
    stocks: { ...stocks },
    techs: [],
    capitalId,
    lastFlow: EMPTY_FLOW(),
    lastProduction: EMPTY_FLOW(),
    lastConsumption: EMPTY_FLOW(),
    shortages: [],
    debts: [],
    eliminated: false,
    deficitCycles: 0,
    lastGiftCycle: -10,
  };
}

export function clone<T>(value: T): T {
  return structuredClone(value);
}

export function logEntry(state: GameState, kind: LogKind, text: string, factionId?: FactionId): void {
  const entry: LogEntry = {
    id: `log_${++state.nextId}`,
    cycle: state.cycle,
    kind,
    text,
    factionId,
  };
  state.log.unshift(entry);
  if (state.log.length > 140) state.log.length = 140;
}

export function snapshot(state: GameState): CycleSnapshot {
  const faction = state.factions[state.playerFactionId];
  const tiles = Object.values(state.tiles).filter((t) => t.owner === state.playerFactionId);
  return {
    cycle: state.cycle,
    stocks: { ...faction.stocks },
    production: { ...faction.lastProduction },
    net: { ...faction.lastFlow },
    tiles: tiles.length,
    pop: Math.round(tiles.reduce((sum, t) => sum + t.pop, 0)),
    score: scoreOf(state, state.playerFactionId),
  };
}

/** Cidades onde o Grupo Concórdia pode fundar a sede (Portugal e Espanha). */
export const SEAT_CITIES = ['c1044', 'c1146', 'c1039', 'c746', 'c830', 'c225', 'c224', 'c205', 'c65', 'c223', 'c669'];

export interface SeatChoice {
  cityId: string;
  plotId: string;
  district: 'Centro' | 'Expansão' | 'Periferia';
}

export function seatCitiesIn(countryIds: string[]): string[] {
  return SEAT_CITIES.filter((id) => {
    const city = CITY_BY_ID[id];
    return city ? countryIds.includes(city.countryId) : false;
  });
}

export function createInitialState(seed = Date.now() % 1000000, now = Date.now(), seat?: SeatChoice): GameState {
  const rng = new Rng(seed);
  const tiles = createTiles(rng);

  const factions: Record<FactionId, Faction> = {
    concordia: newFaction('concordia', START_SEATS.concordia.capital, { ...STARTING_STOCKS }),
    aurelia: newFaction('aurelia', START_SEATS.aurelia.capital, { ...AI_START }),
    kestrel: newFaction('kestrel', START_SEATS.kestrel.capital, { ...AI_START }),
    vantor: newFaction('vantor', START_SEATS.vantor.capital, { ...AI_START }),
  };

  const diplomacy: Record<string, Relation> = {};
  for (const [key, value] of Object.entries(RELATION_SEED)) {
    diplomacy[key] = { ...EMPTY_RELATION(), relation: value, since: 0 };
  }

  const prices = { ...MARKET_BASE };
  for (const key of Object.keys(prices) as Array<keyof typeof prices>) {
    prices[key] = Math.round(prices[key] * rng.between(0.92, 1.08) * 100) / 100;
  }

  const state: GameState = {
    version: SAVE_VERSION,
    seed,
    rngState: rng.state,
    cycle: 1,
    day: 0,
    phase: 'playing',
    playerFactionId: 'concordia',
    createdAt: now,
    factions,
    tiles,
    diplomacy,
    market: { prices, previous: { ...prices } },
    projects: [],
    offers: [],
    modifiers: [],
    log: [],
    history: [],
    pendingEventId: null,
    usedEvents: [],
    lastReport: null,
    victoryCycle: null,
    operations: [],
    tutorial: { seenIntro: false, step: 0, done: false },
    settings: { showDigest: false },
    city: null,
    nextId: 1,
  };

  if (seat) {
    const city = cityById(seat.cityId);
    if (city) {
      const host = state.tiles[city.countryId];
      if (host && host.owner !== 'concordia') {
        // Fundação mundial: trocar a base inicial pelo país escolhido, sem
        // ganhar países de graça. O vizinho neutro mais simples vira o
        // segundo mercado, como Portugal+Espanha no começo padrão.
        for (const tile of Object.values(state.tiles)) {
          if (tile.owner === 'concordia') { tile.owner = null; tile.isCapital = false; }
        }
        host.owner = 'concordia';
        host.buildings = { fazenda:1, extratora:0, usina:0, industria:0, entreposto:1, administrativo:2, pesquisa:0, defesa:1, logistica:1 };
        const second = neighborsOf(host, state.tiles)
          .filter((tile) => tile.owner === null)
          .sort((a, b) => a.strategic - b.strategic || a.pop - b.pop)[0];
        if (second) {
          second.owner = 'concordia';
          second.buildings = { fazenda:2, extratora:0, usina:0, industria:0, entreposto:0, administrativo:1, pesquisa:0, defesa:1, logistica:1 };
        }
      }
      state.city = {
        build: 0,
        cityId: city.id,
        cityName: city.name,
        countryId: city.countryId,
        plotId: seat.plotId,
        district: seat.district,
        lat: city.lat,
        lon: city.lon,
        foundedCycle: 1,
      };
      if (host) {
        for (const tile of Object.values(state.tiles)) tile.isCapital = tile.id === host.id && tile.owner === 'concordia' ? true : tile.isCapital && tile.owner !== 'concordia';
        host.isCapital = true;
        state.factions.concordia.capitalId = host.id;
      }
    }
  }

  state.history.push(snapshot(state));
  const seatLabel = state.city ? `${state.city.cityName} (${COUNTRY_BY_ID[state.city.countryId]?.name ?? state.city.countryId})` : 'Lisboa';
  logEntry(state, 'sistema', `A diretoria de Concórdia assume a sede em ${seatLabel}.`);
  logEntry(state, 'sistema', 'Quatro grupos disputam o mercado global. O tempo já está correndo.');
  logEntry(state, 'economia', 'Abra seu primeiro negócio pequeno e veja o caixa subir todo dia.');
  return state;
}

export function relationBetween(state: GameState, a: FactionId, b: FactionId): Relation {
  return state.diplomacy[relationKey(a, b)] ?? EMPTY_RELATION();
}

// ── Persistence ─────────────────────────────────────────────────────────────

export interface LoadResult {
  state: GameState | null;
  error: string | null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Structural validation. A save is only trusted when the essentials are present
 *  and coherent; anything else is rejected rather than silently repaired. */
/**
 * Atualiza saves antigos para o formato atual. A v4 transforma a economia em
 * caixa único (o dinheiro paga insumos), troca filiais por negócios de negócio
 * e aposenta os recursos de Estado. A v5 adiciona as expansões de construção,
 * de ramo de negócio e da sede: as negócios antigas passam a valer como o
 * degrau inicial. A v6 reescala a economia para reais de mercado: caixa, custos
 * contratados, preços e histórico são multiplicados por `LEGACY_MONEY_SCALE`.
 * Nenhuma país, obra ou tecnologia se perde.
 */
export function migrateSave(input: unknown): unknown {
  if (!isRecord(input)) return input;
  const version = typeof input.version === 'number' ? input.version : 0;
  if (version >= SAVE_VERSION) return input;
  const next = JSON.parse(JSON.stringify(input)) as Record<string, unknown>;
  next.version = SAVE_VERSION;
  if (typeof next.day !== 'number') next.day = 0;
  if (isRecord(next.settings)) next.settings.showDigest = false;
  if (!Array.isArray(next.operations)) next.operations = [];
  next.operations = (next.operations as unknown[]).filter(isRecord).map((op) => {
    const units = typeof op.units === 'number' ? op.units : typeof op.level === 'number' ? op.level : 1;
    const sector = op.sector === 'logistica' ? 'porto' : op.sector;
    const build = typeof op.build === 'number' ? op.build : 0;
    const range = typeof op.range === 'number' ? op.range : 0;
    return {
      ...op,
      sector,
      units: Math.max(1, Math.min(3, Math.round(units))),
      build: Math.max(0, Math.min(3, Math.round(build))),
      range: Math.max(0, Math.min(3, Math.round(range))),
      team: Math.max(0, Math.min(3, Math.round(typeof op.team === 'number' ? op.team : 0))),
      marketing: Math.max(0, Math.min(3, Math.round(typeof op.marketing === 'number' ? op.marketing : 0))),
      quality: Math.max(0, Math.min(3, Math.round(typeof op.quality === 'number' ? op.quality : 0))),
      level: undefined,
    };
  });
  if (isRecord(next.city)) {
    const build = typeof next.city.build === 'number' ? next.city.build : 0;
    next.city.build = Math.max(0, Math.min(3, Math.round(build)));
  }
  if (isRecord(next.factions)) {
    for (const faction of Object.values(next.factions)) {
      if (!isRecord(faction)) continue;
      if (isRecord(faction.stocks)) {
        for (const key of Object.keys(faction.stocks)) {
          if (key !== 'creditos') faction.stocks[key] = 0;
        }
      }
    }
  }
  if (isRecord(next.factions)) {
    for (const faction of Object.values(next.factions)) {
      if (!isRecord(faction)) continue;
      delete faction.military;
      delete faction.warExhaustion;
      if (typeof faction.deficitCycles !== 'number') faction.deficitCycles = 0;
    }
  }
  if (isRecord(next.diplomacy)) {
    for (const relation of Object.values(next.diplomacy)) {
      if (isRecord(relation)) delete relation.war;
    }
  }
  if (Array.isArray(next.projects)) {
    next.projects = next.projects.filter((project) => !isRecord(project) || project.kind !== 'operacao');
  }
  if (Array.isArray(next.offers)) {
    next.offers = next.offers.filter((offer) => !isRecord(offer) || offer.kind !== 'peace');
  }
  // v6: a economia passou a ser expressa em reais na escala de uma companhia
  // de porte médio. Campanhas antigas têm caixa, custos e preços de mercado
  // convertidos para preservar o poder de compra conquistado.
  if (version < 6) scaleLegacyMoney(next);
  delete next.lastBattle;
  if (isRecord(next.lastReport)) delete next.lastReport.battles;
  if (Array.isArray(next.log)) {
    for (const entry of next.log) {
      if (isRecord(entry) && entry.kind === 'militar') entry.kind = 'operacoes';
    }
  }
  return next;
}

/**
 * Converte os valores monetários de uma campanha anterior à escala em reais.
 * Aplica o fator apenas ao que é dinheiro: caixa das companhias, custos já
 * contratados, histórico e preços de mercado.
 */
function scaleLegacyMoney(next: Record<string, unknown>): void {
  const factor = LEGACY_MONEY_SCALE;
  if (isRecord(next.factions)) {
    for (const faction of Object.values(next.factions)) {
      if (!isRecord(faction) || !isRecord(faction.stocks)) continue;
      if (typeof faction.stocks.creditos === 'number') {
        faction.stocks.creditos = Math.round(faction.stocks.creditos * factor);
      }
    }
  }
  if (Array.isArray(next.projects)) {
    for (const project of next.projects) {
      if (!isRecord(project) || !isRecord(project.cost)) continue;
      if (typeof project.cost.creditos === 'number') {
        project.cost.creditos = Math.round(project.cost.creditos * factor);
      }
    }
  }
  if (isRecord(next.market) && isRecord(next.market.prices)) {
    for (const key of Object.keys(next.market.prices)) {
      const price = next.market.prices[key];
      if (typeof price === 'number') next.market.prices[key] = Math.round(price * factor);
    }
    if (isRecord(next.market.previous)) {
      for (const key of Object.keys(next.market.previous)) {
        const price = next.market.previous[key];
        if (typeof price === 'number') next.market.previous[key] = Math.round(price * factor);
      }
    }
  }
  if (Array.isArray(next.history)) {
    for (const point of next.history) {
      if (!isRecord(point)) continue;
      if (isRecord(point.stocks) && typeof point.stocks.creditos === 'number') {
        point.stocks.creditos = Math.round(point.stocks.creditos * factor);
      }
      if (isRecord(point.net) && typeof point.net.creditos === 'number') {
        point.net.creditos = Math.round(point.net.creditos * factor);
      }
      if (isRecord(point.production) && typeof point.production.creditos === 'number') {
        point.production.creditos = Math.round(point.production.creditos * factor);
      }
    }
  }
  if (isRecord(next.lastReport)) {
    for (const key of ['income', 'expenses', 'cash']) {
      const value = next.lastReport[key];
      if (typeof value === 'number') next.lastReport[key] = Math.round(value * factor);
    }
    for (const key of ['deltas', 'production', 'consumption']) {
      const flow = next.lastReport[key];
      if (isRecord(flow) && typeof flow.creditos === 'number') {
        flow.creditos = Math.round(flow.creditos * factor);
      }
    }
  }
}

export function validateState(input: unknown): LoadResult {
  const raw = migrateSave(input);
  if (!isRecord(raw)) return { state: null, error: 'O arquivo não contém um mundo válido.' };
  if (raw.version !== SAVE_VERSION) {
    return { state: null, error: 'Versão de save incompatível com esta build.' };
  }
  if (typeof raw.cycle !== 'number' || raw.cycle < 1 || !Number.isFinite(raw.cycle)) {
    return { state: null, error: 'A data registrada é inválida.' };
  }
  if (!isRecord(raw.factions) || !isRecord(raw.tiles)) {
    return { state: null, error: 'Grupos ou países ausentes.' };
  }
  const playerId = raw.playerFactionId;
  if (typeof playerId !== 'string' || !(playerId in raw.factions)) {
    return { state: null, error: 'Facção do jogador não encontrada.' };
  }
  const factions = raw.factions as Record<string, Faction>;
  for (const id of Object.keys(FACTIONS)) {
    const faction = factions[id];
    if (!faction || !isRecord(faction.stocks) || !Array.isArray(faction.techs)) {
      return { state: null, error: `Dados da facção ${id} estão corrompidos.` };
    }
    if (!Number.isFinite(faction.stocks.creditos) || faction.stocks.creditos < 0) {
      return { state: null, error: 'Tesouro inválido: os créditos não podem ser negativos.' };
    }
    if (!raw.tiles[faction.capitalId]) {
      return { state: null, error: `Capital da facção ${id} não existe no mapa.` };
    }
  }
  const tiles = raw.tiles as Record<string, { owner?: string | null; pop?: number; buildings?: unknown }>;
  const owned = Object.values(tiles).filter((t) => t.owner);
  for (const tile of owned) {
    if (typeof tile.owner !== 'string' || !(tile.owner in raw.factions)) {
      return { state: null, error: 'Há países com dono desconhecido.' };
    }
  }
  if (!isRecord(raw.diplomacy) || !isRecord(raw.market) || !Array.isArray(raw.projects)) {
    return { state: null, error: 'Registros diplomáticos ou de mercado ausentes.' };
  }
  if (!Array.isArray(raw.history) || !Array.isArray(raw.log)) {
    return { state: null, error: 'Histórico do mundo ausente.' };
  }
  if (!isRecord(raw.tutorial) || typeof raw.nextId !== 'number') {
    return { state: null, error: 'Estado de interface incompleto.' };
  }
  if (!Array.isArray(raw.operations)) {
    return { state: null, error: 'Registro de operações ausente.' };
  }

  const state = raw as unknown as GameState;
  if (!state.pendingEventId) state.pendingEventId = null;
  if (!state.lastReport) state.lastReport = null;
  if (!Array.isArray(state.usedEvents)) state.usedEvents = [];
  if (!Array.isArray(state.modifiers)) state.modifiers = [];
  if (!Array.isArray(state.offers)) state.offers = [];
  if (!state.settings) state.settings = { showDigest: false };
  if (typeof state.day !== 'number') state.day = 0;
  return { state, error: null };
}

export function saveState(state: GameState, storage: Storage | null = typeof localStorage !== 'undefined' ? localStorage : null): boolean {
  if (!storage) return false;
  try {
    storage.setItem(SAVE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function loadState(storage: Storage | null = typeof localStorage !== 'undefined' ? localStorage : null): LoadResult {
  if (!storage) return { state: null, error: 'Armazenamento local indisponível.' };
  let text: string | null = null;
  let legacyKey: string | null = null;
  try {
    text = storage.getItem(SAVE_KEY);
    if (!text) {
      // Campanhas salvas antes da troca de nome continuam abrindo.
      for (const key of LEGACY_SAVE_KEYS) {
        const previous = storage.getItem(key);
        if (previous) {
          text = previous;
          legacyKey = key;
          break;
        }
      }
    }
  } catch {
    return { state: null, error: 'Não foi possível ler o armazenamento local.' };
  }
  if (!text) return { state: null, error: null };
  try {
    const result = validateState(JSON.parse(text));
    if (result.state && legacyKey) {
      // Migra para a chave nova e libera a antiga.
      try {
        storage.setItem(SAVE_KEY, text);
        storage.removeItem(legacyKey);
      } catch {
        // Se o storage estiver cheio, a campanha segue legível na chave antiga.
      }
    }
    return result;
  } catch {
    return { state: null, error: 'O save está ilegível e não pôde ser carregado.' };
  }
}

export function clearSave(storage: Storage | null = typeof localStorage !== 'undefined' ? localStorage : null): void {
  try {
    storage?.removeItem(SAVE_KEY);
    for (const key of LEGACY_SAVE_KEYS) storage?.removeItem(key);
  } catch {
    // Storage may be blocked; nothing else to do.
  }
}

export function exportSave(state: GameState): string {
  return JSON.stringify(state, null, 2);
}

export function importSave(text: string): LoadResult {
  try {
    return validateState(JSON.parse(text));
  } catch {
    return { state: null, error: 'O conteúdo colado não é um JSON válido.' };
  }
}

export function emptyStocks(): Stocks {
  return EMPTY_STOCKS();
}
