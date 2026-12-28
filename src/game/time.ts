import type { GameState, Project } from './types';
export const MONTHS = ['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'];
export function gameDate(state: Pick<GameState,'cycle'|'day'>): string {
  const month = MONTHS[(state.cycle - 1) % 12];
  const year = 2027 + Math.floor((state.cycle - 1) / 12);
  return `${(state.day ?? 0) + 1} de ${month} de ${year}`;
}
export function projectProgress(state: Pick<GameState,'cycle'|'day'>, project: Project): number {
  const total = Math.max(1, (project.completesCycle - project.startedCycle) * 30);
  const done = Math.max(0, (state.cycle - project.startedCycle) * 30 + (state.day ?? 0));
  return Math.min(1, done / total);
}
export function projectDaysLeft(state: Pick<GameState,'cycle'|'day'>, project: Project): number {
  return Math.max(0, (project.completesCycle - state.cycle) * 30 - (state.day ?? 0));
}
