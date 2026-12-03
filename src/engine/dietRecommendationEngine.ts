import { TACO_FOODS, TacoFood, tacoToFoodItem } from '../data/tacoDatabase';
import { DietPlan, FavoriteMeal, FoodItem, MealLog, UserProfile } from '../types';

export interface SmartFoodRecommendation {
  id: string;
  name: string;
  portionLabel: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  reason: string;
  fromUserHabit: boolean;
  novaGroup: 1 | 2 | 3 | 4;
  itemPayload: FoodItem;
}

export interface AvoidAlert {
  id: string;
  title: string;
  reason: string;
  severity: 'warn' | 'block';
  basis: 'OMS' | 'NOVA 4' | 'Saldo Calórico' | 'ISSN';
}

export interface DailyBudgetGuidance {
  consumedCalories: number;
  targetCalories: number;
  remainingCalories: number;
  remainingProteinG: number;
  remainingCarbsG: number;
  remainingFatG: number;
  consumedFiberG: number;
  targetFiberG: number;
  consumedSodiumMg: number;
  maxSodiumMg: number; // WHO: < 2000mg/day
  consumedSugarG: number;
  maxSugarG: number; // WHO: < 10% of calories
  inNaturaPct: number;
  budgetStatus: 'confortavel' | 'atencao' | 'limite';
  statusHeadline: string;
  priorityMacro: 'protein' | 'carbs' | 'fat' | 'balanced';
  canEatNow: SmartFoodRecommendation[];
  avoidNow: AvoidAlert[];
}

export function buildDailyBudgetGuidance(params: {
  profile: UserProfile;
  dietPlan: DietPlan;
  activeCalorieTarget: number;
  todayMeals: MealLog[];
  allMeals: MealLog[];
  favorites: FavoriteMeal[];
}): DailyBudgetGuidance {
  const { dietPlan, activeCalorieTarget, todayMeals, allMeals, favorites } = params;

  const consumedCalories = todayMeals.reduce((acc, m) => acc + m.totalCalories, 0);
  const consumedProtein = todayMeals.reduce((acc, m) => acc + m.totalProteinG, 0);
  const consumedCarbs = todayMeals.reduce((acc, m) => acc + m.totalCarbsG, 0);
  const consumedFat = todayMeals.reduce((acc, m) => acc + m.totalFatG, 0);

  let consumedFiberG = 0;
  let consumedSodiumMg = 0;
  let consumedSugarG = 0;
  let totalItemsCount = 0;
  let inNaturaItemsCount = 0;

  for (const meal of todayMeals) {
    for (const item of meal.items) {
      totalItemsCount++;
      consumedFiberG += item.fiberG ?? 0;
      consumedSodiumMg += item.sodiumMg ?? 0;
      consumedSugarG += item.sugarG ?? 0;
      const nova = item.novaGroup ?? 1;
      if (nova <= 2) inNaturaItemsCount++;
    }
  }

  consumedFiberG = Number(consumedFiberG.toFixed(1));
  consumedSodiumMg = Math.round(consumedSodiumMg);
  consumedSugarG = Number(consumedSugarG.toFixed(1));

  const maxSodiumMg = 2000; // WHO guideline (<5g salt = 2000mg sodium)
  const maxSugarG = Math.round((activeCalorieTarget * 0.1) / 4); // WHO <10% kcal free sugar
  const inNaturaPct =
    totalItemsCount > 0 ? Math.round((inNaturaItemsCount / totalItemsCount) * 100) : 100;

  const remainingCalories = activeCalorieTarget - consumedCalories;
  const remainingProteinG = Math.max(0, Math.round(dietPlan.proteinG - consumedProtein));
  const remainingCarbsG = Math.max(0, Math.round(dietPlan.carbsG - consumedCarbs));
  const remainingFatG = Math.max(0, Math.round(dietPlan.fatG - consumedFat));

  let budgetStatus: DailyBudgetGuidance['budgetStatus'] = 'confortavel';
  let statusHeadline = `Você ainda tem ${remainingCalories} kcal disponíveis hoje.`;

  if (remainingCalories <= 0) {
    budgetStatus = 'limite';
    statusHeadline = `Meta atingida (${Math.abs(remainingCalories)} kcal acima). Priorize apenas água, chás ou vegetais livres.`;
  } else if (remainingCalories <= 300) {
    budgetStatus = 'atencao';
    statusHeadline = `Reta final do dia: restam ${remainingCalories} kcal — escolha porções leves e ricas em proteína/fibras.`;
  }

  // Determine which macro is furthest behind target (ISSN priority)
  const pRatio = consumedProtein / Math.max(1, dietPlan.proteinG);
  const cRatio = consumedCarbs / Math.max(1, dietPlan.carbsG);
  const fRatio = consumedFat / Math.max(1, dietPlan.fatG);

  let priorityMacro: DailyBudgetGuidance['priorityMacro'] = 'balanced';
  if (pRatio < 0.85 && pRatio <= cRatio && pRatio <= fRatio) {
    priorityMacro = 'protein';
  } else if (cRatio < 0.75 && cRatio < pRatio) {
    priorityMacro = 'carbs';
  } else if (fRatio < 0.65 && remainingFatG >= 15) {
    priorityMacro = 'fat';
  }

  // 1) Collect user habit frequencies from past meals & favorites
  const habitFreq = new Map<string, { item: FoodItem; count: number }>();
  for (const meal of allMeals) {
    for (const item of meal.items) {
      const key = item.name.toLowerCase().trim();
      const prev = habitFreq.get(key);
      habitFreq.set(key, { item, count: (prev?.count || 0) + 1 });
    }
  }
  for (const fav of favorites) {
    for (const item of fav.items) {
      const key = item.name.toLowerCase().trim();
      const prev = habitFreq.get(key);
      habitFreq.set(key, { item, count: (prev?.count || 0) + 2 });
    }
  }

  const maxAllowedForPick = Math.max(90, remainingCalories);
  const canEatNow: SmartFoodRecommendation[] = [];
  const usedNames = new Set<string>();

  // Prioritize foods the user ALREADY eats that fit today's remaining budget & missing macro
  const sortedHabits = [...habitFreq.values()]
    .filter((entry) => entry.item.calories > 0 && entry.item.calories <= maxAllowedForPick)
    .sort((a, b) => {
      const aBoost =
        priorityMacro === 'protein'
          ? a.item.proteinG * 3
          : priorityMacro === 'carbs'
            ? a.item.carbsG * 2
            : a.item.fiberG ?? 0;
      const bBoost =
        priorityMacro === 'protein'
          ? b.item.proteinG * 3
          : priorityMacro === 'carbs'
            ? b.item.carbsG * 2
            : b.item.fiberG ?? 0;
      return b.count * 20 + bBoost - (a.count * 20 + aBoost);
    });

  for (const habit of sortedHabits.slice(0, 3)) {
    const it = habit.item;
    usedNames.add(it.name.toLowerCase());
    canEatNow.push({
      id: `habit-${it.name}-${Date.now()}`,
      name: it.name,
      portionLabel: it.portionLabel,
      calories: it.calories,
      proteinG: it.proteinG,
      carbsG: it.carbsG,
      fatG: it.fatG,
      fromUserHabit: true,
      novaGroup: it.novaGroup ?? 1,
      reason: `Baseado no que você já come (${habit.count}× no histórico) · cabe nos ${Math.max(0, remainingCalories)} kcal restantes.`,
      itemPayload: { ...it, id: `rec-${Date.now()}-${Math.random().toString(36).slice(2, 5)}` },
    });
  }

  // Fill remaining slots with ready-to-eat TACO NOVA 1-2 foods aligned with missing macro & remaining calories
  const nonReadyRawCategories = new Set([
    'Carnes e derivados',
    'Pescados e frutos do mar',
    'Ovos e derivados',
    'Leguminosas e derivados',
  ]);
  const scoreTacoFood = (food: TacoFood): number => {
    if (food.novaGroup === 4) return -1;
    const lowerName = food.name.toLowerCase();
    // Exclude dry culinary flours/fats/spices/powders and raw meats/legumes/grains, while keeping fresh fruits & salads!
    if (
      /\b(farinha|fuba|fubá|polvilho|amido|oleo|óleo|banha|margarina|fermento|po|pó|desidratad\w*|infantil|tempero|extrato|caldo|coentro|salsa|cebolinha|alho|pimenta|canela|oregano|orégano|louro|colorau|cominho)\b/.test(
        lowerName
      ) ||
      food.category === 'Miscelâneas' ||
      food.category === 'Produtos açucarados'
    ) {
      return -1;
    }
    if (
      /\b(cru|crua|crus|cruas)\b/.test(lowerName) &&
      (nonReadyRawCategories.has(food.category) ||
        (food.category === 'Cereais e derivados' && !lowerName.includes('aveia')))
    ) {
      return -1;
    }
    const item = tacoToFoodItem(food);
    if (item.calories <= 15 || item.calories > maxAllowedForPick) return -1;
    if (usedNames.has(lowerName)) return -1;

    // Strongly prioritize real everyday Brazilian meals/snacks so exotic ingredients never outrank real food
    let score = food.isEverydayPopular ? 240 : 15;
    if (priorityMacro === 'protein') score += item.proteinG * 4 - item.fatG;
    else if (priorityMacro === 'carbs') score += item.carbsG * 2 + (item.fiberG || 0) * 4;
    else if (priorityMacro === 'fat') score += item.fatG * 3 + (item.fiberG || 0) * 3;
    else score += item.proteinG * 2 + (item.fiberG || 0) * 5;

    if (remainingCalories <= 220 && item.calories <= 160) score += 25;
    if ((item.novaGroup ?? 1) === 1) score += 15;
    return score;
  };

  const rankedTaco = [...TACO_FOODS]
    .map((food) => ({ food, score: scoreTacoFood(food) }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score);

  for (const entry of rankedTaco) {
    if (canEatNow.length >= 6) break;
    const item = tacoToFoodItem(entry.food);
    let reason = 'Alimento in natura (NOVA 1 · TACO) que se encaixa no saldo de hoje.';
    if (priorityMacro === 'protein' && item.proteinG >= 15) {
      reason = `Alta densidade proteica (${item.proteinG}g · ISSN) para bater os ${remainingProteinG}g de proteína restantes.`;
    } else if ((item.fiberG || 0) >= 3) {
      reason = `Rico em fibras (${item.fiberG}g · DRI/OMS) e saciedade com apenas ${item.calories} kcal.`;
    } else if (remainingCalories <= 250) {
      reason = `Baixa caloria (${item.calories} kcal) ideal para fechar o dia sem estourar a meta.`;
    }

    canEatNow.push({
      id: `taco-rec-${entry.food.id}`,
      name: item.name,
      portionLabel: entry.food.defaultPortionLabel,
      calories: item.calories,
      proteinG: item.proteinG,
      carbsG: item.carbsG,
      fatG: item.fatG,
      fromUserHabit: false,
      novaGroup: item.novaGroup ?? 1,
      reason,
      itemPayload: item,
    });
  }

  // 2) Dynamic "What to Avoid Now" alerts (OMS + NOVA + Remaining Calorie Budget)
  const avoidNow: AvoidAlert[] = [];

  if (remainingCalories <= 250) {
    avoidNow.push({
      id: 'avoid-dense',
      title: 'Frituras, fast-food, queijos gordurosos e doces densos (>300 kcal)',
      reason: `Restam apenas ${Math.max(0, remainingCalories)} kcal hoje. Alimentos de alta densidade calórica fariam você ultrapassar o plano.`,
      severity: 'block',
      basis: 'Saldo Calórico',
    });
  }

  if (consumedSodiumMg >= maxSodiumMg * 0.75) {
    avoidNow.push({
      id: 'avoid-sodium',
      title: 'Embutidos, molhos prontos, temperos industrializados e salgadinhos',
      reason: `Você já consumiu ${consumedSodiumMg} mg de sódio hoje (limite OMS: ${maxSodiumMg} mg/dia). Evite excesso de sal para reduzir retenção hídrica.`,
      severity: consumedSodiumMg >= maxSodiumMg ? 'block' : 'warn',
      basis: 'OMS',
    });
  }

  if (consumedSugarG >= maxSugarG * 0.7) {
    avoidNow.push({
      id: 'avoid-sugar',
      title: 'Refrigerantes, sucos adoçados, biscoitos recheados e sobremesas',
      reason: `Consumo de açúcar em ${consumedSugarG}g (teto OMS <10%: ${maxSugarG}g/dia). Prefira frutas in natura com fibra.`,
      severity: consumedSugarG >= maxSugarG ? 'block' : 'warn',
      basis: 'OMS',
    });
  }

  if (remainingFatG <= 12) {
    avoidNow.push({
      id: 'avoid-fat',
      title: 'Excesso de azeite, pasta de amendoim, castanhas ou carnes gordas',
      reason: `Restam apenas ${remainingFatG}g de gordura na sua meta de hoje. Prefira preparos grelhados, cozidos ou na airfryer.`,
      severity: 'warn',
      basis: 'ISSN',
    });
  }

  // Always include the Golden Rule from Guia Alimentar Brasileiro / NOVA 4
  avoidNow.push({
    id: 'avoid-nova4',
    title: 'Ultraprocessados (NOVA 4): salgadinhos, bolachas, bebidas açucaradas',
    reason:
      'Regra de ouro do Guia Alimentar Brasileiro (USP/NOVA): baixa saciedade, excesso de aditivos e fácil estouro calórico.',
    severity: 'warn',
    basis: 'NOVA 4',
  });

  return {
    consumedCalories,
    targetCalories: activeCalorieTarget,
    remainingCalories,
    remainingProteinG,
    remainingCarbsG,
    remainingFatG,
    consumedFiberG,
    targetFiberG: dietPlan.fiberG,
    consumedSodiumMg,
    maxSodiumMg,
    consumedSugarG,
    maxSugarG,
    inNaturaPct,
    budgetStatus,
    statusHeadline,
    priorityMacro,
    canEatNow,
    avoidNow: avoidNow.slice(0, 4),
  };
}
