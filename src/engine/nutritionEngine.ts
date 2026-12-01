import { ActivityLevel, DietPlan, GoalType, SuggestedMeal, UserProfile } from '../types';

export const GOAL_META: Record<
  GoalType,
  {
    label: string;
    shortLabel: string;
    tagline: string;
    accentColor: string;
    badgeClass: string;
  }
> = {
  cut: {
    label: 'Emagrecimento & Definição',
    shortLabel: 'Cutting',
    tagline: 'Déficit calórico controlado com alta proteína para preservar massa magra.',
    accentColor: '#10b981',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  recomp: {
    label: 'Recomposição Corporal',
    shortLabel: 'Recomposição',
    tagline: 'Perda gradual de gordura aliada ao ganho de tônus e força muscular.',
    accentColor: '#0ea5e9',
    badgeClass: 'bg-sky-50 text-sky-700 border-sky-200',
  },
  bulk: {
    label: 'Hipertrofia & Ganho de Massa',
    shortLabel: 'Bulking Limpo',
    tagline: 'Superávit limpo com foco em carboidratos estratégicos e sobrecarga progressiva.',
    accentColor: '#f59e0b',
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
  },
  maintain: {
    label: 'Manutenção & Longevidade',
    shortLabel: 'Manutenção',
    tagline: 'Equilíbrio energético sustentável para saúde metabólica e bem-estar diário.',
    accentColor: '#8b5cf6',
    badgeClass: 'bg-violet-50 text-violet-700 border-violet-200',
  },
  endurance: {
    label: 'Performance & Resistência',
    shortLabel: 'Resistência',
    tagline: 'Alta disponibilidade de glicogênio e recuperação acelerada para treinos intensos.',
    accentColor: '#ec4899',
    badgeClass: 'bg-pink-50 text-pink-700 border-pink-200',
  },
};

export const ACTIVITY_META: Record<ActivityLevel, { label: string; desc: string; factor: number }> = {
  sedentary: {
    label: 'Sedentário',
    desc: 'Trabalho sentado, pouca movimentação fora do treino',
    factor: 1.25,
  },
  light: {
    label: 'Levemente Ativo',
    desc: 'Caminhadas leves ou rotina ativa 1-3x/semana',
    factor: 1.38,
  },
  moderate: {
    label: 'Moderadamente Ativo',
    desc: 'Treinos consistentes 3-5x/semana e rotina ativa',
    factor: 1.55,
  },
  active: {
    label: 'Muito Ativo',
    desc: 'Treino intenso 5-6x/semana ou trabalho físico',
    factor: 1.72,
  },
  athlete: {
    label: 'Atleta / Alta Demanda',
    desc: 'Treinos duplos ou alto volume esportivo diário',
    factor: 1.9,
  },
};

export function calculateDietPlan(profile: UserProfile): DietPlan {
  // Mifflin-St Jeor Equation
  const baseBmr =
    10 * profile.weightKg +
    6.25 * profile.heightCm -
    5 * profile.age +
    (profile.sex === 'male' ? 5 : -161);

  const bmr = Math.round(Math.max(1100, baseBmr));
  const activityFactor = ACTIVITY_META[profile.activityLevel].factor;
  // Subtle boost if training days are high relative to baseline activity
  const trainingBonus = Math.max(0, (profile.trainingDaysPerWeek - 3) * 0.03);
  const tdee = Math.round(bmr * (activityFactor + trainingBonus));

  let calorieDelta = 0;
  let proteinPerKg = 1.8;
  let fatPerKg = 0.85;
  let strategyTitle = '';
  let strategyDescription = '';
  let weeklyPaceLabel = '';

  switch (profile.goal) {
    case 'cut':
      calorieDelta = -Math.round(Math.min(550, Math.max(350, tdee * 0.18)));
      proteinPerKg = 2.2;
      fatPerKg = 0.75;
      strategyTitle = 'Déficit Inteligente + Proteína Elevada';
      strategyDescription =
        'Mantemos a proteína alta (~2.2 g/kg) para blindar sua massa muscular enquanto o déficit moderado promove queima consistente de gordura sem derrubar a energia nos treinos.';
      weeklyPaceLabel = '-0,4 a -0,6 kg / semana';
      break;
    case 'recomp':
      calorieDelta = -Math.round(tdee * 0.06);
      proteinPerKg = 2.1;
      fatPerKg = 0.8;
      strategyTitle = 'Ciclagem Calórica para Recomposição';
      strategyDescription =
        'Calorias próximas à manutenção com leve déficit semanal, concentrando mais carboidratos nos dias de treino de força e reduzindo levemente nos dias de descanso.';
      weeklyPaceLabel = 'Peso estável · -% gordura / +% músculo';
      break;
    case 'bulk':
      calorieDelta = Math.round(Math.min(420, Math.max(250, tdee * 0.12)));
      proteinPerKg = 1.9;
      fatPerKg = 0.9;
      strategyTitle = 'Superávit Limpo (Lean Bulk)';
      strategyDescription =
        'Superávit controlado de +12% para maximizar a síntese proteica e a progressão de cargas com mínimo acúmulo de gordura corporal.';
      weeklyPaceLabel = '+0,25 a +0,4 kg / semana';
      break;
    case 'endurance':
      calorieDelta = Math.round(tdee * 0.05);
      proteinPerKg = 1.7;
      fatPerKg = 0.8;
      strategyTitle = 'Abastecimento de Glicogênio & Recuperação';
      strategyDescription =
        'Carboidratos priorizados ao redor das sessões aeróbicas e híbridas para sustentar ritmo alto, retardar a fadiga e acelerar a reposição energética.';
      weeklyPaceLabel = 'Foco em VO₂, ritmo e recuperação';
      break;
    case 'maintain':
    default:
      calorieDelta = 0;
      proteinPerKg = 1.8;
      fatPerKg = 0.85;
      strategyTitle = 'Normocalórica Equilibrada';
      strategyDescription =
        'Consumo alinhado ao seu gasto diário para sustentar composição corporal atual, vitalidade, sono de qualidade e constância nos treinos.';
      weeklyPaceLabel = 'Estabilidade corporal';
      break;
  }

  const minSafeKcal = profile.sex === 'female' ? 1250 : 1500;
  const targetCalories = Math.max(minSafeKcal, tdee + calorieDelta);

  const proteinG = Math.round(profile.weightKg * proteinPerKg);
  const fatG = Math.round(profile.weightKg * fatPerKg);
  const proteinKcal = proteinG * 4;
  const fatKcal = fatG * 9;
  const remainingKcal = Math.max(320, targetCalories - proteinKcal - fatKcal);
  const carbsG = Math.round(remainingKcal / 4);

  const totalMacroKcal = proteinKcal + fatKcal + carbsG * 4;
  const macroSplitPct = {
    protein: Math.round((proteinKcal / totalMacroKcal) * 100),
    carbs: Math.round(((carbsG * 4) / totalMacroKcal) * 100),
    fat: Math.max(10, 100 - Math.round((proteinKcal / totalMacroKcal) * 100) - Math.round(((carbsG * 4) / totalMacroKcal) * 100)),
  };

  // Training day vs rest day cycling (connects Diet & Training pillars!)
  const trainingDayOffset = profile.goal === 'recomp' ? 160 : profile.goal === 'cut' ? 120 : 150;
  const restDayOffset = profile.goal === 'recomp' ? -180 : profile.goal === 'cut' ? -120 : -150;
  const trainingDayCalories = targetCalories + trainingDayOffset;
  const restDayCalories = Math.max(minSafeKcal, targetCalories + restDayOffset);

  const fiberG = Math.round(Math.min(45, Math.max(24, (targetCalories / 1000) * 14)));
  const waterLiters = Number(((profile.weightKg * 38) / 1000).toFixed(1));

  const meals = buildMealDistribution(targetCalories, proteinG, carbsG, fatG, profile.goal);

  return {
    bmr,
    tdee,
    targetCalories,
    calorieDelta: targetCalories - tdee,
    trainingDayCalories,
    restDayCalories,
    proteinG,
    carbsG,
    fatG,
    fiberG,
    waterLiters,
    proteinPerKg,
    macroSplitPct,
    strategyTitle,
    strategyDescription,
    weeklyPaceLabel,
    meals,
  };
}

function buildMealDistribution(
  calories: number,
  proteinG: number,
  carbsG: number,
  fatG: number,
  goal: GoalType
): SuggestedMeal[] {
  const templates: {
    id: string;
    mealType: SuggestedMeal['mealType'];
    label: string;
    timeHint: string;
    pShare: number;
    cShare: number;
    fShare: number;
    foods: Record<GoalType, string[]>;
    synergy: string;
  }[] = [
    {
      id: 'meal-1',
      mealType: 'breakfast',
      label: 'Café da Manhã',
      timeHint: '07:30 – 08:30',
      pShare: 0.22,
      cShare: 0.24,
      fShare: 0.25,
      foods: {
        cut: ['3 ovos mexidos + 2 claras', 'Pão integral ou aveia (40g)', 'Mamão ou morangos'],
        recomp: ['Omelete de 3 ovos com queijo minas', 'Aveia com banana e canela', 'Café sem açúcar'],
        bulk: ['4 ovos mexidos com queijo', 'Mingau de aveia (70g) com banana e mel', 'Pasta de amendoim'],
        maintain: ['2-3 ovos + iogurte natural', 'Pão de fermentação natural', 'Fruta da estação'],
        endurance: ['Panqueca de aveia e banana', 'Iogurte grego + mel', 'Suco natural ou frutas vermelhas'],
      },
      synergy: 'Ativa síntese proteica matinal e estabiliza a glicemia.',
    },
    {
      id: 'meal-2',
      mealType: 'lunch',
      label: 'Almoço Principal',
      timeHint: '12:30 – 13:30',
      pShare: 0.30,
      cShare: 0.30,
      fShare: 0.30,
      foods: {
        cut: ['Peito de frango ou patinho grelhado', 'Arroz branco/integral + feijão', 'Salada colorida + azeite'],
        recomp: ['Frango grelhado ou tilápia', 'Arroz + feijão ou batata inglesa', 'Brócolis e salada com azeite'],
        bulk: ['Carne magra ou frango (180g+)', 'Arroz + feijão em porção generosa', 'Legumes salteados no azeite'],
        maintain: ['Proteína grelhada variada', 'Arroz, feijão e legumes assados', 'Salada verde com azeite'],
        endurance: ['Peixe ou frango grelhado', 'Macarrão ou arroz com legumes', 'Salada leve + abacate'],
      },
      synergy: 'Base energética do dia para sustentar foco e volume de treino.',
    },
    {
      id: 'meal-3',
      mealType: 'post_workout',
      label: 'Pré / Pós-Treino',
      timeHint: '16:30 – 18:00',
      pShare: 0.22,
      cShare: 0.28,
      fShare: 0.15,
      foods: {
        cut: ['Whey protein ou iogurte proteico', 'Banana ou maçã com aveia', 'Canela'],
        recomp: ['Shake de whey ou frango desfiado', 'Tapioca ou pão com mel', 'Fruta de rápida absorção'],
        bulk: ['Vitamina de whey, aveia e banana', 'Pão com doce de leite ou tapioca', 'Creatina 5g'],
        maintain: ['Iogurte natural com whey/granola', 'Banana ou sanduíche leve', 'Hidratação com eletrólitos'],
        endurance: ['Sanduíche de mel/geleia + proteína magra', 'Banana + bebida isotônica', 'Reposição rápida de carbo'],
      },
      synergy: 'Carboidrato estratégico + proteína rápida para desempenho e recuperação.',
    },
    {
      id: 'meal-4',
      mealType: 'dinner',
      label: 'Jantar Reparador',
      timeHint: '20:00 – 21:00',
      pShare: 0.26,
      cShare: 0.18,
      fShare: 0.30,
      foods: {
        cut: ['Filé de tilápia, salmão ou frango', 'Batata doce ou abóbora cabotiá', 'Legumes no vapor + salada'],
        recomp: ['Salmão, patinho ou omelete caprichado', 'Purê de batata ou mandioca', 'Salada com azeite extra virgem'],
        bulk: ['Carne vermelha magra ou salmão', 'Arroz ou macarrão + legumes', 'Azeite ou abacate'],
        maintain: ['Proteína leve (peixe, frango ou ovos)', 'Tubérculos ou arroz', 'Vegetais refogados'],
        endurance: ['Frango ou salmão assado', 'Batata inglesa ou arroz', 'Legumes ricos em potássio'],
      },
      synergy: 'Favorece reparação muscular noturna e qualidade do sono.',
    },
  ];

  return templates.map((t) => {
    const p = Math.round(proteinG * t.pShare);
    const c = Math.round(carbsG * t.cShare);
    const f = Math.round(fatG * t.fShare);
    const kcal = Math.round(p * 4 + c * 4 + f * 9);
    return {
      id: t.id,
      mealType: t.mealType,
      label: t.label,
      timeHint: t.timeHint,
      calories: kcal || Math.round(calories * 0.25),
      proteinG: p,
      carbsG: c,
      fatG: f,
      exampleFoods: t.foods[goal],
      synergyNote: t.synergy,
    };
  });
}
