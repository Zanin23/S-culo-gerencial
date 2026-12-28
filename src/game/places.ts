import { cityById } from './atlas';
import { SECTORS } from './constants';
import { cityLabel } from './names';
import { operationsOf } from './operations';
import type { GameState } from './types';

export interface PlayerPlace {
  id: string;
  kind: 'sede' | 'negocio';
  cityId: string;
  cityName: string;
  countryId: string;
  countryName: string;
  label: string;
  detail: string;
  lat: number;
  lon: number;
  operationId?: string;
}

/** Sede + cada negócio do jogador, para lista, mapa e vista de cidade. */
export function playerPlaces(state: GameState): PlayerPlace[] {
  const places: PlayerPlace[] = [];
  if (state.city) {
    places.push({
      id: 'sede', kind: 'sede', cityId: state.city.cityId, cityName: cityLabel(state.city.cityName),
      countryId: state.city.countryId, countryName: state.tiles[state.city.countryId]?.name ?? state.city.countryId,
      label: `Sede · ${cityLabel(state.city.cityName)}`, detail: 'Sua sede principal',
      lat: state.city.lat, lon: state.city.lon,
    });
  }
  for (const op of operationsOf(state, state.playerFactionId)) {
    const city = cityById(op.cityId);
    if (!city) continue;
    const sector = SECTORS[op.sector];
    places.push({
      id: op.id, kind: 'negocio', cityId: city.id, cityName: cityLabel(city.name),
      countryId: city.countryId, countryName: state.tiles[city.countryId]?.name ?? city.countryId,
      label: `${sector.short} · ${cityLabel(city.name)}`, detail: `${sector.name} em ${cityLabel(city.name)}`,
      lat: city.lat, lon: city.lon, operationId: op.id,
    });
  }
  return places;
}
