import { tilesOfFaction } from './map';
import { buildLevel, improvementTotal, operationsOf, rangeLevel } from './operations';
import type { GameState } from './types';

export type CareerStepId = 'negocio' | 'lucro' | 'melhoria' | 'segundo' | 'pais';
export interface CareerStep { id: CareerStepId; title: string; hint: string; done: boolean }
export type GuidanceView = 'companies' | 'units' | 'expansion' | 'map' | 'objectives' | 'city';
export interface NextStep { id: CareerStepId | 'livre'; title: string; body: string; action: string; view: GuidanceView; icon: string }

export function careerSteps(state: GameState): CareerStep[] {
  const operations = operationsOf(state, state.playerFactionId);
  const improved = operations.some((op) => buildLevel(op) + rangeLevel(op) + improvementTotal(op) > 0);
  const countries = tilesOfFaction(state.tiles, state.playerFactionId).length;
  return [
    { id:'negocio', title:'Abra um negócio pequeno', hint:'Carrinho ou café: barato e já vende todo dia.', done:operations.length > 0 },
    { id:'lucro', title:'Veja o caixa subir', hint:'O tempo corre sozinho. Pause com espaço quando quiser pensar.', done:state.cycle > 1 || (state.day ?? 0) >= 7 },
    { id:'melhoria', title:'Melhore seu negócio', hint:'Equipe, marketing, qualidade ou prédio maior.', done:improved },
    { id:'segundo', title:'Abra o segundo negócio', hint:'Outra cidade, outro tipo de negócio.', done:operations.length >= 2 },
    { id:'pais', title:'Entre num país novo', hint:'Clique em qualquer país neutro no mapa e pague a licença.', done:countries > 2 },
  ];
}
export function careerComplete(state: GameState): boolean { return careerSteps(state).every((s) => s.done); }

export function nextStep(state: GameState): NextStep {
  const operations = operationsOf(state, state.playerFactionId);
  const countries = tilesOfFaction(state.tiles, state.playerFactionId).length;
  if (!operations.length) return { id:'negocio', title:'Abra seu primeiro negócio', body:'Comece pequeno: carrinho de comida ou café na cidade da sede. Custa pouco e já lucra todo dia.', action:'Abrir negócio', view:'companies', icon:'Store' };
  if (!operations.some((op) => buildLevel(op) + rangeLevel(op) + improvementTotal(op) > 0)) return { id:'melhoria', title:'Melhore o negócio que já vende', body:'Equipe, marketing e qualidade aumentam o lucro mensal. Veja custo e payback antes de comprar.', action:'Ver melhorias', view:'units', icon:'Sparkles' };
  if (operations.length < 3) return { id:'segundo', title:'Abra outro negócio', body:'Novos tipos liberam conforme você abre negócios: loja, restaurante, farmácia, academia…', action:'Abrir negócio', view:'companies', icon:'Plus' };
  if (countries < 3) return { id:'pais', title:'Entre num país novo', body:'Clique em qualquer país neutro no mapa. Vizinho é mais barato; país distante entra direto com licença mais cara.', action:'Ver mapa', view:'map', icon:'Globe2' };
  return { id:'livre', title:'Cresça e vire o maior grupo', body:'Amplie o que lucra, abra negócios maiores e entre em novos países. Meta: 360 pontos.', action:'Ver metas', view:'objectives', icon:'Award' };
}
