import { create } from 'zustand';
import { createInitialState, exportSave, importSave, loadState, saveState } from '../game/state';
import { advanceDays } from '../game/cycle';
import { chooseEvent } from '../game/events';
import { FACTIONS } from '../game/constants';
import { CITY_BY_ID, PROVINCE_BY_ID, cityById } from '../game/atlas';
import { cityLabel } from '../game/names';
import { scoreOf } from '../game/progress';
import type { CommandResult, CycleReport, FactionId, GameState, ImprovementKey, ResourceKey, SectorKey, TechId, BuildingKey } from '../game/types';
import {
  closeOperation,
  expandOperation,
  expandSeat,
  expandUnitBuild,
  expandUnitBusiness,
  openOperation,
  proposeTreaty,
  respondToOffer,
  sendGift,
  startConstruction,
  startExpansion,
  startResearch,
  foundSeat as foundSeatCommand,
  improveOperation,
} from '../game/commands';

export type ViewKey =
  | 'map'
  | 'city'
  | 'units'
  | 'economy'
  | 'construction'
  | 'tech'
  | 'expansion'
  | 'diplomacy'
  | 'companies'
  | 'objectives'
  | 'chronicle'
  | 'settings';

export type ToastKind = 'success' | 'error' | 'info' | 'warning' | 'operation';

export interface Toast {
  id: number;
  kind: ToastKind;
  title: string;
  message?: string;
}

export interface ConfirmConfig {
  title: string;
  body: string;
  confirmLabel: string;
  tone?: 'danger' | 'primary';
  onConfirm: () => void;
}

export type Screen = 'menu' | 'seat' | 'game';

export interface SeatDraft {
  cityId: string;
  plotId: string | null;
  district: 'Centro' | 'Expansão' | 'Periferia' | null;
}
export type GameSpeed = 0 | 1 | 2 | 3;
export const SPEED_DAYS_PER_SECOND: Record<GameSpeed, number> = { 0: 0, 1: 1, 2: 3, 3: 10 };
let toastId = 1;

interface GameStore {
  booted: boolean;
  screen: Screen;
  savedGame: GameState | null;
  game: GameState | null;
  loadError: string | null;
  view: ViewKey;
  selectedTileId: string | null;
  selectedProvinceId: string | null;
  selectedCityId: string | null;
  focusCountryId: string | null;
  speed: GameSpeed;
  lastSpeed: Exclude<GameSpeed, 0>;
  digest: CycleReport | null;
  viewedCityId: string | null;
  viewedOperationId: string | null;
  tutorialStep: number | null;
  confirm: ConfirmConfig | null;
  toasts: Toast[];
  savedAt: number | null;
  saveError: string | null;
  eventDismissed: boolean;
  openEvent: () => void;

  boot: () => void;
  seatDraft: SeatDraft;
  seatMode: 'new' | 'existing';
  cityMode: 'overview' | 'building' | 'interior';
  openSeat: (mode?: 'new' | 'existing') => void;
  chooseSeatCity: (cityId: string) => void;
  chooseSeatPlot: (plotId: string, district: SeatDraft['district']) => void;
  cancelSeat: () => void;
  foundSeat: () => void;
  setCityMode: (mode: 'overview' | 'building' | 'interior') => void;
  startNewGame: (seed?: number, seat?: { cityId: string; plotId: string; district: 'Centro' | 'Expansão' | 'Periferia' }) => void;
  continueGame: () => void;
  goToMenu: () => void;
  selectTile: (tileId: string | null) => void;
  selectCountry: (tileId: string | null, focus?: boolean) => void;
  selectProvince: (provinceId: string | null) => void;
  selectCity: (cityId: string | null) => void;
  focusCountry: (tileId: string | null) => void;
  clearSelection: () => void;
  setView: (view: ViewKey) => void;
  setSpeed: (speed: GameSpeed) => void;
  togglePause: () => void;
  advanceDays: (days: number) => void;
  viewCity: (cityId: string | null, operationId?: string | null) => void;
  dismissDigest: () => void;
  dismissEvent: () => void;
  run: (fn: (state: GameState) => CommandResult, silent?: boolean) => boolean;
  build: (tileId: string, building: BuildingKey) => boolean;
  research: (techId: TechId) => boolean;
  expand: (tileId: string) => boolean;
  openOperation: (cityId: string, sector: SectorKey) => boolean;
  upgradeOperation: (operationId: string) => boolean;
  expandUnitBuild: (operationId: string) => boolean;
  expandUnitBusiness: (operationId: string) => boolean;
  improveOperation: (operationId: string, key: ImprovementKey) => boolean;
  expandSeat: () => boolean;
  closeOperation: (operationId: string) => boolean;
  gift: (target: FactionId) => boolean;
  treaty: (target: FactionId, kind: 'trade' | 'nonAggression' | 'alliance') => boolean;
  answerOffer: (offerId: string, accept: boolean) => boolean;
  resolveEvent: (choiceId: string) => boolean;
  openTutorial: (step?: number) => void;
  setTutorialStep: (step: number) => void;
  finishTutorial: () => void;
  requestConfirm: (config: ConfirmConfig) => void;
  confirmAction: () => void;
  cancelConfirm: () => void;
  toast: (kind: ToastKind, title: string, message?: string) => void;
  removeToast: (id: number) => void;
  saveNow: () => void;
  exportGame: () => void;
  importGame: (text: string) => { ok: boolean; error: string | null };
  toggleDigest: () => void;
}

function persist(state: GameState): boolean {
  return saveState(state);
}

export const useGameStore = create<GameStore>()((set, get) => {
  const notify = (kind: ToastKind, title: string, message?: string) => {
    const toast: Toast = { id: toastId++, kind, title, message };
    set((state) => ({ toasts: [...state.toasts.slice(-3), toast] }));
    window.setTimeout(() => get().removeToast(toast.id), 5200);
  };

  const commit = (game: GameState, message?: string, silent = false) => {
    const ok = persist(game);
    set({
      game,
      savedGame: game,
      savedAt: ok ? Date.now() : get().savedAt,
      saveError: ok ? null : 'Não foi possível gravar no armazenamento local.',
    });
    if (message && !silent) notify('success', message);
  };

  const run = (fn: (state: GameState) => CommandResult, silent = false) => {
    const game = get().game;
    if (!game) return false;
    const result = fn(game);
    if (!result.ok) {
      notify('error', 'Ação recusada', result.message);
      return false;
    }
    commit(result.state, silent ? undefined : result.message, silent);
    return true;
  };

  return {
    booted: false,
    screen: 'menu',
    savedGame: null,
    game: null,
    loadError: null,
    view: 'map',
    seatDraft: { cityId: 'c1044', plotId: null, district: null },
    seatMode: 'new',
    cityMode: 'overview',
    selectedTileId: null,
    selectedProvinceId: null,
    selectedCityId: null,
    focusCountryId: null,
    speed: 0,
    lastSpeed: 1,
    digest: null,
    viewedCityId: null,
    viewedOperationId: null,
    tutorialStep: null,
    confirm: null,
    toasts: [],
    savedAt: null,
    saveError: null,
    eventDismissed: false,

    boot: () => {
      const result = loadState();
      set({
        booted: true,
        savedGame: result.state,
        loadError: result.error,
        savedAt: result.state ? Date.now() : null,
      });
      if (result.state) {
        const capital = result.state.factions[result.state.playerFactionId].capitalId;
        set({ selectedTileId: capital, focusCountryId: null });
      }
    },

    openSeat: (mode = 'new') => set({
      screen: 'seat',
      seatMode: mode,
      seatDraft: {
        cityId: get().game?.city?.cityId ?? 'c1044',
        plotId: null,
        district: null,
      },
      cityMode: 'overview',
    }),
    chooseSeatCity: (cityId) => set({ seatDraft: { cityId, plotId: null, district: null } }),
    chooseSeatPlot: (plotId, district) => set((state) => ({
      seatDraft: { ...state.seatDraft, plotId, district },
      cityMode: 'building',
    })),
    cancelSeat: () => set((state) => ({
      screen: state.seatMode === 'existing' && state.game ? 'game' : 'menu',
      cityMode: 'overview',
    })),
    setCityMode: (mode) => set({ cityMode: mode }),
    foundSeat: () => {
      const draft = get().seatDraft;
      if (!draft.plotId || !draft.district) return;
      if (get().seatMode === 'existing' && get().game) {
        const ok = get().run(
          (state) => foundSeatCommand(state, draft.cityId, draft.plotId!, draft.district!),
          false,
        );
        if (!ok) return;
        set({ screen: 'game', view: 'companies', cityMode: 'overview', viewedCityId: draft.cityId, viewedOperationId: null });
        return;
      }
      get().startNewGame(undefined, {
        cityId: draft.cityId,
        plotId: draft.plotId,
        district: draft.district,
      });
      set({ screen: 'game', view: 'companies', cityMode: 'overview', viewedCityId: draft.cityId, viewedOperationId: null });
    },

    startNewGame: (seed, seat) => {
      const game = createInitialState(seed ?? (Date.now() % 1_000_000), Date.now(), seat);
      persist(game);
      set({
        game,
        savedGame: game,
        screen: 'game',
        view: seat ? 'companies' : 'map',
        // A primeira tela é a companhia: nada selecionado, mapa focado na sede.
        selectedTileId: null,
        focusCountryId: null,
        selectedProvinceId: null,
        selectedCityId: null,
        speed: 1,
        lastSpeed: 1,
        digest: null,
        viewedCityId: game.city?.cityId ?? null,
        viewedOperationId: null,
        tutorialStep: null,
        confirm: null,
        savedAt: Date.now(),
        eventDismissed: false,
      });
      notify(
        'info',
        'Nova campanha',
        seat
          ? `Sede em ${cityLabel(game.city?.cityName) ?? 'sua cidade'}. Agora abra um negócio pequeno: o tempo já está correndo.`
          : 'Abra um negócio pequeno e veja o caixa subir todo dia.',
      );
    },

    continueGame: () => {
      const saved = get().savedGame;
      if (!saved) {
        get().startNewGame();
        return;
      }
      set({
        game: saved,
        screen: 'game',
        view: 'map',
        selectedTileId: null,
        focusCountryId: null,
        selectedProvinceId: null,
        selectedCityId: null,
        speed: 0,
        digest: null,
        viewedCityId: saved.city?.cityId ?? null,
        viewedOperationId: null,
        tutorialStep: null,
        confirm: null,
        eventDismissed: false,
      });
    },

    goToMenu: () => {
      const game = get().game;
      set({
        screen: 'menu',
        savedGame: game ?? get().savedGame,
        view: 'map',
        digest: null,
        tutorialStep: null,
        speed: 0,
        confirm: null,
      });
    },

    selectTile: (tileId) => set({
      selectedTileId: tileId,
      selectedProvinceId: null,
      selectedCityId: null,
      focusCountryId: tileId ?? null,
    }),
    selectCountry: (tileId, focus = false) => set((state) => ({
      selectedTileId: tileId,
      selectedProvinceId: null,
      selectedCityId: null,
      focusCountryId: focus ? tileId ?? null : (tileId ? state.focusCountryId : null),
    })),
    selectProvince: (provinceId) => {
      if (!provinceId) {
        set({ selectedProvinceId: null });
        return;
      }
      const province = PROVINCE_BY_ID[provinceId];
      set({
        selectedProvinceId: provinceId,
        selectedCityId: null,
        selectedTileId: province?.countryId ?? get().selectedTileId,
      });
    },
    selectCity: (cityId) => {
      if (!cityId) {
        set({ selectedCityId: null });
        return;
      }
      const city = cityById(cityId);
      set({
        selectedCityId: cityId,
        selectedProvinceId: null,
        selectedTileId: city?.countryId ?? get().selectedTileId,
      });
    },
    focusCountry: (tileId) => set({ focusCountryId: tileId }),
    clearSelection: () => set({ selectedTileId: null, selectedProvinceId: null, selectedCityId: null }),
    setView: (view) => set({ view }),
    setSpeed: (speed) => set((state) => ({ speed, lastSpeed: speed === 0 ? state.lastSpeed : speed })),
    togglePause: () => set((state) => ({ speed: state.speed === 0 ? state.lastSpeed : 0 })),
    viewCity: (cityId, operationId = null) => set({ viewedCityId: cityId, viewedOperationId: operationId, view: 'city', cityMode: 'overview' }),

    advanceDays: (days) => {
      const game = get().game;
      if (!game || game.phase !== 'playing' || days <= 0) return;
      if (get().confirm) return;
      if (game.pendingEventId && game.settings.showDigest) {
        set({ speed: 0, eventDismissed: false });
        return;
      }
      const previousOffers = new Set(game.offers.map((o) => o.id));
      const result = advanceDays(game, days);
      if (!result.ok) return;
      const next = result.state;
      const newOffers = next.offers.filter((o) => !previousOffers.has(o.id));
      const monthClosed = next.cycle !== game.cycle;
      if (monthClosed || next.phase !== 'playing') persist(next);
      set({ game: next, savedGame: next, savedAt: monthClosed ? Date.now() : get().savedAt });
      if (result.report?.completed.length) notify('success', 'Pronto!', result.report.completed.join(' · '));
      if (newOffers.length) notify('info', 'Nova proposta', `${FACTIONS[newOffers[0].from].short} quer um acordo. Veja em Mais → Acordos.`);
      if (next.pendingEventId && !game.pendingEventId) {
        set({ eventDismissed: false });
        if (next.settings.showDigest) set({ speed: 0 });
      }
    },

    dismissDigest: () => set({ digest: null }),
    dismissEvent: () => set({ eventDismissed: true }),
    openEvent: () => set({ eventDismissed: false }),

    run,

    build: (tileId, building) => run((state) => startConstruction(state, state.playerFactionId, tileId, building)),
    research: (techId) => run((state) => startResearch(state, state.playerFactionId, techId)),
    expand: (tileId) => run((state) => startExpansion(state, state.playerFactionId, tileId)),
    openOperation: (cityId, sector) =>
      run((state) => openOperation(state, state.playerFactionId, cityId, sector)),
    upgradeOperation: (operationId) =>
      run((state) => expandOperation(state, state.playerFactionId, operationId)),
    expandUnitBuild: (operationId) =>
      run((state) => expandUnitBuild(state, state.playerFactionId, operationId)),
    expandUnitBusiness: (operationId) =>
      run((state) => expandUnitBusiness(state, state.playerFactionId, operationId)),
    improveOperation: (operationId, key) => run((state) => improveOperation(state, state.playerFactionId, operationId, key)),
    expandSeat: () =>
      run((state) => expandSeat(state, state.playerFactionId)),
    closeOperation: (operationId) =>
      run((state) => closeOperation(state, state.playerFactionId, operationId)),
    gift: (target) => run((state) => sendGift(state, state.playerFactionId, target)),
    treaty: (target, kind) => run((state) => proposeTreaty(state, state.playerFactionId, target, kind)),
    answerOffer: (offerId, accept) => run((state) => respondToOffer(state, state.playerFactionId, offerId, accept)),

    resolveEvent: (choiceId) => {
      const game = get().game;
      if (!game) return false;
      const result = chooseEvent(game, game.playerFactionId, choiceId);
      if (!result.ok) {
        notify('error', 'Escolha inválida', result.message);
        return false;
      }
      commit(result.state, undefined, true);
      notify('success', 'Decisão registrada', result.message);
      set({ eventDismissed: false });
      return true;
    },

    openTutorial: (step = 0) => set({ tutorialStep: step }),
    setTutorialStep: (step) => set({ tutorialStep: step }),
    finishTutorial: () => {
      const game = get().game;
      if (game) {
        const next = structuredClone(game);
        next.tutorial.seenIntro = true;
        next.tutorial.done = true;
        next.tutorial.step = 0;
        persist(next);
        set({ game: next, savedGame: next, tutorialStep: null, speed: 1 });
      } else {
        set({ tutorialStep: null });
      }
    },

    requestConfirm: (config) => set({ confirm: config }),
    confirmAction: () => {
      const config = get().confirm;
      set({ confirm: null });
      config?.onConfirm();
    },
    cancelConfirm: () => set({ confirm: null }),

    toast: notify,
    removeToast: (id) => set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) })),

    saveNow: () => {
      const game = get().game;
      if (!game) return;
      const ok = persist(game);
      if (ok) {
        set({ savedAt: Date.now(), saveError: null, savedGame: game });
        notify('success', 'Progresso salvo', 'O mundo foi gravado no armazenamento local.');
      } else {
        set({ saveError: 'Falha ao gravar o save.' });
        notify('error', 'Falha ao salvar', 'O navegador bloqueou o armazenamento local.');
      }
    },

    exportGame: () => {
      const game = get().game;
      if (!game) return;
      const text = exportSave(game);
      const blob = new Blob([text], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `management-century-mes-${game.cycle}.json`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
      notify('success', 'Mundo exportado', 'O arquivo JSON pode ser importado em outro navegador.');
    },

    importGame: (text) => {
      const result = importSave(text);
      if (!result.state) {
        return { ok: false, error: result.error ?? 'Save inválido.' };
      }
      persist(result.state);
      set({
        game: result.state,
        savedGame: result.state,
        screen: 'game',
        view: 'map',
        selectedTileId: result.state.factions[result.state.playerFactionId].capitalId,
        focusCountryId: null,
        selectedProvinceId: null,
        selectedCityId: null,
        speed: 0,
        tutorialStep: null,
        digest: null,
        savedAt: Date.now(),
      });
      notify('success', 'Save importado', `Campanha retomada no mês ${result.state.cycle}.`);
      return { ok: true, error: null };
    },

    toggleDigest: () => {
      const game = get().game;
      if (!game) return;
      const next = structuredClone(game);
      next.settings.showDigest = !next.settings.showDigest;
      commit(next, next.settings.showDigest ? 'O tempo vai pausar em eventos' : 'Eventos não pausam mais o tempo');
    },
  };
});

// ── Selectors used across the UI ────────────────────────────────────────────

export function useGame(): GameState | null {
  return useGameStore((state) => state.game);
}

export function usePlayerId(): FactionId {
  return useGameStore((state) => state.game?.playerFactionId ?? 'concordia');
}
