// @vitest-environment jsdom
(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;

import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { App } from '../App';
import { CITIES, PROVINCES, citiesOf } from '../game/atlas';
import { eventById } from '../game/events';
import { HQ_STAGES } from '../game/constants';
import { computeEconomy } from '../game/economy';
import { useGameStore } from '../store/gameStore';

let container: HTMLDivElement;
let root: ReturnType<typeof createRoot>;

beforeEach(() => {
  localStorage.clear();
  container = document.createElement('div');
  container.id = 'root';
  document.body.appendChild(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

function text() {
  return container.textContent ?? '';
}

it('boots the menu, chooses a city and founds the seat on a plot', async () => {
  await act(async () => {
    root = createRoot(container);
    root.render(<App />);
  });
  expect(text()).toContain('MANAGEMENT CENTURY');
  const start = Array.from(container.querySelectorAll('button')).find((button) => button.textContent?.includes('Fundar o grupo'));
  expect(start).toBeTruthy();
  await act(async () => {
    start?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  });
  // Passo 1: escolha da cidade real.
  expect(useGameStore.getState().screen).toBe('seat');
  expect(text()).toContain('Funde a sua sede');
  expect(text()).toContain('Lisboa');
  expect(container.querySelector('.city-plan2d')).toBeTruthy();

  // Passo 2: escolha do lote pela planta (sem WebGL no jsdom).
  const plots = Array.from(container.querySelectorAll('.city-plan2d__plot'));
  expect(plots.length).toBeGreaterThan(4);
  await act(async () => {
    plots[3].dispatchEvent(new MouseEvent('click', { bubbles: true }));
  });
  const draft = useGameStore.getState().seatDraft;
  expect(draft.plotId).toBeTruthy();
  expect(draft.district).toBeTruthy();

  // Passo 3: fundar.
  const found = Array.from(container.querySelectorAll('button')).find((button) => button.textContent?.includes('Fundar a sede')) as HTMLButtonElement | undefined;
  expect(found).toBeTruthy();
  expect(found?.disabled).toBe(false);
  await act(async () => {
    found?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  });
  const state = useGameStore.getState();
  expect(state.game).toBeTruthy();
  expect(state.game!.city?.cityName).toBeTruthy();
  expect(state.game!.city?.plotId).toBe(draft.plotId);
  expect(state.view).toBe('companies');
  expect(text()).toContain('Meus negócios');
  expect(text()).toContain('Carrinho de comida');
  await act(async () => { useGameStore.getState().setView('city'); });
  expect(container.querySelector('.city-stage')).toBeTruthy();

  await act(async () => {
    useGameStore.getState().setView('map');
  });
  expect(container.querySelector('.atlas-svg')).toBeTruthy();
  expect(container.querySelector('.context-panel')).toBeTruthy();
});

it('advances cycles and opens every view', async () => {
  await act(async () => {
    root = createRoot(container);
    root.render(<App />);
  });
  await act(async () => {
    useGameStore.getState().startNewGame(777);
  });
  const views = ['companies', 'units', 'economy', 'construction', 'tech', 'expansion', 'diplomacy', 'objectives', 'chronicle', 'settings'] as const;
  for (const view of views) {
    await act(async () => {
      useGameStore.getState().setView(view);
    });
    expect(container.querySelector('.view-shell')).toBeTruthy();
    expect(text().length).toBeGreaterThan(100);
  }
  await act(async () => {
    useGameStore.getState().setView('map');
    useGameStore.getState().confirmAction();
    useGameStore.getState().advanceDays(30);
  });
  expect(useGameStore.getState().game?.cycle).toBe(2);
});

it('constrói a sede e as filiais no módulo de construção', async () => {
  await act(async () => {
    root = createRoot(container);
    root.render(<App />);
  });
  // Funchal deixa caixa para a primeira expansão de construção.
  const city = citiesOf('PRT').find((candidate) => candidate.name === 'Funchal')!;
  await act(async () => {
    useGameStore.getState().startNewGame(2026, {
      cityId: city.id,
      plotId: `${city.id}-lote-01`,
      district: 'Centro',
    });
    useGameStore.getState().openOperation(city.id, 'varejo');
    useGameStore.getState().setView('units');
  });

  expect(text()).toContain('Melhorias');
  expect(container.querySelector('.build-hq')).toBeTruthy();
  expect(container.querySelector('.hq-blueprint')).toBeTruthy();
  expect(container.querySelector('.unit-build')).toBeTruthy();
  expect(container.querySelectorAll('.unit-track')).toHaveLength(2);
  expect(container.querySelector('.unit-blueprint')).toBeTruthy();

  const before = useGameStore.getState().game!.operations[0];
  expect(before.build ?? 0).toBe(0);
  const buy = container.querySelector('.unit-track--teal .unit-track__buy') as HTMLButtonElement | null;
  expect(buy).toBeTruthy();
  await act(async () => {
    buy?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  });
  const after = useGameStore.getState().game!.operations[0];
  expect(after.build).toBe(1);
  // A trilha de ramo continua no estágio inicial.
  expect(after.range ?? 0).toBe(0);
  expect(container.querySelectorAll('.unit-track--teal .unit-track__steps li.is-done')).toHaveLength(1);
  expect(text()).toContain('Ampliação da área');

  // A sede só amplia com caixa suficiente; sem saldo o botão fica travado.
  const cash = useGameStore.getState().game!.factions.concordia.stocks.creditos;
  const seatButton = Array.from(container.querySelectorAll('button')).find((button) =>
    /Ampliar a sede|Faltam/.test(button.textContent ?? '')) as HTMLButtonElement | undefined;
  expect(seatButton).toBeTruthy();
  if (cash < HQ_STAGES[1].cost) {
    expect(seatButton?.disabled).toBe(true);
    expect(seatButton?.textContent).toContain('Faltam');
  }
});

it('runs the core actions and resolves an event through the modal', async () => {
  await act(async () => {
    root = createRoot(container);
    root.render(<App />);
  });
  await act(async () => {
    useGameStore.getState().startNewGame(4242);
    useGameStore.getState().finishTutorial();
    useGameStore.getState().setSpeed(0);
  });
  const store = useGameStore.getState();
  const game = store.game!;
  const player = game.factions[game.playerFactionId];
  const capital = game.tiles[player.capitalId];
  player.stocks.creditos += 30_000_000;

  let built = false;
  await act(async () => {
    built = store.build(capital.id, 'fazenda');
  });
  expect(built).toBe(true);
  expect(useGameStore.getState().game!.projects.length).toBe(1);

  await act(async () => {
    store.setView('construction');
  });
  expect(text()).toContain('Melhorias do país');

  const advanceOne = async () => {
    const pending = useGameStore.getState().game!.pendingEventId;
    if (pending) {
      const event = eventById(pending);
      const playerNow = useGameStore.getState().game!.factions.concordia;
      const choice = event?.choices.find((option) =>
        !option.effect.cost || Object.entries(option.effect.cost).every(([key, value]) => playerNow.stocks[key as keyof typeof playerNow.stocks] >= (value ?? 0)),
      );
      if (event && choice) await act(async () => { useGameStore.getState().resolveEvent(choice.id); });
    }
    if (useGameStore.getState().digest) await act(async () => { useGameStore.getState().dismissDigest(); });
    await act(async () => {
      useGameStore.getState().advanceDays(30);
    });
  };

  for (let i = 0; i < 3; i += 1) {
    await advanceOne();
  }
  expect(useGameStore.getState().game!.tiles[capital.id].buildings.fazenda).toBe(2);

  await act(async () => {
    expect(useGameStore.getState().build(capital.id, 'pesquisa')).toBe(true);
  });
  for (let i = 0; i < 4; i += 1) {
    await advanceOne();
  }
  expect(useGameStore.getState().game!.tiles[capital.id].buildings.pesquisa).toBe(1);
  const finance = computeEconomy(useGameStore.getState().game!, 'concordia').finance;
  expect(finance.revenue.some((line) => line.key === 'infraestrutura')).toBe(true);

  await act(async () => {
    expect(useGameStore.getState().research('ec1')).toBe(true);
  });
  for (let i = 0; i < 4; i += 1) {
    await advanceOne();
  }
  expect(useGameStore.getState().game!.factions.concordia.techs).toContain('ec1');

  await act(async () => {
    useGameStore.getState().setView('economy');
  });
  expect(text()).toContain('Finanças da companhia');

  await act(async () => {
    useGameStore.getState().game!.factions.concordia.stocks.creditos += 300;
    expect(useGameStore.getState().gift('aurelia')).toBe(true);
  });

  // Find a cycle that produces an event, then resolve it with the UI.
  let guard = 0;
  while (!useGameStore.getState().game!.pendingEventId && guard < 20) {
    await act(async () => {
      useGameStore.getState().advanceDays(30);
    });
    guard += 1;
    if (useGameStore.getState().digest) {
      await act(async () => {
        useGameStore.getState().dismissDigest();
      });
    }
  }
  if (useGameStore.getState().game!.pendingEventId) {
    expect(document.querySelectorAll('.event-choice').length).toBeGreaterThan(0);
    const choice = document.querySelector('.event-choice') as HTMLButtonElement;
    await act(async () => {
      choice.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });
    expect(useGameStore.getState().game!.pendingEventId).toBeNull();
  }
}, 20_000);

it('clicking the primary UI actions mutates the world', async () => {
  await act(async () => {
    root = createRoot(container);
    root.render(<App />);
  });
  await act(async () => {
    useGameStore.getState().startNewGame(31415);
    useGameStore.getState().finishTutorial();
    useGameStore.getState().setSpeed(0);
  });

  await act(async () => {
    useGameStore.getState().game!.factions.concordia.stocks.creditos += 30_000_000;
    useGameStore.getState().setView('construction');
  });
  const buildButton = Array.from(document.querySelectorAll('.building-card button')).find(
    (button) => /Construir|Melhorar/.test(button.textContent ?? '') && !(button as HTMLButtonElement).disabled,
  ) as HTMLButtonElement | undefined;
  expect(buildButton).toBeTruthy();
  await act(async () => {
    buildButton?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  });
  expect(useGameStore.getState().game!.projects.length).toBe(1);

  await act(async () => {
    useGameStore.getState().setView('economy');
  });
  expect(container.querySelector('.summary-card--gold')).toBeTruthy();
  expect(text()).toContain('Resultado do mês');

  await act(async () => {
    useGameStore.getState().setView('diplomacy');
  });
  const giftButton = Array.from(document.querySelectorAll('.house-card__actions button')).find(
    (button) => /Presente/.test(button.textContent ?? '') && !(button as HTMLButtonElement).disabled,
  ) as HTMLButtonElement | undefined;
  expect(giftButton).toBeTruthy();
  await act(async () => {
    giftButton?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  });
  expect(useGameStore.getState().game!.factions.concordia.lastGiftCycle).toBe(useGameStore.getState().game!.cycle);

  // Licença de praça é paga em caixa; o teste abastece a companhia antes de abrir.
  await act(async () => {
    useGameStore.getState().game!.factions.concordia.stocks.creditos += 8_000_000;
    useGameStore.getState().setView('expansion');
  });
  const expandButton = Array.from(document.querySelectorAll('.claim-card button')).find(
    (button) => /Comprar licença/.test(button.textContent ?? '') && !(button as HTMLButtonElement).disabled,
  ) as HTMLButtonElement | undefined;
  expect(expandButton).toBeTruthy();
  await act(async () => {
    expandButton?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  });
  expect(useGameStore.getState().game!.projects.some((project) => project.kind === 'expansao')).toBe(true);
});

it('opens a filial and manages the company network', async () => {
  await act(async () => {
    root = createRoot(container);
    root.render(<App />);
  });
  await act(async () => {
    useGameStore.getState().startNewGame(9090);
    useGameStore.getState().finishTutorial();
    useGameStore.getState().setSpeed(0);
  });
  const game = useGameStore.getState().game!;
  const playerId = game.playerFactionId;
  const country = Object.values(game.tiles).find((tile) => tile.owner === playerId)!;
  const city = citiesOf(country.id)[0];
  expect(city).toBeTruthy();

  let opened = false;
  await act(async () => {
    opened = useGameStore.getState().openOperation(city.id, 'varejo');
  });
  expect(opened).toBe(true);
  const operation = useGameStore.getState().game!.operations.find((op) => op.cityId === city.id)!;
  expect(operation.factionId).toBe(playerId);
  expect(operation.units).toBe(1);

  await act(async () => {
    useGameStore.getState().setView('companies');
  });
  expect(text()).toContain('Meus negócios');
  expect(text()).toContain('Lisboa');
  expect(container.querySelectorAll('.ops-row').length).toBe(1);
  expect(container.querySelector('.catalog-grid')).toBeTruthy();

  // Expansão de filial custa créditos e matérias; abastece o caixa do teste.
  await act(async () => {
    const player = useGameStore.getState().game!.factions.concordia;
    player.stocks.creditos += 2500;
    player.stocks.materias += 200;
  });
  await act(async () => {
    expect(useGameStore.getState().upgradeOperation(operation.id)).toBe(true);
  });
  expect(useGameStore.getState().game!.operations.find((op) => op.id === operation.id)!.units).toBe(2);

  await act(async () => {
    expect(useGameStore.getState().closeOperation(operation.id)).toBe(true);
  });
  expect(useGameStore.getState().game!.operations.some((op) => op.id === operation.id)).toBe(false);
});

it('selects countries, provinces and cities on the world map', async () => {
  await act(async () => {
    root = createRoot(container);
    root.render(<App />);
  });
  await act(async () => {
    useGameStore.getState().startNewGame(2024);
    useGameStore.getState().finishTutorial();
    useGameStore.getState().setSpeed(0);
  });

  // O atlas ilustrado é a leitura principal do mapa.
  expect(container.querySelector('.atlas-illustrated')).toBeTruthy();
  expect(container.querySelector('.atlas-compass')).toBeTruthy();
  const countries = Array.from(container.querySelectorAll('path.atlas-country__hit')) as SVGPathElement[];
  expect(countries.length).toBeGreaterThan(200);

  await act(async () => {
    countries[4].dispatchEvent(new MouseEvent('click', { bubbles: true }));
  });
  const picked = useGameStore.getState().selectedTileId;
  expect(picked).toBeTruthy();

  await act(async () => {
    countries[4].dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
  });
  expect(useGameStore.getState().focusCountryId).toBe(picked);

  const province = PROVINCES.find((item) => item.countryId === picked)!;
  await act(async () => {
    useGameStore.getState().selectProvince(province.id);
  });
  expect(useGameStore.getState().selectedProvinceId).toBe(province.id);
  expect(container.querySelector('.map-drill')?.textContent).toContain(province.name);

  const city = CITIES.find((item) => item.countryId === picked)!;
  await act(async () => {
    useGameStore.getState().selectCity(city.id);
  });
  expect(useGameStore.getState().selectedCityId).toBe(city.id);
  expect(container.querySelector('.map-drill')?.textContent).toContain(city.name);
  expect(useGameStore.getState().selectedProvinceId).toBeNull();

  const firstCountry = useGameStore.getState().game!.factions.concordia.capitalId;

  const locate = container.querySelector('select[aria-label="Localizar país"]') as HTMLSelectElement | null;
  expect(locate).toBeTruthy();
  await act(async () => {
    if (locate) {
      locate.value = 'FRA';
      locate.dispatchEvent(new Event('change', { bubbles: true }));
    }
  });
  expect(useGameStore.getState().selectedTileId).toBe('FRA');
  expect(useGameStore.getState().focusCountryId).toBe('FRA');

  await act(async () => {
    useGameStore.getState().clearSelection();
  });
  expect(useGameStore.getState().selectedTileId).toBeNull();
  expect(firstCountry).toBeTruthy();
});

it('navega pelas seis telas essenciais e guarda o resto no menu Mais', async () => {
  await act(async () => {
    root = createRoot(container);
    root.render(<App />);
  });
  await act(async () => {
    useGameStore.getState().startNewGame(20261021);
    useGameStore.getState().finishTutorial();
    useGameStore.getState().setSpeed(0);
  });

  const rail = container.querySelector('.nav-rail')!;
  expect(rail).toBeTruthy();
  const primary = Array.from(rail.querySelectorAll('.nav-rail__items > .tooltip-wrap > .nav-item, .nav-rail__items > .nav-more .nav-item'));
  expect(primary.length).toBe(7);
  expect(rail.textContent).toContain('Mundo');
  expect(rail.textContent).toContain('Negócios');
  expect(rail.textContent).toContain('Finanças');
  expect(rail.textContent).not.toContain('Melhorias do país');

  const more = Array.from(rail.querySelectorAll('button')).find((button) => button.textContent?.includes('Mais')) as HTMLButtonElement;
  expect(more).toBeTruthy();
  await act(async () => {
    more.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  });
  const menu = document.querySelector('.nav-more__menu');
  expect(menu).toBeTruthy();
  expect(menu?.textContent).toContain('Melhorias do país');
  expect(menu?.textContent).toContain('P&D');
  expect(menu?.textContent).toContain('Ajustes');

  const structures = Array.from(document.querySelectorAll('.nav-more__item')).find((item) => item.textContent?.includes('Melhorias do país')) as HTMLButtonElement;
  await act(async () => {
    structures.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  });
  expect(useGameStore.getState().view).toBe('construction');
  expect(container.querySelector('.nav-more__menu')).toBeNull();

  // O painel do mapa abre enxuto: próximo passo + quatro marcos de carreira.
  await act(async () => {
    useGameStore.getState().setView('map');
    useGameStore.getState().clearSelection();
  });
  expect(container.querySelectorAll('.career-step')).toHaveLength(5);
  expect(container.querySelector('.context-panel')?.textContent).toContain('Abra seu primeiro negócio');
  expect(container.querySelector('.quick-stats .quick-stat')).toBeTruthy();
  expect(container.querySelectorAll('.context-scroll > .card').length).toBe(1);
});
