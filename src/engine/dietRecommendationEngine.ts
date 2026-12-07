import { TACO_FOODS, TacoFood, tacoToFoodItem } from '../data/tacoDatabase';
import { DailyHabitsLog, DietPlan, FavoriteMeal, FoodItem, MealLog, UserProfile } from '../types';

export type SemanticTone = 'optimal' | 'attention' | 'alert';

export interface ScoreContributor {
  id: string;
  label: string;
  detail: string;
  impact: 'positive' | 'neutral' | 'negative';
}

export interface NutritionScoreResult {
  score: number; // 0-100
  isUnlocked: boolean; // Bevel rule: unlocks officially at >= 30% of daily calorie target
  unlockProgressPct: number; // 0-100 toward unlock threshold
  tone: SemanticTone;
  statusLabel: string;
  breakdown: {
    caloriePrecision: number; // 0-25
    proteinScore: number; // 0-25
    foodQuality: number; // 0-25
    micronutrientBalance: number; // 0-25
  };
  contributors: ScoreContributor[];
}

export interface DailyBriefing {
  tone: SemanticTone;
  badge: string;
  headline: string;
  recommendation: string;
  suggestedPrompt: string;
  projectedScore: number | null;
}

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
  nutritionScore: NutritionScoreResult;
  dailyBriefing: DailyBriefing;
  canEatNow: SmartFoodRecommendation[];
  avoidNow: AvoidAlert[];
}

export function calculateNutritionScore(params: {
  meals: MealLog[];
  targetCalories: number;
  targetProteinG: number;
  targetFiberG: number;
  maxSodiumMg?: number;
  maxSugarG?: number;
}): NutritionScoreResult {
  const {
    meals,
    targetCalories,
    targetProteinG,
    targetFiberG,
    maxSodiumMg = 2000,
    maxSugarG = Math.max(25, Math.round((targetCalories * 0.1) / 4)),
  } = params;

  const safeTargetKcal = Math.max(1200, targetCalories);
  const safeTargetProtein = Math.max(40, targetProteinG);
  const safeTargetFiber = Math.max(18, targetFiberG);

  const consumedCalories = meals.reduce((acc, m) => acc + m.totalCalories, 0);
  const consumedProtein = meals.reduce((acc, m) => acc + m.totalProteinG, 0);

  let consumedFiberG = 0;
  let consumedSodiumMg = 0;
  let consumedSugarG = 0;
  let totalItemsCount = 0;
  let inNaturaItemsCount = 0;
  let ultraProcessedCount = 0;

  for (const meal of meals) {
    for (const item of meal.items) {
      totalItemsCount++;
      consumedFiberG += item.fiberG ?? 0;
      consumedSodiumMg += item.sodiumMg ?? 0;
      consumedSugarG += item.sugarG ?? 0;
      const nova = item.novaGroup ?? 1;
      if (nova <= 2) inNaturaItemsCount++;
      if (nova === 4) ultraProcessedCount++;
    }
  }

  const unlockKcalThreshold = safeTargetKcal * 0.3;
  const unlockProgressPct = Math.min(
    100,
    Math.round((consumedCalories / Math.max(1, unlockKcalThreshold)) * 100)
  );
  const isUnlocked = meals.length > 0 && consumedCalories >= unlockKcalThreshold;

  if (meals.length === 0 || consumedCalories <= 0) {
    return {
      score: 0,
      isUnlocked: false,
      unlockProgressPct: 0,
      tone: 'attention',
      statusLabel: 'Aguardando registros',
      breakdown: {
        caloriePrecision: 0,
        proteinScore: 0,
        foodQuality: 0,
        micronutrientBalance: 0,
      },
      contributors: [
        {
          id: 'empty',
          label: 'Registre sua primeira refeição',
          detail: `A nota oficial destrava ao atingir ~${Math.round(unlockKcalThreshold)} kcal (30% da meta).`,
          impact: 'neutral',
        },
      ],
    };
  }

  const kcalRatio = consumedCalories / safeTargetKcal;
  const pacingFactor = Math.min(1, Math.max(0.3, kcalRatio));
  const inNaturaPct =
    totalItemsCount > 0 ? Math.round((inNaturaItemsCount / totalItemsCount) * 100) : 100;

  // 1) Calorie precision (0-25): rewards staying on pace and penalizes overshooting > 108%
  let caloriePrecision = 0;
  if (kcalRatio <= 1.08) {
    if (kcalRatio >= 0.3) {
      caloriePrecision = Math.round(17 + Math.min(1, kcalRatio / 0.92) * 8);
    } else {
      caloriePrecision = Math.round((kcalRatio / 0.3) * 17);
    }
  } else {
    caloriePrecision = Math.max(0, Math.round(25 - (kcalRatio - 1.08) * 75));
  }

  // 2) Protein score (0-25): evaluates protein pacing relative to calories consumed so far
  const expectedProtein = safeTargetProtein * pacingFactor;
  const proteinPacingRatio = consumedProtein / Math.max(1, expectedProtein);
  const proteinScore = Math.max(0, Math.min(25, Math.round(proteinPacingRatio * 25)));

  // 3) Food quality TACO / NOVA (0-25)
  const rawQuality = Math.round((inNaturaPct / 100) * 25);
  const foodQuality = Math.max(0, Math.min(25, rawQuality - ultraProcessedCount * 3));

  // 4) Micronutrient balance (0-25): Fiber (13) + Sodium control (6) + Sugar control (6)
  const expectedFiber = safeTargetFiber * pacingFactor;
  const fiberPoints = Math.max(
    0,
    Math.min(13, Math.round((consumedFiberG / Math.max(1, expectedFiber)) * 13))
  );

  const sodiumRatio = consumedSodiumMg / Math.max(1, maxSodiumMg);
  const sodiumPoints =
    sodiumRatio <= 0.75
      ? 6
      : Math.max(0, Math.round(6 * (1 - (sodiumRatio - 0.75) / 0.45)));

  const sugarRatio = consumedSugarG / Math.max(1, maxSugarG);
  const sugarPoints =
    sugarRatio <= 0.75
      ? 6
      : Math.max(0, Math.round(6 * (1 - (sugarRatio - 0.75) / 0.45)));

  const micronutrientBalance = fiberPoints + sodiumPoints + sugarPoints;

  const score = Math.max(
    0,
    Math.min(100, caloriePrecision + proteinScore + foodQuality + micronutrientBalance)
  );

  const tone: SemanticTone = score >= 75 ? 'optimal' : score >= 52 ? 'attention' : 'alert';
  const statusLabel =
    !isUnlocked
      ? 'Prévia em formação'
      : score >= 85
        ? 'Excelente'
        : score >= 75
          ? 'Ótimo'
          : score >= 52
            ? 'Em ajuste'
            : 'Atenção';

  const contributors: ScoreContributor[] = [];

  if (proteinPacingRatio >= 0.85) {
    contributors.push({
      id: 'protein-high',
      label: 'Proteína no ritmo',
      detail: `${Math.round(consumedProtein)}g de ${safeTargetProtein}g`,
      impact: 'positive',
    });
  } else {
    contributors.push({
      id: 'protein-low',
      label: 'Proteína abaixo',
      detail: `${Math.round((consumedProtein / safeTargetProtein) * 100)}% da meta`,
      impact: 'negative',
    });
  }

  if (inNaturaPct >= 75 && ultraProcessedCount === 0) {
    contributors.push({
      id: 'nova-clean',
      label: `${inNaturaPct}% in natura`,
      detail: 'Base TACO limpa',
      impact: 'positive',
    });
  } else if (ultraProcessedCount > 0) {
    contributors.push({
      id: 'nova-4',
      label: `${ultraProcessedCount} ultraprocessado${ultraProcessedCount > 1 ? 's' : ''}`,
      detail: 'NOVA 4 reduz a nota',
      impact: 'negative',
    });
  }

  if (fiberPoints >= 10) {
    contributors.push({
      id: 'fiber-good',
      label: 'Boas fibras',
      detail: `${consumedFiberG.toFixed(1)}g/${safeTargetFiber}g`,
      impact: 'positive',
    });
  } else {
    contributors.push({
      id: 'fiber-low',
      label: 'Fibras baixas',
      detail: `Faltam ${Math.max(0, Math.round(safeTargetFiber - consumedFiberG))}g`,
      impact: 'negative',
    });
  }

  if (kcalRatio > 1.08) {
    contributors.push({
      id: 'kcal-over',
      label: 'Acima das calorias',
      detail: `+${Math.round(consumedCalories - safeTargetKcal)} kcal`,
      impact: 'negative',
    });
  } else if (sodiumRatio > 0.85) {
    contributors.push({
      id: 'sodium-high',
      label: 'Sódio elevado',
      detail: `${Math.round(consumedSodiumMg)}mg OMS`,
      impact: 'negative',
    });
  } else if (sugarRatio > 0.85) {
    contributors.push({
      id: 'sugar-high',
      label: 'Açúcar perto do teto',
      detail: `${consumedSugarG.toFixed(0)}g/${maxSugarG}g`,
      impact: 'negative',
    });
  }

  return {
    score,
    isUnlocked,
    unlockProgressPct,
    tone,
    statusLabel,
    breakdown: {
      caloriePrecision,
      proteinScore,
      foodQuality,
      micronutrientBalance,
    },
    contributors: contributors.slice(0, 4),
  };
}

export function buildDailyBudgetGuidance(params: {
  profile: UserProfile;
  dietPlan: DietPlan;
  activeCalorieTarget: number;
  todayMeals: MealLog[];
  allMeals: MealLog[];
  favorites: FavoriteMeal[];
  waterCupsToday?: number;
  todayHabits?: DailyHabitsLog;
}): DailyBudgetGuidance {
  const {
    dietPlan,
    activeCalorieTarget,
    todayMeals,
    allMeals,
    favorites,
    waterCupsToday = 0,
    todayHabits = {},
  } = params;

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

  // 3) Compute Nutrition Score (0-100)
  const nutritionScore = calculateNutritionScore({
    meals: todayMeals,
    targetCalories: activeCalorieTarget,
    targetProteinG: dietPlan.proteinG,
    targetFiberG: dietPlan.fiberG,
    maxSodiumMg,
    maxSugarG,
  });

  // 4) Build Smart Daily Briefing (Bevel Intelligence-style on-screen synthesis)
  const proteinPct = Math.min(130, Math.round((consumedProtein / Math.max(1, dietPlan.proteinG)) * 100));
  const missingFiberG = Math.max(0, Math.round(dietPlan.fiberG - consumedFiberG));
  const targetWaterCups = Math.max(6, Math.round((dietPlan.waterLiters * 1000) / 250));
  const missingWaterCups = Math.max(0, targetWaterCups - waterCupsToday);
  const topSuggestion = canEatNow[0];
  const fiberSuggestion =
    canEatNow.find((c) => (c.itemPayload.fiberG ?? 0) >= 2.5) || topSuggestion;

  let dailyBriefing: DailyBriefing;

  if (todayMeals.length === 0) {
    dailyBriefing = {
      tone: 'attention',
      badge: 'Briefing Inicial',
      headline: `Meta de hoje: ${activeCalorieTarget} kcal e ${dietPlan.proteinG}g de proteína.`,
      recommendation: topSuggestion
        ? `Comece registrando sua primeira refeição (ex.: ${topSuggestion.name}) para destravar seu Nutrition Score e acompanhar a qualidade em tempo real.`
        : 'Registre sua primeira refeição pelo botão + para destravar seu Nutrition Score do dia.',
      suggestedPrompt: 'Monte uma sugestão de café da manhã ou primeira refeição para bater minhas metas hoje.',
      projectedScore: null,
    };
  } else if (remainingCalories < -150) {
    dailyBriefing = {
      tone: 'alert',
      badge: 'Alerta de Saldo',
      headline: `Você passou ${Math.abs(remainingCalories)} kcal da meta (${nutritionScore.score}/100 no Nutrition Score).`,
      recommendation:
        missingWaterCups > 2
          ? `Priorize apenas água (${missingWaterCups} copos restantes), chás ou vegetais leves agora e feche o dia sem ultraprocessados para preservar sua média semanal.`
          : 'Encerre o dia com líquidos sem calorias ou vegetais livres e retome o ritmo normal amanhã sem compensações extremas.',
      suggestedPrompt: `Passei ${Math.abs(remainingCalories)} kcal hoje. Como ajustar o restante do dia e amanhã sem prejudicar meu objetivo?`,
      projectedScore: null,
    };
  } else if (proteinPct >= 75 && missingFiberG >= 6) {
    const projected = Math.min(98, Math.max(84, nutritionScore.score + 8));
    const pickLabel = fiberSuggestion
      ? `${fiberSuggestion.name} (${fiberSuggestion.calories} kcal)`
      : 'aveia + fruta com casca';
    dailyBriefing = {
      tone: nutritionScore.score >= 75 ? 'optimal' : 'attention',
      badge: 'IA · Síntese do Dia',
      headline: `Sua proteína está em ${proteinPct}%, mas ainda faltam ${missingFiberG}g de fibras.`,
      recommendation: `Incluir ${pickLabel} aproveita os ${Math.max(0, remainingCalories)} kcal restantes e pode levar seu score acima de ${projected}.`,
      suggestedPrompt: `Minha proteína está em ${proteinPct}% e faltam ${missingFiberG}g de fibras dentro de ${Math.max(0, remainingCalories)} kcal. Sugira um lanche rápido da TACO.`,
      projectedScore: projected,
    };
  } else if (priorityMacro === 'protein' && remainingProteinG >= 20) {
    const projected = Math.min(96, Math.max(82, nutritionScore.score + 10));
    const proteinPick =
      canEatNow.find((c) => c.proteinG >= 14) || topSuggestion;
    dailyBriefing = {
      tone: proteinPct < 55 && consumedCalories > activeCalorieTarget * 0.55 ? 'alert' : 'attention',
      badge: 'IA · Foco em Proteína',
      headline: `Proteína em ${proteinPct}% (faltam ${remainingProteinG}g) com ${Math.max(0, remainingCalories)} kcal no saldo.`,
      recommendation: proteinPick
        ? `Priorize ${proteinPick.name} (${Math.round(proteinPick.proteinG)}g prot · ${proteinPick.calories} kcal) na próxima refeição para subir o score para ~${projected}.`
        : 'Priorize uma fonte de proteína magra na próxima refeição para equilibrar sua densidade proteica.',
      suggestedPrompt: `Faltam ${remainingProteinG}g de proteína em ${Math.max(0, remainingCalories)} kcal hoje. O que comer agora?`,
      projectedScore: projected,
    };
  } else {
    const habitsDone = Object.values(todayHabits).filter(Boolean).length;
    const waterNote =
      missingWaterCups >= 3
        ? ` Lembre-se de completar a hidratação (${missingWaterCups} copos restantes).`
        : habitsDone === 0
          ? ' Faça seu check-in rápido de hábitos no botão +.'
          : '';
    dailyBriefing = {
      tone: nutritionScore.tone,
      badge: nutritionScore.score >= 80 ? 'IA · Ritmo Excelente' : 'IA · Síntese do Dia',
      headline: `Nutrition Score em ${nutritionScore.score}/100 com ${inNaturaPct}% de alimentos in natura e proteína em ${proteinPct}%.`,
      recommendation: topSuggestion
        ? `Restam ${Math.max(0, remainingCalories)} kcal — ${topSuggestion.name} (${topSuggestion.calories} kcal) encaixa com precisão.${waterNote}`
        : `Restam ${Math.max(0, remainingCalories)} kcal para fechar a meta com consistência.${waterNote}`,
      suggestedPrompt: `Analise meu dia atual (Score ${nutritionScore.score}/100, ${remainingCalories} kcal restantes) e me diga como fechar o dia com nota máxima.`,
      projectedScore: Math.min(99, nutritionScore.score + 5),
    };
  }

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
    nutritionScore,
    dailyBriefing,
    canEatNow,
    avoidNow: avoidNow.slice(0, 4),
  };
}
