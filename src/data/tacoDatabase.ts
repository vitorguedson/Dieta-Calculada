import tacoOfficialRaw from './tacoOfficial.json';
import { FoodItem, NovaGroup } from '../types';

interface RawOfficialTaco {
  id: number;
  name: string;
  category: string;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
  sodium: number;
  calcium: number;
  iron: number;
  potassium: number;
  vitC: number;
  satFat: number;
  nova: number;
}

export interface TacoFood {
  id: string;
  tacoId?: number;
  name: string;
  aliases: string[];
  category: string;
  kcalPer100g: number;
  proteinPer100g: number;
  carbsPer100g: number;
  fatPer100g: number;
  fiberPer100g: number;
  sodiumMgPer100g: number;
  sugarPer100g: number;
  calciumMgPer100g: number;
  ironMgPer100g: number;
  potassiumMgPer100g: number;
  vitaminCMgPer100g: number;
  novaGroup: NovaGroup;
  defaultPortionGrams: number;
  defaultPortionLabel: string;
  isEverydayPopular?: boolean;
  unitGrams?: {
    unidade?: number;
    colher?: number;
    concha?: number;
    fatia?: number;
    xicara?: number;
    scoop?: number;
    file?: number;
    pote?: number;
  };
}

export function normalizeText(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[,.;:()\-_/]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

// High-frequency Brazilian synonyms mapped to 100% verified official TACO IDs (4ª ed. NEPA/UNICAMP)
const OFFICIAL_TACO_SYNONYMS: Record<
  number,
  { aliases: string[]; portionGrams?: number; portionLabel?: string; unitGrams?: TacoFood['unitGrams'] }
> = {
  1: { aliases: ['arroz integral', 'arroz integral cozido'], portionGrams: 120, portionLabel: '4 col. sopa (120g)', unitGrams: { colher: 30, xicara: 160 } },
  3: { aliases: ['arroz', 'arroz branco', 'arroz branco cozido', 'arroz cozido'], portionGrams: 120, portionLabel: '4 col. sopa (120g)', unitGrams: { colher: 30, xicara: 160 } },
  7: { aliases: ['aveia', 'aveia em flocos', 'mingau de aveia'], portionGrams: 40, portionLabel: '3 col. sopa (40g)', unitGrams: { colher: 15, xicara: 80 } },
  52: { aliases: ['pao integral', 'pao de forma integral', 'pao de forma'], portionGrams: 50, portionLabel: '2 fatias (50g)', unitGrams: { fatia: 25, unidade: 25 } },
  53: { aliases: ['pao', 'pao frances', 'paozinho', 'pao de sal'], portionGrams: 50, portionLabel: '1 unidade (50g)', unitGrams: { unidade: 50 } },
  78: { aliases: ['salada', 'salada verde', 'alface', 'folhas'], portionGrams: 80, portionLabel: '1 prato de salada (80g)', unitGrams: { unidade: 80, xicara: 50 } },
  88: { aliases: ['batata doce', 'batata-doce', 'batata doce cozida'], portionGrams: 150, portionLabel: '1 porção média (150g)', unitGrams: { unidade: 150, colher: 35 } },
  91: { aliases: ['batata', 'batata inglesa', 'batata cozida', 'pure de batata'], portionGrams: 160, portionLabel: '1 porção média (160g)', unitGrams: { unidade: 120, colher: 40 } },
  100: { aliases: ['brocolis', 'brocolis cozido'], portionGrams: 90, portionLabel: '1 xícara cheia (90g)', unitGrams: { xicara: 90, colher: 25 } },
  129: { aliases: ['mandioca', 'aipim', 'macaxeira', 'mandioca cozida'], portionGrams: 120, portionLabel: '2 pedaços médios (120g)', unitGrams: { unidade: 60 } },
  163: { aliases: ['abacate', 'avocado'], portionGrams: 80, portionLabel: '3 col. sopa (80g)', unitGrams: { colher: 30, unidade: 150 } },
  182: { aliases: ['banana', 'banana prata', 'banana nanica'], portionGrams: 90, portionLabel: '1 unidade média (90g)', unitGrams: { unidade: 90 } },
  222: { aliases: ['maca', 'maca fuji', 'maca gala'], portionGrams: 130, portionLabel: '1 unidade média (130g)', unitGrams: { unidade: 130 } },
  226: { aliases: ['mamao', 'mamao papaia'], portionGrams: 150, portionLabel: '1/2 unidade (150g)', unitGrams: { fatia: 120, unidade: 300 } },
  239: { aliases: ['morango', 'morangos', 'frutas vermelhas'], portionGrams: 120, portionLabel: '1 xícara (120g)', unitGrams: { unidade: 15, xicara: 120 } },
  260: { aliases: ['azeite', 'azeite de oliva', 'fio de azeite'], portionGrams: 10, portionLabel: '1 col. sopa (10g)', unitGrams: { colher: 10, unidade: 8 } },
  277: { aliases: ['atum', 'lata de atum'], portionGrams: 120, portionLabel: '1 lata drenada (120g)', unitGrams: { unidade: 120, colher: 25 } },
  317: { aliases: ['salmao', 'salmao grelhado', 'posta de salmao'], portionGrams: 150, portionLabel: '1 posta média (150g)', unitGrams: { file: 150, unidade: 150 } },
  337: { aliases: ['contrafile', 'contra file', 'bife', 'alcatra', 'carne bovina'], portionGrams: 150, portionLabel: '1 bife médio (150g)', unitGrams: { file: 150, unidade: 150 } },
  377: { aliases: ['patinho', 'carne moida', 'carne', 'patinho grelhado'], portionGrams: 150, portionLabel: '1 porção média (150g)', unitGrams: { file: 150, colher: 30, unidade: 140 } },
  410: { aliases: ['frango', 'peito de frango', 'frango grelhado', 'file de frango', 'frango desfiado'], portionGrams: 150, portionLabel: '1 filé médio (150g)', unitGrams: { file: 150, unidade: 150, colher: 25 } },
  413: { aliases: ['sobrecoxa', 'coxa de frango'], portionGrams: 130, portionLabel: '1 unidade média (130g)', unitGrams: { unidade: 130 } },
  432: { aliases: ['lombo', 'porco', 'lombo suino'], portionGrams: 140, portionLabel: '1 porção média (140g)', unitGrams: { file: 140, fatia: 70 } },
  448: { aliases: ['iogurte', 'iogurte natural'], portionGrams: 170, portionLabel: '1 pote (170g)', unitGrams: { pote: 170, unidade: 170 } },
  457: { aliases: ['leite desnatado', 'leite semidesnatado'], portionGrams: 200, portionLabel: '1 copo (200ml)', unitGrams: { xicara: 200, unidade: 200 } },
  458: { aliases: ['leite', 'leite integral', 'copo de leite', 'cafe com leite'], portionGrams: 200, portionLabel: '1 copo (200ml)', unitGrams: { xicara: 200, unidade: 200 } },
  461: { aliases: ['queijo', 'queijo minas', 'queijo branco'], portionGrams: 40, portionLabel: '1 fatia média (40g)', unitGrams: { fatia: 30, colher: 25 } },
  488: { aliases: ['ovo', 'ovos', 'ovo cozido', 'ovo mexido', 'omelete'], portionGrams: 100, portionLabel: '2 unidades (100g)', unitGrams: { unidade: 50 } },
  490: { aliases: ['ovo frito'], portionGrams: 50, portionLabel: '1 unidade (50g)', unitGrams: { unidade: 50 } },
  542: { aliases: ['macarrao', 'macarrao cozido', 'massa', 'espaguete'], portionGrams: 160, portionLabel: '1 prato fundo (160g)', unitGrams: { colher: 35, xicara: 140 } },
  558: { aliases: ['amendoim', 'pasta de amendoim'], portionGrams: 25, portionLabel: '1 col. sopa cheia (25g)', unitGrams: { colher: 20 } },
  561: { aliases: ['feijao', 'feijao carioca', 'feijao cozido'], portionGrams: 100, portionLabel: '1 concha média (100g)', unitGrams: { concha: 100, colher: 25 } },
  567: { aliases: ['feijao preto', 'feijao preto cozido'], portionGrams: 100, portionLabel: '1 concha média (100g)', unitGrams: { concha: 100, colher: 25 } },
  577: { aliases: ['lentilha', 'lentilha cozida'], portionGrams: 100, portionLabel: '1 concha média (100g)', unitGrams: { concha: 100, colher: 25 } },
  588: { aliases: ['castanha', 'castanhas', 'castanha de caju', 'oleaginosas'], portionGrams: 20, portionLabel: '1 punhado (20g)', unitGrams: { unidade: 5, colher: 15 } },
};

function defaultPortionByCategory(cat: string): { grams: number; label: string; unitGrams: TacoFood['unitGrams'] } {
  switch (cat) {
    case 'Carnes e derivados':
    case 'Pescados e frutos do mar':
      return { grams: 150, label: '1 porção média (150g)', unitGrams: { file: 150, unidade: 150, colher: 30 } };
    case 'Gorduras e óleos':
      return { grams: 10, label: '1 col. sopa (10g)', unitGrams: { colher: 10, unidade: 10 } };
    case 'Nozes e sementes':
      return { grams: 25, label: '1 punhado (25g)', unitGrams: { colher: 15, unidade: 5 } };
    case 'Produtos açucarados':
      return { grams: 30, label: '1 porção pequena (30g)', unitGrams: { colher: 20, unidade: 30 } };
    case 'Bebidas (alcoólicas e não alcoólicas)':
      return { grams: 200, label: '1 copo (200ml)', unitGrams: { xicara: 200, unidade: 200 } };
    case 'Ovos e derivados':
      return { grams: 100, label: '2 unidades (100g)', unitGrams: { unidade: 50 } };
    case 'Leguminosas e derivados':
      return { grams: 100, label: '1 concha (100g)', unitGrams: { concha: 100, colher: 25 } };
    case 'Verduras, hortaliças e derivados':
      return { grams: 90, label: '1 porção (90g)', unitGrams: { xicara: 90, colher: 25, unidade: 90 } };
    case 'Frutas e derivados':
      return { grams: 110, label: '1 unidade média (110g)', unitGrams: { unidade: 110, xicara: 120, fatia: 100 } };
    case 'Leite e derivados':
      return { grams: 100, label: '1 porção (100g)', unitGrams: { fatia: 30, pote: 170, xicara: 200, colher: 25 } };
    default:
      return { grams: 100, label: '1 porção (100g)', unitGrams: { colher: 30, xicara: 150, fatia: 30, unidade: 100 } };
  }
}

function estimateSugarPer100g(r: RawOfficialTaco): number {
  if (r.category === 'Produtos açucarados') return Number((r.carbs * 0.72).toFixed(1));
  if (r.category === 'Frutas e derivados') return Number((r.carbs * 0.65).toFixed(1));
  if (r.category === 'Leite e derivados') return Number(Math.min(r.carbs, 4.8).toFixed(1));
  if (r.nova === 4 && r.carbs > 15) return Number((r.carbs * 0.35).toFixed(1));
  return Number(Math.min(r.carbs, 1.0).toFixed(1));
}

// Convert all 597 official NEPA/UNICAMP TACO foods into our typed TacoFood objects
const OFFICIAL_TACO_LIST: TacoFood[] = (tacoOfficialRaw as RawOfficialTaco[]).map((r) => {
  const syn = OFFICIAL_TACO_SYNONYMS[r.id];
  const fallbackPortion = defaultPortionByCategory(r.category);
  const nova: NovaGroup = r.nova === 2 ? 2 : r.nova === 3 ? 3 : r.nova === 4 ? 4 : 1;

  return {
    id: `taco-${r.id}`,
    tacoId: r.id,
    name: r.name,
    aliases: syn ? syn.aliases : [],
    category: r.category,
    kcalPer100g: r.kcal,
    proteinPer100g: r.protein,
    carbsPer100g: r.carbs,
    fatPer100g: r.fat,
    fiberPer100g: r.fiber,
    sodiumMgPer100g: r.sodium,
    sugarPer100g: estimateSugarPer100g(r),
    calciumMgPer100g: r.calcium,
    ironMgPer100g: r.iron,
    potassiumMgPer100g: r.potassium,
    vitaminCMgPer100g: r.vitC,
    novaGroup: nova,
    defaultPortionGrams: syn?.portionGrams || fallbackPortion.grams,
    defaultPortionLabel: syn?.portionLabel || fallbackPortion.label,
    isEverydayPopular: Boolean(syn),
    unitGrams: syn?.unitGrams || fallbackPortion.unitGrams,
  };
});

// Complementary everyday fitness items absent from the 2011 TACO 4th ed.
const EXTRA_FITNESS_FOODS: TacoFood[] = [
  {
    id: 'extra-whey',
    name: 'Whey Protein Concentrado (80%)',
    aliases: ['whey', 'whey protein', 'proteina em po', 'shake de whey'],
    category: 'Suplementos & Fit',
    kcalPer100g: 400,
    proteinPer100g: 78,
    carbsPer100g: 10,
    fatPer100g: 5.5,
    fiberPer100g: 0.5,
    sodiumMgPer100g: 190,
    sugarPer100g: 4.5,
    calciumMgPer100g: 450,
    ironMgPer100g: 0.5,
    potassiumMgPer100g: 520,
    vitaminCMgPer100g: 0,
    novaGroup: 3,
    defaultPortionGrams: 30,
    defaultPortionLabel: '1 scoop (30g)',
    isEverydayPopular: true,
    unitGrams: { scoop: 30, colher: 15, unidade: 30 },
  },
  {
    id: 'extra-iogurte-proteico',
    name: 'Iogurte proteico (YoPRO / Whey Grego)',
    aliases: ['yopro', 'iogurte proteico', 'grego zero'],
    category: 'Suplementos & Fit',
    kcalPer100g: 68,
    proteinPer100g: 9.4,
    carbsPer100g: 5.8,
    fatPer100g: 0.7,
    fiberPer100g: 0,
    sodiumMgPer100g: 62,
    sugarPer100g: 4.2,
    calciumMgPer100g: 165,
    ironMgPer100g: 0,
    potassiumMgPer100g: 190,
    vitaminCMgPer100g: 0,
    novaGroup: 3,
    defaultPortionGrams: 160,
    defaultPortionLabel: '1 pote (160g)',
    isEverydayPopular: true,
    unitGrams: { pote: 160, unidade: 160 },
  },
  {
    id: 'extra-tapioca',
    name: 'Goma de tapioca hidratada',
    aliases: ['tapioca', 'beiju'],
    category: 'Cereais e derivados',
    kcalPer100g: 240,
    proteinPer100g: 0.2,
    carbsPer100g: 59.6,
    fatPer100g: 0,
    fiberPer100g: 0.3,
    sodiumMgPer100g: 2,
    sugarPer100g: 0.5,
    calciumMgPer100g: 12,
    ironMgPer100g: 0.2,
    potassiumMgPer100g: 18,
    vitaminCMgPer100g: 0,
    novaGroup: 1,
    defaultPortionGrams: 70,
    defaultPortionLabel: '1 tapioca média (70g)',
    isEverydayPopular: true,
    unitGrams: { unidade: 70, colher: 20 },
  },
  {
    id: 'extra-tilapia',
    name: 'Filé de tilápia grelhado',
    aliases: ['tilapia', 'file de tilapia', 'peixe grelhado'],
    category: 'Pescados e frutos do mar',
    kcalPer100g: 128,
    proteinPer100g: 26.2,
    carbsPer100g: 0,
    fatPer100g: 2.7,
    fiberPer100g: 0,
    sodiumMgPer100g: 56,
    sugarPer100g: 0,
    calciumMgPer100g: 14,
    ironMgPer100g: 0.7,
    potassiumMgPer100g: 380,
    vitaminCMgPer100g: 0,
    novaGroup: 1,
    defaultPortionGrams: 150,
    defaultPortionLabel: '1 filé grande (150g)',
    isEverydayPopular: true,
    unitGrams: { file: 150, unidade: 150 },
  },
];

export const TACO_FOODS: TacoFood[] = [...EXTRA_FITNESS_FOODS, ...OFFICIAL_TACO_LIST];

export const OFFICIAL_TACO_COUNT = OFFICIAL_TACO_LIST.length;

export const TACO_CATEGORIES: string[] = [
  'Todos',
  'Suplementos & Fit',
  ...Array.from(new Set(OFFICIAL_TACO_LIST.map((f) => f.category))),
];

export function searchTacoFoods(query: string, category?: string, limit = 60): TacoFood[] {
  const normQuery = normalizeText(query);
  const tokens = normQuery.split(' ').filter((t) => t.length >= 2);

  const scored = TACO_FOODS.map((food) => {
    if (category && category !== 'Todos' && food.category !== category) {
      return { food, score: -1 };
    }

    if (!normQuery) {
      return { food, score: food.isEverydayPopular ? 100 : 10 };
    }

    const normName = normalizeText(food.name);
    const normAliases = food.aliases.map(normalizeText);

    // Exact alias or full phrase match gets top priority
    if (normAliases.some((a) => a === normQuery)) {
      return { food, score: 1000 };
    }
    if (normName === normQuery) {
      return { food, score: 950 };
    }

    let score = 0;
    if (normAliases.some((a) => a.includes(normQuery))) score += 300;
    if (normName.includes(normQuery)) score += 220;

    // Multi-word token matching (handles TACO comma-separated style: "Frango, peito, sem pele, grelhado")
    if (tokens.length > 0) {
      const haystacks = [normName, ...normAliases];
      const allMatch = tokens.every((tok) => haystacks.some((h) => h.includes(tok)));
      if (allMatch) {
        score += 180 + tokens.length * 25;
      } else {
        const matchedCount = tokens.filter((tok) => haystacks.some((h) => h.includes(tok))).length;
        if (matchedCount > 0 && tokens.length >= 2 && matchedCount / tokens.length >= 0.65) {
          score += matchedCount * 40;
        }
      }
    }

    if (score > 0 && food.isEverydayPopular) score += 60;
    // Slight preference for cooked/grilled over raw when user doesn't specify "cru"
    if (score > 0 && !normQuery.includes('cru') && /cozid|grelhad|assad/.test(normName)) {
      score += 25;
    }

    return { food, score };
  })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score);

  return scored.slice(0, limit).map((s) => s.food);
}

export function tacoToFoodItem(food: TacoFood, grams?: number, customLabel?: string): FoodItem {
  const portionGrams = Math.max(1, Math.round(grams || food.defaultPortionGrams));
  const factor = portionGrams / 100;
  return {
    id: `${food.id}-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    name: food.name,
    portionLabel:
      customLabel || `${portionGrams}g (${food.tacoId ? `TACO #${food.tacoId}` : 'Fit'})`,
    portionGrams,
    calories: Math.round(food.kcalPer100g * factor),
    proteinG: Number((food.proteinPer100g * factor).toFixed(1)),
    carbsG: Number((food.carbsPer100g * factor).toFixed(1)),
    fatG: Number((food.fatPer100g * factor).toFixed(1)),
    fiberG: Number((food.fiberPer100g * factor).toFixed(1)),
    sodiumMg: Math.round(food.sodiumMgPer100g * factor),
    sugarG: Number((food.sugarPer100g * factor).toFixed(1)),
    calciumMg: Math.round(food.calciumMgPer100g * factor),
    ironMg: Number((food.ironMgPer100g * factor).toFixed(1)),
    potassiumMg: Math.round(food.potassiumMgPer100g * factor),
    vitaminCMg: Number((food.vitaminCMgPer100g * factor).toFixed(1)),
    novaGroup: food.novaGroup,
    tacoId: food.tacoId,
    confidence: 1,
  };
}

// RAG-lite Grounding: pulls official NEPA/UNICAMP TACO reference rows relevant to a text query for AI prompts
export function buildTacoGroundingContext(queryText: string, maxItems = 8): string {
  const stopWords = new Set([
    'de', 'da', 'do', 'das', 'dos', 'com', 'sem', 'para', 'por', 'uma', 'uns', 'umas',
    'que', 'como', 'posso', 'comer', 'evitar', 'hoje', 'agora', 'comi', 'almocei', 'jantei',
    'tomei', 'calorias', 'dieta', 'gramas', 'colher', 'colheres', 'concha', 'fatias', 'fatia',
  ]);
  const words = normalizeText(queryText)
    .split(' ')
    .filter((w) => w.length >= 3 && !stopWords.has(w) && !/^\d+$/.test(w));

  const picked = new Map<string, TacoFood>();

  // First try full-clause matches split by commas/conjunctions
  const clauses = queryText.split(/[,;+\n]|\be\b|\bcom\b/i).map((c) => c.trim()).filter(Boolean);
  for (const clause of clauses) {
    const cleanedClause = normalizeText(clause).replace(/\b\d+(?:[.,]\d+)?\s*(g|gr|ml|kg)?\b/g, '').trim();
    if (cleanedClause.length >= 3) {
      const hits = searchTacoFoods(cleanedClause, 'Todos', 2);
      for (const h of hits) {
        if (picked.size < maxItems) picked.set(h.id, h);
      }
    }
  }

  // Then individual meaningful food tokens
  for (const word of words) {
    if (picked.size >= maxItems) break;
    const hits = searchTacoFoods(word, 'Todos', 1);
    for (const h of hits) {
      if (picked.size < maxItems) picked.set(h.id, h);
    }
  }

  if (picked.size === 0) return '';

  const lines = Array.from(picked.values()).map(
    (f) =>
      `- ${f.name} (${f.tacoId ? `TACO #${f.tacoId}` : 'Base Fit'} | NOVA ${f.novaGroup}): ${f.kcalPer100g} kcal, P ${f.proteinPer100g}g, C ${f.carbsPer100g}g, G ${f.fatPer100g}g, Fibra ${f.fiberPer100g}g, Sódio ${f.sodiumMgPer100g}mg por 100g`
  );

  return `Referência Oficial Tabela TACO (NEPA/UNICAMP 4ª ed.) — use estes valores exatos por 100g ao calcular:\n${lines.join('\n')}`;
}
