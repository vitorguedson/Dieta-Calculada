export interface TacoFood {
  id: string;
  name: string;
  aliases: string[];
  category: 'Proteínas' | 'Carboidratos' | 'Leguminosas' | 'Frutas' | 'Vegetais' | 'Laticínios & Suplementos' | 'Gorduras Boas';
  kcalPer100g: number;
  proteinPer100g: number;
  carbsPer100g: number;
  fatPer100g: number;
  defaultPortionGrams: number;
  defaultPortionLabel: string;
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

// Curated Brazilian TACO (Tabela Brasileira de Composição de Alimentos) core dataset
export const TACO_FOODS: TacoFood[] = [
  // PROTEÍNAS
  {
    id: 'taco-frango-peito',
    name: 'Peito de frango grelhado',
    aliases: ['frango', 'peito de frango', 'file de frango', 'frango grelhado', 'frango desfiado'],
    category: 'Proteínas',
    kcalPer100g: 159,
    proteinPer100g: 32,
    carbsPer100g: 0,
    fatPer100g: 2.5,
    defaultPortionGrams: 150,
    defaultPortionLabel: '1 filé médio (150g)',
    unitGrams: { file: 150, unidade: 150, colher: 25 },
  },
  {
    id: 'taco-sobrecoxa-frango',
    name: 'Sobrecoxa de frango assada (sem pele)',
    aliases: ['sobrecoxa', 'coxa de frango'],
    category: 'Proteínas',
    kcalPer100g: 195,
    proteinPer100g: 26.5,
    carbsPer100g: 0,
    fatPer100g: 9.2,
    defaultPortionGrams: 130,
    defaultPortionLabel: '1 unidade média (130g)',
    unitGrams: { unidade: 130 },
  },
  {
    id: 'taco-patinho',
    name: 'Patinho bovino grelhado / moído',
    aliases: ['patinho', 'carne moida', 'carne bovina', 'carne', 'bife'],
    category: 'Proteínas',
    kcalPer100g: 219,
    proteinPer100g: 35.9,
    carbsPer100g: 0,
    fatPer100g: 7.3,
    defaultPortionGrams: 150,
    defaultPortionLabel: '1 bife / porção (150g)',
    unitGrams: { file: 150, unidade: 140, colher: 30 },
  },
  {
    id: 'taco-alcatra',
    name: 'Alcatra bovina grelhada',
    aliases: ['alcatra', 'contrafile', 'file mignon', 'picanha magra'],
    category: 'Proteínas',
    kcalPer100g: 241,
    proteinPer100g: 31.9,
    carbsPer100g: 0,
    fatPer100g: 11.6,
    defaultPortionGrams: 150,
    defaultPortionLabel: '1 bife médio (150g)',
    unitGrams: { file: 150, unidade: 150 },
  },
  {
    id: 'taco-ovo',
    name: 'Ovo de galinha cozido / mexido',
    aliases: ['ovo', 'ovos', 'ovo cozido', 'ovo mexido', 'omelete', 'ovo frito'],
    category: 'Proteínas',
    kcalPer100g: 146,
    proteinPer100g: 13.3,
    carbsPer100g: 0.6,
    fatPer100g: 9.5,
    defaultPortionGrams: 100,
    defaultPortionLabel: '2 unidades (100g)',
    unitGrams: { unidade: 50 },
  },
  {
    id: 'taco-clara-ovo',
    name: 'Clara de ovo cozida',
    aliases: ['clara', 'claras', 'clara de ovo'],
    category: 'Proteínas',
    kcalPer100g: 52,
    proteinPer100g: 11,
    carbsPer100g: 0.7,
    fatPer100g: 0.2,
    defaultPortionGrams: 100,
    defaultPortionLabel: '3 claras (~100g)',
    unitGrams: { unidade: 33 },
  },
  {
    id: 'taco-tilapia',
    name: 'Filé de tilápia grelhado',
    aliases: ['tilapia', 'peixe', 'file de peixe', 'merluza', 'pescada'],
    category: 'Proteínas',
    kcalPer100g: 128,
    proteinPer100g: 26.2,
    carbsPer100g: 0,
    fatPer100g: 2.7,
    defaultPortionGrams: 150,
    defaultPortionLabel: '1 filé grande (150g)',
    unitGrams: { file: 150, unidade: 150 },
  },
  {
    id: 'taco-salmao',
    name: 'Salmão grelhado',
    aliases: ['salmao', 'posta de salmao'],
    category: 'Proteínas',
    kcalPer100g: 208,
    proteinPer100g: 22.1,
    carbsPer100g: 0,
    fatPer100g: 12.4,
    defaultPortionGrams: 150,
    defaultPortionLabel: '1 posta média (150g)',
    unitGrams: { file: 150, unidade: 150 },
  },
  {
    id: 'taco-atum',
    name: 'Atum em água drenado',
    aliases: ['atum', 'lata de atum'],
    category: 'Proteínas',
    kcalPer100g: 116,
    proteinPer100g: 25.5,
    carbsPer100g: 0,
    fatPer100g: 0.8,
    defaultPortionGrams: 120,
    defaultPortionLabel: '1 lata drenada (120g)',
    unitGrams: { unidade: 120, colher: 25 },
  },
  {
    id: 'taco-lombo-suino',
    name: 'Lombo suíno assado',
    aliases: ['lombo', 'porco', 'bisteca magra', 'carne de porco'],
    category: 'Proteínas',
    kcalPer100g: 210,
    proteinPer100g: 35.7,
    carbsPer100g: 0,
    fatPer100g: 6.4,
    defaultPortionGrams: 140,
    defaultPortionLabel: '1 porção média (140g)',
    unitGrams: { file: 140, fatia: 70 },
  },
  {
    id: 'taco-tofu',
    name: 'Tofu firme',
    aliases: ['tofu', 'queijo de soja'],
    category: 'Proteínas',
    kcalPer100g: 76,
    proteinPer100g: 8.1,
    carbsPer100g: 1.9,
    fatPer100g: 4.8,
    defaultPortionGrams: 120,
    defaultPortionLabel: '3 fatias médias (120g)',
    unitGrams: { fatia: 40 },
  },

  // CARBOIDRATOS
  {
    id: 'taco-arroz-branco',
    name: 'Arroz branco cozido',
    aliases: ['arroz', 'arroz branco'],
    category: 'Carboidratos',
    kcalPer100g: 128,
    proteinPer100g: 2.5,
    carbsPer100g: 28.1,
    fatPer100g: 0.2,
    defaultPortionGrams: 120,
    defaultPortionLabel: '4 colheres de sopa (120g)',
    unitGrams: { colher: 30, xicara: 160, concha: 90 },
  },
  {
    id: 'taco-arroz-integral',
    name: 'Arroz integral cozido',
    aliases: ['arroz integral'],
    category: 'Carboidratos',
    kcalPer100g: 124,
    proteinPer100g: 2.6,
    carbsPer100g: 25.8,
    fatPer100g: 1.0,
    defaultPortionGrams: 120,
    defaultPortionLabel: '4 colheres de sopa (120g)',
    unitGrams: { colher: 30, xicara: 160 },
  },
  {
    id: 'taco-batata-doce',
    name: 'Batata-doce cozida / assada',
    aliases: ['batata doce', 'batata-doce'],
    category: 'Carboidratos',
    kcalPer100g: 77,
    proteinPer100g: 0.6,
    carbsPer100g: 18.4,
    fatPer100g: 0.1,
    defaultPortionGrams: 150,
    defaultPortionLabel: '1 porção média (150g)',
    unitGrams: { unidade: 150, colher: 35 },
  },
  {
    id: 'taco-batata-inglesa',
    name: 'Batata inglesa cozida / purê',
    aliases: ['batata', 'batata inglesa', 'pure de batata', 'pure'],
    category: 'Carboidratos',
    kcalPer100g: 52,
    proteinPer100g: 1.2,
    carbsPer100g: 11.9,
    fatPer100g: 0.1,
    defaultPortionGrams: 180,
    defaultPortionLabel: '1 porção grande (180g)',
    unitGrams: { unidade: 120, colher: 40 },
  },
  {
    id: 'taco-mandioca',
    name: 'Mandioca (aipim) cozida',
    aliases: ['mandioca', 'aipim', 'macaxeira'],
    category: 'Carboidratos',
    kcalPer100g: 125,
    proteinPer100g: 0.6,
    carbsPer100g: 30.1,
    fatPer100g: 0.3,
    defaultPortionGrams: 120,
    defaultPortionLabel: '2 pedaços médios (120g)',
    unitGrams: { unidade: 60 },
  },
  {
    id: 'taco-macarrao',
    name: 'Macarrão cozido',
    aliases: ['macarrao', 'massa', 'espaguete', 'penne'],
    category: 'Carboidratos',
    kcalPer100g: 131,
    proteinPer100g: 5.0,
    carbsPer100g: 25.0,
    fatPer100g: 1.1,
    defaultPortionGrams: 160,
    defaultPortionLabel: '1 prato fundo médio (160g)',
    unitGrams: { colher: 35, xicara: 140 },
  },
  {
    id: 'taco-pao-frances',
    name: 'Pão francês',
    aliases: ['pao frances', 'paozinho', 'pao de sal', 'pao'],
    category: 'Carboidratos',
    kcalPer100g: 300,
    proteinPer100g: 8.0,
    carbsPer100g: 58.6,
    fatPer100g: 3.1,
    defaultPortionGrams: 50,
    defaultPortionLabel: '1 unidade (50g)',
    unitGrams: { unidade: 50 },
  },
  {
    id: 'taco-pao-integral',
    name: 'Pão de forma integral',
    aliases: ['pao integral', 'pao de forma', 'torrada integral'],
    category: 'Carboidratos',
    kcalPer100g: 253,
    proteinPer100g: 9.4,
    carbsPer100g: 49.9,
    fatPer100g: 3.7,
    defaultPortionGrams: 50,
    defaultPortionLabel: '2 fatias (50g)',
    unitGrams: { fatia: 25, unidade: 25 },
  },
  {
    id: 'taco-tapioca',
    name: 'Goma de tapioca hidratada',
    aliases: ['tapioca', 'beiju'],
    category: 'Carboidratos',
    kcalPer100g: 240,
    proteinPer100g: 0.2,
    carbsPer100g: 59.6,
    fatPer100g: 0,
    defaultPortionGrams: 70,
    defaultPortionLabel: '1 tapioca média (~70g)',
    unitGrams: { unidade: 70, colher: 20 },
  },
  {
    id: 'taco-cuscuz',
    name: 'Cuscuz de milho cozido',
    aliases: ['cuscuz', 'cuscuz nordestino'],
    category: 'Carboidratos',
    kcalPer100g: 113,
    proteinPer100g: 2.2,
    carbsPer100g: 25.3,
    fatPer100g: 0.7,
    defaultPortionGrams: 140,
    defaultPortionLabel: '1 porção média (140g)',
    unitGrams: { colher: 30, fatia: 100 },
  },
  {
    id: 'taco-aveia',
    name: 'Aveia em flocos',
    aliases: ['aveia', 'mingau de aveia', 'farelo de aveia'],
    category: 'Carboidratos',
    kcalPer100g: 394,
    proteinPer100g: 13.9,
    carbsPer100g: 66.6,
    fatPer100g: 8.5,
    defaultPortionGrams: 40,
    defaultPortionLabel: '3 colheres de sopa (40g)',
    unitGrams: { colher: 15, xicara: 80 },
  },

  // LEGUMINOSAS
  {
    id: 'taco-feijao-carioca',
    name: 'Feijão carioca cozido',
    aliases: ['feijao', 'feijao carioca', 'feijao cozido'],
    category: 'Leguminosas',
    kcalPer100g: 76,
    proteinPer100g: 4.8,
    carbsPer100g: 13.6,
    fatPer100g: 0.5,
    defaultPortionGrams: 100,
    defaultPortionLabel: '1 concha média (100g)',
    unitGrams: { concha: 100, colher: 25 },
  },
  {
    id: 'taco-feijao-preto',
    name: 'Feijão preto cozido',
    aliases: ['feijao preto'],
    category: 'Leguminosas',
    kcalPer100g: 77,
    proteinPer100g: 4.5,
    carbsPer100g: 14.0,
    fatPer100g: 0.5,
    defaultPortionGrams: 100,
    defaultPortionLabel: '1 concha média (100g)',
    unitGrams: { concha: 100, colher: 25 },
  },
  {
    id: 'taco-lentilha',
    name: 'Lentilha cozida',
    aliases: ['lentilha'],
    category: 'Leguminosas',
    kcalPer100g: 93,
    proteinPer100g: 6.3,
    carbsPer100g: 16.3,
    fatPer100g: 0.5,
    defaultPortionGrams: 100,
    defaultPortionLabel: '1 concha média (100g)',
    unitGrams: { concha: 100, colher: 25 },
  },
  {
    id: 'taco-grao-de-bico',
    name: 'Grão-de-bico cozido',
    aliases: ['grao de bico', 'grao-de-bico'],
    category: 'Leguminosas',
    kcalPer100g: 164,
    proteinPer100g: 8.9,
    carbsPer100g: 27.4,
    fatPer100g: 2.6,
    defaultPortionGrams: 100,
    defaultPortionLabel: '4 colheres de sopa (100g)',
    unitGrams: { colher: 25, concha: 100 },
  },

  // FRUTAS
  {
    id: 'taco-banana',
    name: 'Banana prata / nanica',
    aliases: ['banana', 'banana prata', 'banana nanica'],
    category: 'Frutas',
    kcalPer100g: 98,
    proteinPer100g: 1.3,
    carbsPer100g: 26.0,
    fatPer100g: 0.1,
    defaultPortionGrams: 90,
    defaultPortionLabel: '1 unidade média (90g)',
    unitGrams: { unidade: 90 },
  },
  {
    id: 'taco-maca',
    name: 'Maçã Fuji / Gala',
    aliases: ['maca', 'maçã'],
    category: 'Frutas',
    kcalPer100g: 56,
    proteinPer100g: 0.3,
    carbsPer100g: 15.2,
    fatPer100g: 0,
    defaultPortionGrams: 130,
    defaultPortionLabel: '1 unidade média (130g)',
    unitGrams: { unidade: 130 },
  },
  {
    id: 'taco-mamao',
    name: 'Mamão papaia',
    aliases: ['mamao', 'mamão', 'mamao papaia'],
    category: 'Frutas',
    kcalPer100g: 40,
    proteinPer100g: 0.5,
    carbsPer100g: 10.4,
    fatPer100g: 0.1,
    defaultPortionGrams: 150,
    defaultPortionLabel: '1/2 unidade média (150g)',
    unitGrams: { unidade: 300, fatia: 120 },
  },
  {
    id: 'taco-morango',
    name: 'Morango fresco',
    aliases: ['morango', 'morangos', 'frutas vermelhas'],
    category: 'Frutas',
    kcalPer100g: 30,
    proteinPer100g: 0.9,
    carbsPer100g: 6.8,
    fatPer100g: 0.3,
    defaultPortionGrams: 120,
    defaultPortionLabel: '1 xícara (~120g)',
    unitGrams: { unidade: 15, xicara: 120 },
  },
  {
    id: 'taco-uva',
    name: 'Uva sem semente',
    aliases: ['uva', 'uvas'],
    category: 'Frutas',
    kcalPer100g: 53,
    proteinPer100g: 0.7,
    carbsPer100g: 13.6,
    fatPer100g: 0.2,
    defaultPortionGrams: 100,
    defaultPortionLabel: '1 cacho pequeno (100g)',
    unitGrams: { xicara: 100 },
  },

  // VEGETAIS
  {
    id: 'taco-salada-verde',
    name: 'Salada mista (alface, tomate, pepino)',
    aliases: ['salada', 'salada verde', 'alface', 'tomate', 'folhas'],
    category: 'Vegetais',
    kcalPer100g: 18,
    proteinPer100g: 1.2,
    carbsPer100g: 3.1,
    fatPer100g: 0.2,
    defaultPortionGrams: 100,
    defaultPortionLabel: '1 prato de salada (100g)',
    unitGrams: { unidade: 100, xicara: 60 },
  },
  {
    id: 'taco-brocolis',
    name: 'Brócolis cozido no vapor',
    aliases: ['brocolis', 'brócolis'],
    category: 'Vegetais',
    kcalPer100g: 25,
    proteinPer100g: 2.1,
    carbsPer100g: 4.4,
    fatPer100g: 0.5,
    defaultPortionGrams: 90,
    defaultPortionLabel: '1 xícara cheia (90g)',
    unitGrams: { xicara: 90, colher: 25 },
  },
  {
    id: 'taco-legumes-salteados',
    name: 'Legumes variados (cenoura, abobrinha, vagem)',
    aliases: ['legumes', 'cenoura', 'abobrinha', 'abobora', 'legumes cozidos'],
    category: 'Vegetais',
    kcalPer100g: 36,
    proteinPer100g: 1.4,
    carbsPer100g: 7.5,
    fatPer100g: 0.3,
    defaultPortionGrams: 100,
    defaultPortionLabel: '3 colheres de sopa (100g)',
    unitGrams: { colher: 35, xicara: 100 },
  },

  // LATICÍNIOS & SUPLEMENTOS
  {
    id: 'taco-whey',
    name: 'Whey Protein Concentrado (80%)',
    aliases: ['whey', 'whey protein', 'proteina em po', 'shake de whey'],
    category: 'Laticínios & Suplementos',
    kcalPer100g: 400,
    proteinPer100g: 78,
    carbsPer100g: 10,
    fatPer100g: 5.5,
    defaultPortionGrams: 30,
    defaultPortionLabel: '1 scoop (30g)',
    unitGrams: { scoop: 30, colher: 15, unidade: 30 },
  },
  {
    id: 'taco-iogurte-natural',
    name: 'Iogurte natural integral',
    aliases: ['iogurte', 'iogurte natural', 'iogurte desnatado'],
    category: 'Laticínios & Suplementos',
    kcalPer100g: 61,
    proteinPer100g: 4.1,
    carbsPer100g: 5.0,
    fatPer100g: 2.8,
    defaultPortionGrams: 170,
    defaultPortionLabel: '1 pote (170g)',
    unitGrams: { pote: 170, unidade: 170 },
  },
  {
    id: 'taco-iogurte-proteico',
    name: 'Iogurte proteico (YoPRO / Whey Grego)',
    aliases: ['yopro', 'iogurte proteico', 'grego zero'],
    category: 'Laticínios & Suplementos',
    kcalPer100g: 68,
    proteinPer100g: 9.4,
    carbsPer100g: 5.8,
    fatPer100g: 0.7,
    defaultPortionGrams: 160,
    defaultPortionLabel: '1 pote (160g)',
    unitGrams: { pote: 160, unidade: 160 },
  },
  {
    id: 'taco-leite-desnatado',
    name: 'Leite semidesnatado / desnatado',
    aliases: ['leite', 'leite desnatado', 'leite semidesnatado', 'cafe com leite'],
    category: 'Laticínios & Suplementos',
    kcalPer100g: 42,
    proteinPer100g: 3.3,
    carbsPer100g: 4.9,
    fatPer100g: 1.0,
    defaultPortionGrams: 200,
    defaultPortionLabel: '1 copo (200ml)',
    unitGrams: { xicara: 200, unidade: 200 },
  },
  {
    id: 'taco-queijo-minas',
    name: 'Queijo minas frescal',
    aliases: ['queijo minas', 'queijo branco', 'queijo', 'mussarela', 'cottage'],
    category: 'Laticínios & Suplementos',
    kcalPer100g: 264,
    proteinPer100g: 17.4,
    carbsPer100g: 3.2,
    fatPer100g: 20.2,
    defaultPortionGrams: 40,
    defaultPortionLabel: '1 fatia média (40g)',
    unitGrams: { fatia: 30, colher: 25 },
  },
  {
    id: 'taco-requeijao-light',
    name: 'Requeijão cremoso light',
    aliases: ['requeijao', 'requeijao light'],
    category: 'Laticínios & Suplementos',
    kcalPer100g: 180,
    proteinPer100g: 10.5,
    carbsPer100g: 3.5,
    fatPer100g: 13.5,
    defaultPortionGrams: 30,
    defaultPortionLabel: '1 colher de sopa cheia (30g)',
    unitGrams: { colher: 30 },
  },

  // GORDURAS BOAS
  {
    id: 'taco-azeite',
    name: 'Azeite de oliva extra virgem',
    aliases: ['azeite', 'azeite de oliva', 'fio de azeite'],
    category: 'Gorduras Boas',
    kcalPer100g: 884,
    proteinPer100g: 0,
    carbsPer100g: 0,
    fatPer100g: 100,
    defaultPortionGrams: 10,
    defaultPortionLabel: '1 colher de sopa (10g)',
    unitGrams: { colher: 10, unidade: 8 },
  },
  {
    id: 'taco-abacate',
    name: 'Abacate',
    aliases: ['abacate', 'avocado', 'guacamole'],
    category: 'Gorduras Boas',
    kcalPer100g: 96,
    proteinPer100g: 1.2,
    carbsPer100g: 6.0,
    fatPer100g: 8.4,
    defaultPortionGrams: 80,
    defaultPortionLabel: '3 colheres de sopa (80g)',
    unitGrams: { colher: 30, unidade: 150 },
  },
  {
    id: 'taco-pasta-amendoim',
    name: 'Pasta de amendoim integral',
    aliases: ['pasta de amendoim', 'amendoim'],
    category: 'Gorduras Boas',
    kcalPer100g: 588,
    proteinPer100g: 25.0,
    carbsPer100g: 20.0,
    fatPer100g: 50.0,
    defaultPortionGrams: 20,
    defaultPortionLabel: '1 colher de sopa (20g)',
    unitGrams: { colher: 20 },
  },
  {
    id: 'taco-castanha',
    name: 'Castanha-do-pará / Caju',
    aliases: ['castanha', 'castanhas', 'nozes', 'amendoas', 'oleaginosas'],
    category: 'Gorduras Boas',
    kcalPer100g: 643,
    proteinPer100g: 14.5,
    carbsPer100g: 15.1,
    fatPer100g: 63.5,
    defaultPortionGrams: 20,
    defaultPortionLabel: '1 punhado pequeno (20g)',
    unitGrams: { unidade: 5, colher: 15 },
  },
];

export function normalizeText(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

export function searchTacoFoods(query: string, category?: string): TacoFood[] {
  const normQuery = normalizeText(query);
  return TACO_FOODS.filter((food) => {
    if (category && category !== 'Todos' && food.category !== category) return false;
    if (!normQuery) return true;
    const normName = normalizeText(food.name);
    if (normName.includes(normQuery)) return true;
    return food.aliases.some((alias) => normalizeText(alias).includes(normQuery));
  });
}

function inferTacoMicrosAndNova(food: TacoFood): {
  fiberPer100g: number;
  sodiumMgPer100g: number;
  sugarPer100g: number;
  novaGroup: 1 | 2 | 3 | 4;
} {
  const id = food.id;
  if (id === 'taco-azeite') return { fiberPer100g: 0, sodiumMgPer100g: 2, sugarPer100g: 0, novaGroup: 2 };
  if (id === 'taco-whey' || id === 'taco-iogurte-proteico' || id === 'taco-requeijao-light') {
    return { fiberPer100g: 0.5, sodiumMgPer100g: 180, sugarPer100g: 4.5, novaGroup: 3 };
  }
  if (id === 'taco-pao-frances' || id === 'taco-pao-integral') {
    return {
      fiberPer100g: id === 'taco-pao-integral' ? 6.9 : 2.3,
      sodiumMgPer100g: 520,
      sugarPer100g: 3.5,
      novaGroup: 3,
    };
  }
  if (id === 'taco-queijo-minas') {
    return { fiberPer100g: 0, sodiumMgPer100g: 410, sugarPer100g: 2.5, novaGroup: 3 };
  }
  if (id === 'taco-aveia') return { fiberPer100g: 9.1, sodiumMgPer100g: 5, sugarPer100g: 1.0, novaGroup: 1 };
  if (id === 'taco-abacate') return { fiberPer100g: 6.3, sodiumMgPer100g: 4, sugarPer100g: 0.7, novaGroup: 1 };
  if (id === 'taco-pasta-amendoim' || id === 'taco-castanha') {
    return { fiberPer100g: 7.5, sodiumMgPer100g: 12, sugarPer100g: 4.0, novaGroup: 1 };
  }

  switch (food.category) {
    case 'Leguminosas':
      return { fiberPer100g: 8.2, sodiumMgPer100g: 190, sugarPer100g: 0.5, novaGroup: 1 };
    case 'Frutas':
      return { fiberPer100g: 2.4, sodiumMgPer100g: 2, sugarPer100g: 10.5, novaGroup: 1 };
    case 'Vegetais':
      return { fiberPer100g: 2.8, sodiumMgPer100g: 28, sugarPer100g: 2.2, novaGroup: 1 };
    case 'Carboidratos':
      return { fiberPer100g: id.includes('integral') || id.includes('doce') ? 2.7 : 1.5, sodiumMgPer100g: 120, sugarPer100g: 0.8, novaGroup: 1 };
    case 'Proteínas':
      return { fiberPer100g: 0, sodiumMgPer100g: 165, sugarPer100g: 0, novaGroup: 1 };
    case 'Laticínios & Suplementos':
      return { fiberPer100g: 0, sodiumMgPer100g: 55, sugarPer100g: 4.8, novaGroup: 1 };
    default:
      return { fiberPer100g: 1.0, sodiumMgPer100g: 40, sugarPer100g: 1.0, novaGroup: 1 };
  }
}

export function tacoToFoodItem(food: TacoFood, grams?: number, customLabel?: string) {
  const portionGrams = Math.max(1, Math.round(grams || food.defaultPortionGrams));
  const factor = portionGrams / 100;
  const micros = inferTacoMicrosAndNova(food);
  return {
    id: `${food.id}-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    name: food.name,
    portionLabel: customLabel || `${portionGrams}g (TACO)`,
    portionGrams,
    calories: Math.round(food.kcalPer100g * factor),
    proteinG: Number((food.proteinPer100g * factor).toFixed(1)),
    carbsG: Number((food.carbsPer100g * factor).toFixed(1)),
    fatG: Number((food.fatPer100g * factor).toFixed(1)),
    fiberG: Number((micros.fiberPer100g * factor).toFixed(1)),
    sodiumMg: Math.round(micros.sodiumMgPer100g * factor),
    sugarG: Number((micros.sugarPer100g * factor).toFixed(1)),
    novaGroup: micros.novaGroup,
    confidence: 1,
  };
}
