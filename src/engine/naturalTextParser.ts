import {
  TACO_FOODS,
  TacoFood,
  normalizeText,
  searchTacoFoods,
  tacoToFoodItem,
} from '../data/tacoDatabase';
import { FoodItem } from '../types';

const NUMBER_WORDS: Record<string, number> = {
  um: 1,
  uma: 1,
  dois: 2,
  duas: 2,
  tres: 3,
  quatro: 4,
  cinco: 5,
  seis: 6,
  meio: 0.5,
  meia: 0.5,
};

function stripQuantityWords(clause: string): string {
  return normalizeText(clause)
    .replace(/\b\d+(?:[.,]\d+)?\s*(g|gr|grama|gramas|ml|kg|l)?\b/g, ' ')
    .replace(
      /\b(um|uma|dois|duas|tres|quatro|cinco|seis|meio|meia|colher|colheres|sopa|cha|concha|conchas|fatia|fatias|xicara|xicaras|scoop|scoops|file|files|pote|potes|copo|copos|unidade|unidades|fio|fios|prato|porcao|media|medio|grande|pequena|pequeno|de|da|do)\b/g,
      ' '
    )
    .replace(/\s+/g, ' ')
    .trim();
}

function findBestTacoMatch(clause: string): TacoFood | null {
  const norm = normalizeText(clause);
  let bestFood: TacoFood | null = null;
  let bestScore = 0;

  // 1) Fast exact/substring check against everyday Brazilian aliases
  for (const food of TACO_FOODS) {
    for (const alias of food.aliases) {
      const normAlias = normalizeText(alias);
      if (normAlias && norm.includes(normAlias)) {
        const score = normAlias.length + (food.isEverydayPopular ? 20 : 10);
        if (score > bestScore) {
          bestScore = score;
          bestFood = food;
        }
      }
    }
  }
  if (bestFood) return bestFood;

  // 2) Full 597-food NEPA/UNICAMP official TACO token search
  const foodQuery = stripQuantityWords(clause);
  if (foodQuery.length < 3) return null;
  const matches = searchTacoFoods(foodQuery, 'Todos', 1);
  return matches[0] || null;
}

function extractQuantityGrams(clause: string, food: TacoFood): { grams: number; label: string } {
  const norm = normalizeText(clause);

  const gramMatch = norm.match(/(\d+(?:[.,]\d+)?)\s*(g|gr|grama|gramas|ml)\b/);
  if (gramMatch) {
    const grams = Math.max(5, Math.round(Number(gramMatch[1].replace(',', '.'))));
    return {
      grams,
      label: `${grams}g (${food.tacoId ? `TACO #${food.tacoId}` : 'texto'})`,
    };
  }

  const unitRegex =
    /(?:(\d+(?:[.,]\d+)?)|\b(um|uma|dois|duas|tres|quatro|cinco|seis|meio|meia)\b)\s*(colher(?:es)?(?:\s+de\s+sopa)?|concha(?:s)?|fatia(?:s)?|xicara(?:s)?|scoop(?:s)?|file(?:s)?|pote(?:s)?|copo(?:s)?|unidade(?:s)?|fio(?:s)?)?/;
  const match = norm.match(unitRegex);

  if (match) {
    const rawNum = match[1] ? Number(match[1].replace(',', '.')) : NUMBER_WORDS[match[2] || ''] || 1;
    const qty = Number.isFinite(rawNum) && rawNum > 0 ? rawNum : 1;
    const rawUnit = (match[3] || '').toLowerCase();

    const u = food.unitGrams || {};
    if (rawUnit.startsWith('colher') || rawUnit.startsWith('fio')) {
      const base = u.colher || 25;
      const grams = Math.round(qty * base);
      return { grams, label: `${qty} colher(es) (~${grams}g)` };
    }
    if (rawUnit.startsWith('concha')) {
      const base = u.concha || 100;
      const grams = Math.round(qty * base);
      return { grams, label: `${qty} concha(s) (~${grams}g)` };
    }
    if (rawUnit.startsWith('fatia')) {
      const base = u.fatia || 30;
      const grams = Math.round(qty * base);
      return { grams, label: `${qty} fatia(s) (~${grams}g)` };
    }
    if (rawUnit.startsWith('xicara') || rawUnit.startsWith('copo')) {
      const base = u.xicara || 160;
      const grams = Math.round(qty * base);
      return { grams, label: `${qty} xícara/copo (~${grams}g)` };
    }
    if (rawUnit.startsWith('scoop')) {
      const base = u.scoop || 30;
      const grams = Math.round(qty * base);
      return { grams, label: `${qty} scoop(s) (~${grams}g)` };
    }
    if (rawUnit.startsWith('file')) {
      const base = u.file || 150;
      const grams = Math.round(qty * base);
      return { grams, label: `${qty} filé(s) (~${grams}g)` };
    }
    if (rawUnit.startsWith('pote')) {
      const base = u.pote || 160;
      const grams = Math.round(qty * base);
      return { grams, label: `${qty} pote(s) (~${grams}g)` };
    }

    const unitWeight = u.unidade || u.fatia || u.file || food.defaultPortionGrams;
    const grams = Math.round(qty * unitWeight);
    return { grams, label: `${qty}× (~${grams}g)` };
  }

  return {
    grams: food.defaultPortionGrams,
    label: food.defaultPortionLabel,
  };
}

export function parseNaturalMealTextLocally(text: string): FoodItem[] {
  const cleaned = text
    .replace(/^(almocei|jantei|comi|tomei|lanchei|cafe da manha|pos treino|pre treino)[:\s-]*/i, '')
    .trim();

  const clauses = cleaned
    .split(/(?:,|;|\+|\n|\be\b|\bcom\b|\bmais\b)/i)
    .map((c) => c.trim())
    .filter((c) => c.length >= 2);

  const items: FoodItem[] = [];
  const seenIds = new Set<string>();

  for (const clause of clauses) {
    const matched = findBestTacoMatch(clause);
    if (!matched) continue;
    const key = `${matched.id}-${clause}`;
    if (seenIds.has(key)) continue;
    seenIds.add(key);

    const { grams, label } = extractQuantityGrams(clause, matched);
    items.push(tacoToFoodItem(matched, grams, label));
  }

  return items;
}
