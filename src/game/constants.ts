import { START_CASH } from './money';
import type {
  BuildingKey,
  FactionId,
  Flow,
  MarketKey,
  Personality,
  ResourceKey,
  ResourceNode,
  SectorKey,
  Stocks,
  TechBranch,
  TechId,
  TerrainKey,
} from './types';

// ── Identity ────────────────────────────────────────────────────────────────

export const GAME = {
  id: 'management-century',
  name: 'MANAGEMENT CENTURY',
  subtitle: 'Abra negócios, lucre todo mês e vire o maior grupo',
  world: 'Terra · Mercado global',
  tagline: 'Todo mercado é uma decisão.',
  version: 7,
  saveVersion: 7,
  baseProjectSlots: 2,
  baseAdminCapacity: 4,
  maxBuildingLevel: 3,
  maxOperationLevel: 3,
  victoryTitle: 'Liderança de Mercado',
};

export const RESOURCE_KEYS: ResourceKey[] = [
  'creditos',
  'alimentos',
  'energia',
  'materias',
  'bens',
  'influencia',
  'conhecimento',
];

export const MARKET_KEYS: MarketKey[] = ['alimentos', 'energia', 'materias', 'bens'];

export interface ResourceMeta {
  key: ResourceKey;
  label: string;
  short: string;
  icon: string;
  color: string;
  description: string;
  market?: boolean;
}

export const RESOURCES: Record<ResourceKey, ResourceMeta> = {
  creditos: {
    key: 'creditos', label: 'Dinheiro', short: 'R$', icon: 'Coins', color: '#e4bd72',
    description: 'Caixa da companhia. Paga negócios, obras, P&D e licenças de mercado.',
  },
  alimentos: {
    key: 'alimentos', label: 'Alimentos', short: 'Al', icon: 'Wheat', color: '#82c97c',
    description: 'Abastece as cidades. Escassez pressiona custos, insatisfação e produtividade.',
  },
  energia: {
    key: 'energia', label: 'Energia', short: 'En', icon: 'Zap', color: '#6cc8e8',
    description: 'Move fábricas e centros de P&D. O déficit derruba a produção.',
  },
  materias: {
    key: 'materias', label: 'Matérias-primas', short: 'Mp', icon: 'Pickaxe', color: '#c7a17b',
    description: 'Insumo de construção e da indústria. Commodity negociada no mercado.',
  },
  bens: {
    key: 'bens', label: 'Bens industriais', short: 'Bi', icon: 'Package', color: '#c6a5ea',
    description: 'Produzidos pelos complexos industriais e vendidos pela rede de varejo.',
  },
  influencia: {
    key: 'influencia', label: 'Relações', short: 'Re', icon: 'Handshake', color: '#6fd9c7',
    description: 'Peso institucional: abre licenças, acordos e novos mercados.',
  },
  conhecimento: {
    key: 'conhecimento', label: 'P&D', short: 'P&D', icon: 'FlaskConical', color: '#93b7f4',
    description: 'Produzido pelos centros de pesquisa. Desbloqueia tecnologia aplicada.',
  },
};

export const EMPTY_FLOW = (): Flow => ({
  creditos: 0, alimentos: 0, energia: 0, materias: 0, bens: 0, influencia: 0, conhecimento: 0,
});

export const EMPTY_STOCKS = (): Stocks => ({ ...EMPTY_FLOW() });

// ── Terrain & resources ─────────────────────────────────────────────────────

export interface TerrainDef {
  key: TerrainKey;
  name: string;
  description: string;
  baseFood: number;
  baseMaterials: number;
  baseEnergy: number;
  slots: number;
  color: string;
  texture: 'plains' | 'forest' | 'hills' | 'mountain' | 'coast' | 'desert' | 'sea';
}

export const TERRAIN: Record<TerrainKey, TerrainDef> = {
  planicie: {
    key: 'planicie', name: 'Planície', description: 'Solo agrícola e boas rotas terrestres.',
    baseFood: 2.6, baseMaterials: 0.4, baseEnergy: 0, slots: 1, color: '#7ec850', texture: 'plains',
  },
  floresta: {
    key: 'floresta', name: 'Floresta', description: 'Madeira abundante e clima úmido.',
    baseFood: 0.9, baseMaterials: 1.2, baseEnergy: 0.1, slots: 0, color: '#3d9e57', texture: 'forest',
  },
  colina: {
    key: 'colina', name: 'Colina', description: 'Relevo favorável à extração e à defesa.',
    baseFood: 0.8, baseMaterials: 1.8, baseEnergy: 0.2, slots: 1, color: '#b8a24a', texture: 'hills',
  },
  montanha: {
    key: 'montanha', name: 'Montanha', description: 'Jazidas ricas e barreiras naturais.',
    baseFood: 0.25, baseMaterials: 2.4, baseEnergy: 0.7, slots: 0, color: '#8d99ae', texture: 'mountain',
  },
  costa: {
    key: 'costa', name: 'Costa', description: 'Portos naturais e pesca; rota para o mar.',
    baseFood: 2.3, baseMaterials: 0.3, baseEnergy: 0.1, slots: 1, color: '#5fc98e', texture: 'coast',
  },
  deserto: {
    key: 'deserto', name: 'Deserto', description: 'Terreno árido, mas há depósitos raros sob a areia.',
    baseFood: 0.15, baseMaterials: 0.7, baseEnergy: 0.2, slots: 0, color: '#e8c476', texture: 'desert',
  },
  agua: {
    key: 'agua', name: 'Oceano aberto', description: 'Águas profundas. Fora das fronteiras terrestres.',
    baseFood: 0, baseMaterials: 0, baseEnergy: 0, slots: 0, color: '#2e9fd8', texture: 'sea',
  },
};

export interface NodeDef {
  key: ResourceNode;
  name: string;
  description: string;
  bonus: Partial<Flow>;
  color: string;
  symbol: string;
}

export const NODES: Record<ResourceNode, NodeDef> = {
  nenhum: { key: 'nenhum', name: 'Sem vocação especial', description: 'Praça sem vantagem natural destacada.', bonus: {}, color: '#7c8797', symbol: '' },
  fertil: { key: 'fertil', name: 'Solo fértil', description: 'Terreno agrícola: favorece fazendas e agroindústrias.', bonus: { alimentos: 2.4 }, color: '#82c97c', symbol: 'leaf' },
  minerio: { key: 'minerio', name: 'Jazida mineral', description: 'Minério abundante: abastece indústrias e fábricas.', bonus: { materias: 2.8 }, color: '#c7a17b', symbol: 'diamond' },
  energia: { key: 'energia', name: 'Vale industrial', description: 'Infraestrutura pronta para plantas e linhas de montagem.', bonus: { energia: 2.8 }, color: '#6cc8e8', symbol: 'bolt' },
  madeira: { key: 'madeira', name: 'Floresta manejada', description: 'Madeira e celulose para insumos e construção.', bonus: { materias: 1.6, creditos: 1 }, color: '#91a878', symbol: 'tree' },
  pesca: { key: 'pesca', name: 'Costa pesqueira', description: 'Porto natural e vocação para exportação e cabotagem.', bonus: { alimentos: 2 }, color: '#74b7c7', symbol: 'wave' },
  raro: { key: 'raro', name: 'Depósito raro', description: 'Minerais raros de alto valor de mercado.', bonus: { creditos: 5, influencia: 0.8 }, color: '#d9a7f0', symbol: 'star' },
};

// ── Buildings ───────────────────────────────────────────────────────────────

export interface BuildingLevel {
  cost: Partial<Stocks>;
  cycles: number;
}

export interface BuildingDef {
  key: BuildingKey;
  name: string;
  short: string;
  icon: string;
  category: string;
  description: string;
  accent: string;
  levels: BuildingLevel[];
  production: Partial<Flow>;
  consumption: Partial<Flow>;
  upkeep: Partial<Flow>;
  jobs: number;
  defense?: number;
  slotsBonus?: number;
  localProductionBonus?: number;
  terrainBonus?: { terrains?: TerrainKey[]; nodes?: ResourceNode[]; label: string; multiplier: number };
  techUnlock?: Partial<Record<number, TechId>>;
  effect: string;
}

const b = (
  credits: number, materias: number, energia: number, bens: number, cycles: number,
): BuildingLevel => ({ cost: { creditos: Math.round(credits * 0.55), materias, energia, bens }, cycles });

export const BUILDINGS: Record<BuildingKey, BuildingDef> = {
  fazenda: {
    key: 'fazenda', name: 'Agroindústria', short: 'Agro', icon: 'Wheat',
    category: 'Agro', accent: '#82c97c',
    description: 'Produção de alimentos para vender nas cidades do país.',
    levels: [b(3_200_000, 6, 3, 0, 2), b(5_800_000, 11, 5, 0, 3), b(9_600_000, 18, 9, 0, 4)],
    production: { alimentos: 8 }, consumption: {}, upkeep: { creditos: 42_000 }, jobs: 7,
    terrainBonus: { nodes: ['fertil'], terrains: ['planicie'], label: 'produção agrícola', multiplier: 0.5 },
    techUnlock: { 3: 'ec2' }, effect: '≈ R$ 230 mil/mês por nível em alimentos.',
  },
  extratora: {
    key: 'extratora', name: 'Extração de insumos', short: 'Extração', icon: 'Pickaxe',
    category: 'Insumos', accent: '#c7a17b',
    description: 'Minas e serrarias mecanizadas que transformam o subsolo em insumo produtivo.',
    levels: [b(5_400_000, 10, 5, 0, 2), b(9_400_000, 18, 9, 0, 3), b(15_000_000, 29, 14, 0, 4)],
    production: { materias: 7 }, consumption: {}, upkeep: { creditos: 74_000 }, jobs: 8,
    terrainBonus: { nodes: ['minerio'], terrains: ['montanha', 'colina'], label: 'insumos', multiplier: 0.4 },
    techUnlock: { 3: 'in1' }, effect: '≈ R$ 365 mil/mês por nível em insumos.',
  },
  usina: {
    key: 'usina', name: 'Centro de Distribuição', short: 'Distribuição', icon: 'Truck',
    category: 'Distribuição', accent: '#b7b3a1',
    description: 'Armazém e frota próprios para vender a produção do país.',
    levels: [b(4_200_000, 8, 4, 0, 2), b(7_600_000, 15, 7, 0, 3), b(12_400_000, 24, 11, 0, 4)],
    production: { creditos: 240_000 }, consumption: {}, upkeep: { creditos: 58_000 }, jobs: 6,
    terrainBonus: { terrains: ['costa'], label: 'receita local', multiplier: 0.3 },
    techUnlock: { 3: 'in2' }, effect: '≈ R$ 240 mil/mês por nível; bônus na costa.',
  },
  industria: {
    key: 'industria', name: 'Complexo Industrial', short: 'Indústria', icon: 'Factory',
    category: 'Indústria', accent: '#c6a5ea',
    description: 'Linhas de montagem que convertem insumos comprados no mercado em produtos de alto valor.',
    levels: [b(11_500_000, 22, 10, 0, 3), b(19_500_000, 38, 18, 0, 4), b(31_000_000, 60, 28, 0, 5)],
    production: { bens: 7 }, consumption: { materias: 5 }, upkeep: { creditos: 195_000 }, jobs: 11,
    terrainBonus: { terrains: ['colina', 'planicie'], label: 'produção industrial', multiplier: 0.12 },
    techUnlock: { 3: 'in3' }, effect: '≈ R$ 830 mil/mês em bens, com insumos comprados no mercado.',
  },
  entreposto: {
    key: 'entreposto', name: 'Rede de Varejo', short: 'Varejo', icon: 'Store',
    category: 'Comércio', accent: '#e4bd72',
    description: 'Lojas e centros de distribuição que vendem bens e geram caixa conforme o mercado.',
    levels: [b(5_200_000, 10, 5, 0, 2), b(9_000_000, 17, 8, 0, 3), b(14_500_000, 28, 13, 0, 4)],
    production: { creditos: 360_000 }, consumption: { bens: 1.5 }, upkeep: { creditos: 82_000 }, jobs: 6,
    terrainBonus: { terrains: ['costa'], label: 'receita local', multiplier: 0.3 },
    techUnlock: { 3: 'ec1' }, effect: '≈ R$ 360 mil/mês por nível (varia com o mercado).',
  },
  administrativo: {
    key: 'administrativo', name: 'Escritório Central', short: 'Administração', icon: 'Landmark',
    category: 'Administração', accent: '#9fc2b4',
    description: 'Equipe maior: sua empresa consegue cuidar de mais países.',
    levels: [b(6_800_000, 13, 6, 0, 3), b(12_200_000, 23, 11, 0, 3), b(19_500_000, 38, 18, 0, 4)],
    production: { influencia: 2.5, creditos: 95_000 }, consumption: {}, upkeep: { creditos: 128_000 }, jobs: 5,
    techUnlock: { 3: 'es1' }, effect: '≈ R$ 300 mil/mês e +0,5 países que sua equipe cuida por nível.',
  },
  pesquisa: {
    key: 'pesquisa', name: 'Centro de P&D', short: 'P&D', icon: 'FlaskConical',
    category: 'Pesquisa', accent: '#93b7f4',
    description: 'Laboratórios aplicados que transformam pesquisa em novas tecnologias.',
    levels: [b(9_200_000, 18, 8, 0, 3), b(16_500_000, 32, 15, 0, 4), b(26_500_000, 51, 24, 0, 5)],
    production: { conhecimento: 3.5 }, consumption: {}, upkeep: { creditos: 186_000 }, jobs: 8,
    terrainBonus: { terrains: ['planicie'], label: 'pesquisa', multiplier: 0.1 },
    techUnlock: { 3: 'es4' }, effect: '≈ R$ 600 mil/mês por nível em P&D.',
  },
  defesa: {
    key: 'defesa', name: 'Segurança Patrimonial', short: 'Segurança', icon: 'Shield',
    category: 'Segurança', accent: '#e39a80',
    description: 'Vigilância, seguro e controle de perdas: protege ativos e segura a insatisfação.',
    levels: [b(3_400_000, 7, 3, 0, 2), b(6_200_000, 12, 6, 0, 3), b(10_400_000, 20, 9, 0, 4)],
    production: {}, consumption: {}, upkeep: { creditos: 62_000 }, jobs: 3, defense: 18,
    techUnlock: { 3: 'es3' }, effect: '+18 de proteção e −0,8 de insatisfação/mês por nível.',
  },
  logistica: {
    key: 'logistica', name: 'Malha Logística', short: 'Logística', icon: 'Truck',
    category: 'Logística', accent: '#b7b3a1',
    description: 'Entregas mais rápidas: seus negócios neste país vendem mais.',
    levels: [b(3_100_000, 6, 3, 0, 2), b(5_600_000, 11, 5, 0, 3), b(9_200_000, 18, 8, 0, 4)],
    production: {}, consumption: {}, upkeep: { creditos: 54_000 }, jobs: 3,
    slotsBonus: 2, localProductionBonus: 0.05,
    techUnlock: { 3: 'lg2' }, effect: '+4% de receita dos negócios do país, +2 espaços e +5% produção local por nível.',
  },
};

export const BUILDING_ORDER: BuildingKey[] = [
  'fazenda', 'extratora', 'usina', 'industria', 'entreposto',
  'administrativo', 'pesquisa', 'defesa', 'logistica',
];

// ── Technology ──────────────────────────────────────────────────────────────

export interface TechEffects {
  production?: Partial<Flow>;
  globalProduction?: number;
  tradeMult?: number;
  sellMult?: number;
  expansionCostMult?: number;
  expansionInfluenceMult?: number;
  maxProjects?: number;
  slotsBonus?: number;
  defenseMult?: number;
  operationsMult?: number;
  unrestReduction?: number;
  relationGainMult?: number;
  influencePerCycle?: number;
  adminCapacity?: number;
  industryEnergyMult?: number;
}

export type { TechBranch };

export interface TechDef {
  id: TechId;
  branch: TechBranch;
  tier: number;
  name: string;
  icon: string;
  description: string;
  cost: { conhecimento: number; creditos: number };
  requires: TechId[];
  effects: TechEffects;
  unlocks?: { building: BuildingKey; level: number }[];
  benefits: string[];
}

export const TECH_BRANCHES: Record<TechBranch, { name: string; icon: string; color: string; description: string }> = {
  economia: { name: 'Mercados', icon: 'Coins', color: '#e4bd72', description: 'Preços, crédito e receita.' },
  industria: { name: 'Indústria', icon: 'Factory', color: '#c6a5ea', description: 'Extração, manufatura e escala.' },
  logistica: { name: 'Logística', icon: 'Route', color: '#8fbfa5', description: 'Rotas, capacidade e integração.' },
  estado: { name: 'Gestão', icon: 'Scale', color: '#8fb4f5', description: 'Administração, acordos e segurança.' },
};

export const TECHS: Record<TechId, TechDef> = {
  ec1: {
    id: 'ec1', branch: 'economia', tier: 1, name: 'Mercados Abertos', icon: 'Coins',
    description: 'Feiras permanentes e câmaras de comércio dão liquidez à economia.',
    cost: { conhecimento: 12, creditos: 900_000 }, requires: [],
    effects: { tradeMult: 0.12, production: { creditos: 0.04 } },
    unlocks: [{ building: 'entreposto', level: 3 }],
    benefits: ['+12% de receita comercial', '+4% de receita urbana', 'Entreposto nível III'],
  },
  ec2: {
    id: 'ec2', branch: 'economia', tier: 2, name: 'Agricultura Intensiva', icon: 'Wheat',
    description: 'Irrigação planejada e rotação de culturas elevam a produtividade rural.',
    cost: { conhecimento: 26, creditos: 1_800_000 }, requires: ['ec1'],
    effects: { production: { alimentos: 0.2 } },
    unlocks: [{ building: 'fazenda', level: 3 }],
    benefits: ['+20% receita agrícola', 'Fazendas nível III'],
  },
  ec3: {
    id: 'ec3', branch: 'economia', tier: 3, name: 'Crédito Corporativo', icon: 'Landmark',
    description: 'Linhas de crédito e câmbio estável reduzem o custo de crescer.',
    cost: { conhecimento: 44, creditos: 3_050_000 }, requires: ['ec2'],
    effects: { production: { creditos: 0.12 }, expansionCostMult: -0.12 },
    benefits: ['+12% de receita urbana', '−12% custo de expansão'],
  },
  ec4: {
    id: 'ec4', branch: 'economia', tier: 4, name: 'Comércio Global', icon: 'Ship',
    description: 'Rotas marítimas conectam sua rede aos mercados além do horizonte.',
    cost: { conhecimento: 68, creditos: 4_950_000 }, requires: ['ec3'],
    effects: { tradeMult: 0.18, operationsMult: 0.04 },
    benefits: ['+18% de receita comercial', '+4% receita de negócios'],
  },
  in1: {
    id: 'in1', branch: 'industria', tier: 1, name: 'Metalurgia Avançada', icon: 'Flame',
    description: 'Fornalhas de alta temperatura multiplicam o rendimento das jazidas.',
    cost: { conhecimento: 14, creditos: 1_100_000 }, requires: [],
    effects: { production: { materias: 0.15 } },
    unlocks: [{ building: 'extratora', level: 3 }],
    benefits: ['+15% receita de mineração', 'Extração nível III'],
  },
  in2: {
    id: 'in2', branch: 'industria', tier: 2, name: 'Redes Inteligentes', icon: 'Zap',
    description: 'Distribuição elétrica adaptativa reduz perdas e aumenta a oferta.',
    cost: { conhecimento: 28, creditos: 2_050_000 }, requires: ['in1'],
    effects: { production: { creditos: 0.06 } },
    unlocks: [{ building: 'usina', level: 3 }],
    benefits: ['+6% receita urbana', 'Centro de distribuição nível III'],
  },
  in3: {
    id: 'in3', branch: 'industria', tier: 3, name: 'Automação Pesada', icon: 'Bot',
    description: 'Braços mecânicos e controle de processos elevam a escala industrial.',
    cost: { conhecimento: 46, creditos: 3_500_000 }, requires: ['in2'],
    effects: { production: { bens: 0.22 } },
    unlocks: [{ building: 'industria', level: 3 }],
    benefits: ['+22% receita industrial', 'Indústria nível III'],
  },
  in4: {
    id: 'in4', branch: 'industria', tier: 4, name: 'Complexos Siderúrgicos', icon: 'Blocks',
    description: 'Cadeias integradas de aço e polímeros reduzem perdas e ampliam a oferta.',
    cost: { conhecimento: 70, creditos: 5_300_000 }, requires: ['in3'],
    effects: { production: { materias: 0.14, bens: 0.1 } },
    benefits: ['+14% receita de mineração', '+10% receita industrial'],
  },
  lg1: {
    id: 'lg1', branch: 'logistica', tier: 1, name: 'Estradas Troncais', icon: 'Route',
    description: 'Uma rede viária contínua encurta distâncias entre as países.',
    cost: { conhecimento: 13, creditos: 1_000_000 }, requires: [],
    effects: { globalProduction: 0.08 },
    benefits: ['+8% de produção em todas as países'],
  },
  lg2: {
    id: 'lg2', branch: 'logistica', tier: 2, name: 'Ferrovias Continentais', icon: 'TrainFront',
    description: 'Trens de carga ligam a capital às fronteiras e reduzem o custo de integração.',
    cost: { conhecimento: 25, creditos: 1_850_000 }, requires: ['lg1'],
    effects: { expansionCostMult: -0.25, maxProjects: 1 },
    unlocks: [{ building: 'logistica', level: 3 }],
    benefits: ['−25% custo de expansão', '+1 projeto simultâneo', 'Logística nível III'],
  },
  lg3: {
    id: 'lg3', branch: 'logistica', tier: 3, name: 'Portos Livres', icon: 'Anchor',
    description: 'Entrepostos francos atraem mercadores de todo o mundo.',
    cost: { conhecimento: 40, creditos: 3_000_000 }, requires: ['lg2'],
    effects: { tradeMult: 0.1, operationsMult: 0.05 },
    benefits: ['+10% receita comercial', '+5% receita de negócios'],
  },
  lg4: {
    id: 'lg4', branch: 'logistica', tier: 4, name: 'Malha Integrada', icon: 'Network',
    description: 'Uma malha única de transporte e dados torna toda a país mais produtiva.',
    cost: { conhecimento: 66, creditos: 4_700_000 }, requires: ['lg3'],
    effects: { globalProduction: 0.1, slotsBonus: 1 },
    benefits: ['+10% de produção global', '+1 espaço construível por país'],
  },
  es1: {
    id: 'es1', branch: 'estado', tier: 1, name: 'Gestão Integrada', icon: 'Scale',
    description: 'Processos unificados e equipes treinadas dão alcance à companhia.',
    cost: { conhecimento: 15, creditos: 1_200_000 }, requires: [],
    effects: { unrestReduction: 0.2, adminCapacity: 1 },
    unlocks: [{ building: 'administrativo', level: 3 }],
    benefits: ['−20% insatisfação', '+1 países que sua equipe cuida', 'Administração nível III'],
  },
  es2: {
    id: 'es2', branch: 'estado', tier: 2, name: 'Relações Institucionais', icon: 'Handshake',
    description: 'Uma mesa de relações habilidosa transforma concessões pequenas em acordos duradouros.',
    cost: { conhecimento: 30, creditos: 2_200_000 }, requires: ['es1'],
    effects: { relationGainMult: 0.5, expansionCostMult: -0.1 },
    benefits: ['+50% ganho de relações', '−10% custo de expansão'],
  },
  es3: {
    id: 'es3', branch: 'estado', tier: 3, name: 'Gestão de Risco', icon: 'Shield',
    description: 'Auditoria, seguro e compliance reduzem perdas e protegem a receita.',
    cost: { conhecimento: 48, creditos: 3_650_000 }, requires: ['es2'],
    effects: { defenseMult: 0.25, unrestReduction: 0.12, operationsMult: 0.06 },
    unlocks: [{ building: 'defesa', level: 3 }],
    benefits: ['+25% proteção patrimonial', '−12% insatisfação', '+6% receita operacional', 'Segurança nível III'],
  },
  es4: {
    id: 'es4', branch: 'estado', tier: 4, name: 'Conselho de Administração', icon: 'Crown',
    description: 'O mercado reconhece sua governança. A companhia vira instituição global.',
    cost: { conhecimento: 72, creditos: 5_450_000 }, requires: ['es3'],
    effects: { operationsMult: 0.04, adminCapacity: 1 },
    unlocks: [{ building: 'pesquisa', level: 3 }],
    benefits: ['+4% receita de negócios', '+1 países que sua equipe cuida', 'P&D nível III'],
  },
};

export const TECH_ORDER: TechId[] = [
  'ec1', 'ec2', 'ec3', 'ec4',
  'in1', 'in2', 'in3', 'in4',
  'lg1', 'lg2', 'lg3', 'lg4',
  'es1', 'es2', 'es3', 'es4',
];

// ── Factions ────────────────────────────────────────────────────────────────

export interface FactionDef {
  id: FactionId;
  name: string;
  short: string;
  epithet: string;
  leader: string;
  motto: string;
  description: string;
  color: string;
  colorSoft: string;
  personality: Personality;
  capitalName: string;
  aggression: number;
  expansionBias: number;
  industryBias: number;
  techBias: number;
  tradeBias: number;
  diplomacyBias: number;
  relationBaseline: number;
  emblem: string;
}

export const FACTIONS: Record<FactionId, FactionDef> = {
  concordia: {
    id: 'concordia', name: 'Grupo Concórdia', short: 'Concórdia', epithet: 'Grupo de negócios e serviços',
    leader: 'Diretoria de Lisboa', motto: 'Crescer sem perder o lastro.',
    description: 'Grupo de negócios e serviços e serviços nascida no estuário do Tejo. Prefere contratos longos, logística e crédito barato à competição predatória.',
    color: '#10b981', colorSoft: '#065f46', personality: 'mercantil', capitalName: 'Lisboa',
    aggression: 0.3, expansionBias: 0.7, industryBias: 0.7, techBias: 0.75, tradeBias: 0.9,
    diplomacyBias: 0.8, relationBaseline: 0, emblem: 'compass',
  },
  aurelia: {
    id: 'aurelia', name: 'Aurélia Capital', short: 'Aurélia', epithet: 'Banco de investimento',
    leader: 'Comitê Executivo de Roma', motto: 'Todo acordo tem seu preço justo.',
    description: 'Banco de investimento e mesa de câmbio em Roma. Compra participações antes que o mercado perceba e transforma informação em margem.',
    color: '#f59e0b', colorSoft: '#92400e', personality: 'tecnocrata', capitalName: 'Roma',
    aggression: 0.22, expansionBias: 0.55, industryBias: 0.55, techBias: 0.95, tradeBias: 0.95,
    diplomacyBias: 0.9, relationBaseline: 14, emblem: 'coin',
  },
  kestrel: {
    id: 'kestrel', name: 'Kestrel Indústrias', short: 'Kestrel', epithet: 'Consórcio industrial',
    leader: 'Diretoria de Londres', motto: 'O futuro é fundido, não herdado.',
    description: 'Consórcio de fundições, máquinas e manufatura sediado em Londres. Mede força em toneladas de aço e capacidade instalada.',
    color: '#8b5cf6', colorSoft: '#5b21b6', personality: 'industrial', capitalName: 'Londres',
    aggression: 0.4, expansionBias: 0.72, industryBias: 0.95, techBias: 0.85, tradeBias: 0.55,
    diplomacyBias: 0.55, relationBaseline: 2, emblem: 'anvil',
  },
  vantor: {
    id: 'vantor', name: 'Vantor Logística', short: 'Vantor', epithet: 'Operadora logística',
    leader: 'Diretoria de Ancara', motto: 'A rota é o ativo.',
    description: 'Operadora de portos, ferrovias e frotas nascida no Bósforo. Cresce fechando corredores e comprando concorrentes.',
    color: '#ef4444', colorSoft: '#991b1b', personality: 'expansionista', capitalName: 'Ancara',
    aggression: 0.85, expansionBias: 0.82, industryBias: 0.6, techBias: 0.45, tradeBias: 0.35,
    diplomacyBias: 0.25, relationBaseline: -12, emblem: 'sword',
  },
};

export const AI_FACTIONS: FactionId[] = ['aurelia', 'kestrel', 'vantor'];

// ── Objectives & market ─────────────────────────────────────────────────────

export interface ObjectiveDef {
  id: string;
  title: string;
  description: string;
  target: number;
  unit: string;
  icon: string;
  hint: string;
}

export const OBJECTIVES: ObjectiveDef[] = [
  {
    id: 'capital', title: 'Sede forte', target: 60, unit: 'nível da cidade',
    description: 'Melhore a cidade da sede até o nível 60.',
    icon: 'Landmark',
    hint: 'Construa melhorias do país da sede, como logística e administração.',
  },
  {
    id: 'operacoes', title: 'Rede de negócios', target: 8, unit: 'negócios',
    description: 'Abra 8 negócios em cidades diferentes.',
    icon: 'Building2',
    hint: 'Comece pequeno e abra negócios maiores nas cidades dos seus países.',
  },
  {
    id: 'expansoes', title: 'Negócios que crescem', target: 4, unit: 'melhorias',
    description: 'Faça 4 melhorias nos seus negócios.',
    icon: 'Blocks',
    hint: 'Em Meus negócios, amplie o prédio, a equipe, o marketing ou a qualidade.',
  },
  {
    id: 'territorios', title: 'Presença internacional', target: 6, unit: 'países',
    description: 'Tenha licença para operar em pelo menos 6 países.',
    icon: 'Map',
    hint: 'Clique em qualquer país neutro no mapa e pague a licença. Vizinho é mais barato.',
  },
  {
    id: 'receita', title: 'Receita consolidada', target: 8_000_000, unit: 'R$/mês',
    description: 'Alcance R$ 8 milhões de receita por mês.',
    icon: 'Coins',
    hint: 'Some negócios, infraestrutura e acordos. Cidades grandes e participação alta rendem mais.',
  },
  {
    id: 'tecnologia', title: 'Vantagem tecnológica', target: 7, unit: 'tecnologias',
    description: 'Pesquise 7 tecnologias.',
    icon: 'FlaskConical',
    hint: 'Centros de P&D geram receita e reduzem o custo de pesquisa. Cada ramo abre caminhos diferentes.',
  },
  {
    id: 'relevancia', title: 'Grupo gigante', target: 220, unit: 'pontos',
    description: 'Alcance 220 pontos de tamanho do grupo.',
    icon: 'Award',
    hint: 'Pontos somam países, negócios, receita, pesquisas e acordos.',
  },
  {
    id: 'acordos', title: 'Rede de parcerias', target: 2, unit: 'companhias',
    description: 'Tenha um acordo ativo com 2 companhias.',
    icon: 'Handshake',
    hint: 'Presentes e acordos comerciais elevam relações. Tréguas de concorrência contam para o objetivo.',
  },
];

/** Valor de referência de cada insumo dentro do caixa da companhia. */
export const RESOURCE_VALUE: Record<ResourceKey, number> = {
  creditos: 1,
  alimentos: 28_000,
  energia: 44_000,
  materias: 52_000,
  bens: 118_000,
  influencia: 80_000,
  conhecimento: 170_000,
};

export const MARKET_BASE: Record<MarketKey, number> = {
  alimentos: 26_000, energia: 42_000, materias: 50_000, bens: 115_000,
};

export const MARKET_LABELS: Record<MarketKey, string> = {
  alimentos: 'Alimentos', energia: 'Energia', materias: 'Matérias-primas', bens: 'Bens industriais',
};

export const STARTING_STOCKS: Stocks = {
  creditos: START_CASH,
  alimentos: 0,
  energia: 0,
  materias: 0,
  bens: 0,
  influencia: 0,
  conhecimento: 0,
};

export const RANKS = [
  { min: 0, name: 'Companhia Emergente', note: 'Ainda uma voz entre muitas.' },
  { min: 120, name: 'Grupo Regional', note: 'Seu nome começa a pesar nas negociações.' },
  { min: 220, name: 'Grupo Continental', note: 'Presença consolidada em vários mercados.' },
  { min: 330, name: 'Líder Global', note: 'A companhia dita o ritmo do mercado.' },
];


// ── Unidades de negócio ─────────────────────────────────────────────────────

export interface SectorDef {
  key: SectorKey;
  name: string;
  short: string;
  icon: string;
  color: string;
  description: string;
  revenue: number;
  supplyCost?: number;
  networkBonus?: number;
  portBonus?: number;
  cost: number;
  margin: number;
  /** Pontos de tamanho do grupo necessários. */
  relevance: number;
  /** Negócios abertos necessários para liberar este tipo. */
  unlockBusinesses: number;
}

export const SECTORS: Record<SectorKey, SectorDef> = {
  quiosque: { key:'quiosque', name:'Carrinho de comida', short:'Carrinho', icon:'Utensils', color:'#f97316', description:'Comece pequeno: comida rápida num ponto movimentado.', revenue:0.16, cost:320_000, margin:0.42, relevance:0, unlockBusinesses:0 },
  cafe: { key:'cafe', name:'Café', short:'Café', icon:'Coffee', color:'#b45309', description:'Café, lanches e clientes fiéis do bairro.', revenue:0.25, cost:650_000, margin:0.4, relevance:0, unlockBusinesses:0 },
  varejo: { key:'varejo', name:'Loja de bairro', short:'Loja', icon:'Store', color:'#eab308', description:'Loja de rua para vender produtos do dia a dia.', revenue:0.42, cost:1_250_000, margin:0.36, relevance:0, unlockBusinesses:0 },
  restaurante: { key:'restaurante', name:'Restaurante', short:'Restaurante', icon:'UtensilsCrossed', color:'#ef4444', description:'Mesas, cozinha própria e ticket maior que o carrinho.', revenue:0.58, cost:2_100_000, margin:0.37, relevance:0, unlockBusinesses:2 },
  farmacia: { key:'farmacia', name:'Farmácia', short:'Farmácia', icon:'Pill', color:'#22c55e', description:'Remédios e cuidados com venda estável.', revenue:0.66, cost:2_600_000, margin:0.38, relevance:0, unlockBusinesses:3 },
  academia: { key:'academia', name:'Academia', short:'Academia', icon:'Dumbbell', color:'#06b6d4', description:'Mensalidades recorrentes e aulas extras.', revenue:0.74, cost:3_200_000, margin:0.42, relevance:0, unlockBusinesses:3 },
  mercado: { key:'mercado', name:'Mercado', short:'Mercado', icon:'ShoppingBasket', color:'#84cc16', description:'Comida e produtos para a cidade inteira.', revenue:0.98, cost:5_200_000, margin:0.32, relevance:0, unlockBusinesses:4 },
  fazenda: { key:'fazenda', name:'Fazenda', short:'Fazenda', icon:'Wheat', color:'#65a30d', description:'Produção agrícola com venda previsível.', revenue:0.95, cost:3_400_000, margin:0.3, relevance:0, unlockBusinesses:4 },
  escritorio: { key:'escritorio', name:'Escritório de serviços', short:'Escritório', icon:'BriefcaseBusiness', color:'#38bdf8', description:'Serviços para empresas, com margem alta.', revenue:1.05, cost:6_500_000, margin:0.48, relevance:35, unlockBusinesses:5 },
  hotel: { key:'hotel', name:'Hotel', short:'Hotel', icon:'BedDouble', color:'#a855f7', description:'Diárias, eventos e turistas na cidade.', revenue:1.3, cost:9_000_000, margin:0.42, relevance:45, unlockBusinesses:6 },
  financas: { key:'financas', name:'Banco e seguros', short:'Banco', icon:'Landmark', color:'#60a5fa', description:'Crédito e seguros. Rende mais conforme sua rede cresce.', revenue:1.12, networkBonus:0.05, cost:10_500_000, margin:0.46, relevance:60, unlockBusinesses:7 },
  industria: { key:'industria', name:'Fábrica', short:'Fábrica', icon:'Factory', color:'#c084fc', description:'Produz em escala e vende para outras empresas.', revenue:1.5, supplyCost:0.05, cost:11_000_000, margin:0.42, relevance:55, unlockBusinesses:7 },
  shopping: { key:'shopping', name:'Shopping center', short:'Shopping', icon:'ShoppingBag', color:'#ec4899', description:'Muitas lojas num só lugar, com aluguel e vendas.', revenue:2.05, cost:18_000_000, margin:0.42, relevance:80, unlockBusinesses:8 },
  porto: { key:'porto', name:'Porto', short:'Porto', icon:'Ship', color:'#0ea5e9', description:'Terminal de cargas. Também melhora seus outros negócios no país.', revenue:1.8, portBonus:0.05, cost:14_000_000, margin:0.4, relevance:70, unlockBusinesses:8 },
  fabrica: { key:'fabrica', name:'Fábrica de automóveis', short:'Automóveis', icon:'Car', color:'#f87171', description:'Linha de montagem gigante. Precisa de uma fábrica no mesmo país.', revenue:3.1, supplyCost:0.09, cost:32_000_000, margin:0.4, relevance:110, unlockBusinesses:10 },
};

export const SECTOR_ORDER: SectorKey[] = ['quiosque','cafe','varejo','restaurante','farmacia','academia','mercado','fazenda','escritorio','hotel','financas','industria','shopping','porto','fabrica'];

export interface ImprovementDef {
  key: 'team' | 'marketing' | 'quality';
  name: string;
  icon: string;
  description: string;
  revenuePerLevel: number;
  costFactor: number;
}

export const IMPROVEMENTS: ImprovementDef[] = [
  { key:'team', name:'Equipe', icon:'Users', description:'Mais gente atendendo: vende mais, sem fila.', revenuePerLevel:0.09, costFactor:0.07 },
  { key:'marketing', name:'Marketing', icon:'Megaphone', description:'Anúncios e promoções trazem clientes novos.', revenuePerLevel:0.11, costFactor:0.09 },
  { key:'quality', name:'Qualidade', icon:'Sparkles', description:'Produto melhor, preço melhor e cliente voltando.', revenuePerLevel:0.13, costFactor:0.12 },
];
export const MAX_IMPROVEMENT = 3;

// ── Expansões das negócios ──────────────────────────────────────────────────

export interface UnitExpansionDef {
  key: string;
  name: string;
  short: string;
  description: string;
  /** Fração de receita adicionada ao resultado da negócio. */
  revenue: number;
  /** Fração de manutenção adicionada (só construção). */
  upkeep?: number;
  /** Fração de insumos adicionada (ramos industriais). */
  supply?: number;
  /** Peso extra na participação de mercado (só construção). */
  presence?: number;
}

/** Três degraus físicos: a negócio nasce pequena e ganha área construída. */
export const UNIT_BUILD_STEPS: UnitExpansionDef[] = [
  {
    key: 'ampliacao', name: 'Ampliação da área', short: 'Ampliação',
    description: 'Mais área construída, pátio próprio e um segundo turno de operação.',
    revenue: 0.12, upkeep: 0.06, presence: 0.3,
  },
  {
    key: 'complexo', name: 'Complexo próprio', short: 'Complexo',
    description: 'Prédio administrativo, docas e estacionamento no mesmo terreno.',
    revenue: 0.2, upkeep: 0.1, presence: 0.55,
  },
  {
    key: 'ancora', name: 'Unidade âncora', short: 'Âncora',
    description: 'Marco da companhia na cidade: vitrine, centro logístico e diretoria regional.',
    revenue: 0.3, upkeep: 0.14, presence: 0.8,
  },
];

/** Custo base das expansões físicas, como múltiplo do custo de abertura. */
export const UNIT_BUILD_COST = [0.1, 0.2, 0.36];
/** Custo base das expansões de negócio, como múltiplo do custo de abertura. */
export const UNIT_RANGE_COST = [0.06, 0.12, 0.22];

/**
 * Expansões do ramo de negócio: cada linha acrescenta uma fonte de receita
 * concreta ao mesmo endereço. Ramos industriais também compram mais insumos.
 */
export const UNIT_RANGE_STEPS: Partial<Record<SectorKey, UnitExpansionDef[]>> = {
  fazenda: [
    { key: 'irrigacao', name: 'Irrigação própria', short: 'Irrigação', description: 'Segunda safra no ano e menos dependência do clima.', revenue: 0.16 },
    { key: 'embalagem', name: 'Casa de embalagem', short: 'Embalagem', description: 'Classifica e embala a produção antes de vender.', revenue: 0.22 },
    { key: 'frigorifico', name: 'Frigorífico', short: 'Frigorífico', description: 'Cadeia de frio e cortes premium para o varejo.', revenue: 0.3 },
  ],
  varejo: [
    { key: 'sortimento', name: 'Sortimento ampliado', short: 'Sortimento', description: 'Mais categorias na prateleira e compra em volume.', revenue: 0.16 },
    { key: 'clube', name: 'Clube de assinatura', short: 'Clube', description: 'Receita recorrente dos clientes fiéis da rede.', revenue: 0.22 },
    { key: 'centro', name: 'Centro de distribuição', short: 'Centro', description: 'Reposição rápida e marcas próprias nas lojas.', revenue: 0.3 },
  ],
  porto: [
    { key: 'guindastes', name: 'Guindastes de pátio', short: 'Guindastes', description: 'Menos espera por navio e mais carga movimentada.', revenue: 0.16 },
    { key: 'frio', name: 'Armazém frigorificado', short: 'Armazém frio', description: 'Cargas refrigeradas, de maior valor por tonelada.', revenue: 0.22 },
    { key: 'conteineres', name: 'Terminal de contêineres', short: 'Contêineres', description: 'Escala para navios oceânicos e rotas longas.', revenue: 0.3 },
  ],
  industria: [
    { key: 'segunda-linha', name: 'Segunda linha', short: '2ª linha', description: 'Outro turno e outra linha no mesmo galpão.', revenue: 0.16, supply: 0.06 },
    { key: 'automacao', name: 'Automação de célula', short: 'Automação', description: 'Menos retrabalho, mais margem por peça.', revenue: 0.22, supply: 0.06 },
    { key: 'fornecedores', name: 'Parque de fornecedores', short: 'Fornecedores', description: 'Insumos comprados em escala ao lado da planta.', revenue: 0.3, supply: 0.06 },
  ],
  fabrica: [
    { key: 'modelos', name: 'Linha de modelos', short: 'Modelos', description: 'Segundo modelo na mesma plataforma.', revenue: 0.16, supply: 0.06 },
    { key: 'engenharia', name: 'Centro de engenharia', short: 'Engenharia', description: 'Plataforma própria, protótipos e testes.', revenue: 0.22, supply: 0.06 },
    { key: 'exportacao', name: 'Plataforma de exportação', short: 'Exportação', description: 'Veículos embarcados para outros continentes.', revenue: 0.3, supply: 0.06 },
  ],
  financas: [
    { key: 'cambio', name: 'Mesa de câmbio', short: 'Câmbio', description: 'Operações internacionais e hedge para clientes.', revenue: 0.16 },
    { key: 'seguros', name: 'Seguros próprios', short: 'Seguros', description: 'Prêmios recorrentes sobre a carteira da rede.', revenue: 0.22 },
    { key: 'credito', name: 'Crédito estruturado', short: 'Crédito', description: 'Financia fornecedores e cobra spread.', revenue: 0.3 },
  ],
};


const genericRange = (a:string,b:string,c:string): UnitExpansionDef[] => [
  {key:'linha-1',name:a,short:a,description:'Nova fonte de receita no mesmo endereço.',revenue:0.16},
  {key:'linha-2',name:b,short:b,description:'Mais clientes e ticket maior.',revenue:0.22},
  {key:'linha-3',name:c,short:c,description:'A marca vira referência na cidade.',revenue:0.3},
];
UNIT_RANGE_STEPS.quiosque = genericRange('Cardápio maior','Delivery','Ponto coberto');
UNIT_RANGE_STEPS.cafe = genericRange('Forno próprio','Brunch','Marca de café');
UNIT_RANGE_STEPS.restaurante = genericRange('Salão maior','Delivery','Chef convidado');
UNIT_RANGE_STEPS.farmacia = genericRange('Perfumaria','Entrega rápida','Clínica popular');
UNIT_RANGE_STEPS.academia = genericRange('Aulas em grupo','Personal','Loja fitness');
UNIT_RANGE_STEPS.mercado = genericRange('Açougue e padaria','Delivery','Marca própria');
UNIT_RANGE_STEPS.escritorio = genericRange('Novos serviços','Filial digital','Contratos grandes');
UNIT_RANGE_STEPS.hotel = genericRange('Restaurante do hotel','Eventos','Spa');
UNIT_RANGE_STEPS.shopping = genericRange('Cinema','Praça de alimentação','Torre de escritórios');
export const MAX_UNIT_BUILD = UNIT_BUILD_STEPS.length;
export const MAX_UNIT_RANGE = 3;

// ── Expansões da sede ───────────────────────────────────────────────────────

export interface HqStageDef {
  key: string;
  name: string;
  description: string;
  /** Pisos exibidos na maquete. */
  floors: number;
  /** Altura em metros para a cena 3D. */
  height: number;
  /** Bônus de comércio nas negócios da cidade-sede. */
  commerce: number;
  /** Vagas administrativas extras. */
  admin: number;
  /** Custo da expansão que leva a este estágio (0 no estágio inicial). */
  cost: number;
}

export const HQ_STAGES: HqStageDef[] = [
  {
    key: 'compacto', name: 'Escritório compacto',
    description: 'Uma sala, um balcão e a primeira vitrine da companhia na cidade.',
    floors: 3, height: 14, commerce: 0, admin: 0, cost: 0,
  },
  {
    key: 'corporativa', name: 'Sede corporativa',
    description: 'Pisos próprios, recepção e sala de diretoria para receber parceiros.',
    floors: 8, height: 34, commerce: 0.08, admin: 0, cost: 7_000_000,
  },
  {
    key: 'torre', name: 'Torre administrativa',
    description: 'Torre com fachada de vidro, auditório e central de operações.',
    floors: 14, height: 66, commerce: 0.14, admin: 1, cost: 26_000_000,
  },
  {
    key: 'matriz', name: 'Complexo matriz',
    description: 'Campus matriz com heliponto, jardins e o centro de comando do grupo.',
    floors: 20, height: 98, commerce: 0.22, admin: 1, cost: 68_000_000,
  },
];

export const MAX_HQ_BUILD = HQ_STAGES.length - 1;
