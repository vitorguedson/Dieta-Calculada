import { TACO_FOODS, TacoFood, normalizeText, tacoToFoodItem } from '../data/tacoDatabase';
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

function findBestTacoMatch(clause: string): TacoFood | null {
  const norm = normalizeText(clause);
  let bestFood: TacoFood | null = null;
  let bestScore = 0;

  for (const food of TACO_FOODS) {
    const candidates = [normalizeText(food.name), ...food.aliases.map(normalizeText)];
    for (const alias of candidates) {
      if (norm.includes(alias)) {
        // Longer exact phrase matches win (e.g. "arroz integral" beats "arroz")
        const score = alias.length + 10;
        if (score > bestScore) {
          bestScore = score;
          bestFood = food;
        }
      }
    }
  }

  return bestFood;
}

function extractQuantityGrams(clause: string, food: TacoFood): { grams: number; label: string } {
  const norm = normalizeText(clause);

  // Explicit grams or ml: "150g", "150 g", "200ml"
  const gramMatch = norm.match(/(\d+(?:[.,]\d+)?)\s*(g|gr|grama|gramas|ml)\b/);
  if (gramMatch) {
    const grams = Math.max(5, Math.round(Number(gramMatch[1].replace(',', '.'))));
    return { grams, label: `${grams}g (texto)` };
  }

  // Unit-based expressions: "4 colheres", "2 ovos", "1 concha", "2 fatias", "1 scoop", "meia xicara"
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

    // Bare number before food name, e.g. "3 ovos", "2 bananas", "1 pao frances"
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
  // Split natural Brazilian Portuguese meal descriptions into individual clauses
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
    // Allow duplicates only if distinct clauses, avoid double-matching exact same food from overlapping words
    const key = `${matched.id}-${clause}`;
    if (seenIds.has(key)) continue;
    seenIds.add(key);

    const { grams, label } = extractQuantityGrams(clause, matched);
    items.push(tacoToFoodItem(matched, grams, label));
  }

  return items;
}
