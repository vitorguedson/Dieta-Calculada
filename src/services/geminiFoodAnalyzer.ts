import { GoogleGenAI } from '@google/genai';
import { DietPlan, FoodItem, MealAnalysisResult, UserProfile } from '../types';
import { GOAL_META } from '../engine/nutritionEngine';

export interface AnalysisContext {
  profile: UserProfile;
  diet: DietPlan;
  consumedTodayKcal: number;
  consumedTodayProtein: number;
  apiKey?: string;
}

export interface SampleDishPreset {
  id: string;
  name: string;
  subtitle: string;
  imageUrl: string;
  mealType: 'breakfast' | 'lunch' | 'post_workout' | 'dinner';
  items: Omit<FoodItem, 'id'>[];
}

export const SAMPLE_DISHES: SampleDishPreset[] = [
  {
    id: 'frango-arroz-feijao',
    name: 'Prato Fit Brasileiro',
    subtitle: 'Frango grelhado, arroz, feijão e salada',
    imageUrl: '/samples/prato-fit-brasileiro.jpg',
    mealType: 'lunch',
    items: [
      {
        name: 'Peito de frango grelhado',
        portionLabel: '1 filé grande (~160g)',
        portionGrams: 160,
        calories: 256,
        proteinG: 49,
        carbsG: 0,
        fatG: 5.5,
        confidence: 0.96,
      },
      {
        name: 'Arroz branco cozido',
        portionLabel: '4 colheres de sopa (~130g)',
        portionGrams: 130,
        calories: 166,
        proteinG: 3.2,
        carbsG: 36.5,
        fatG: 0.4,
        confidence: 0.94,
      },
      {
        name: 'Feijão carioca cozido',
        portionLabel: '1 concha média (~100g)',
        portionGrams: 100,
        calories: 76,
        proteinG: 4.8,
        carbsG: 13.6,
        fatG: 0.5,
        confidence: 0.92,
      },
      {
        name: 'Salada verde com tomate e azeite',
        portionLabel: '1 porção + 1 fio azeite (~85g)',
        portionGrams: 85,
        calories: 72,
        proteinG: 1.4,
        carbsG: 4.2,
        fatG: 5.6,
        confidence: 0.9,
      },
    ],
  },
  {
    id: 'salmao-batata-doce',
    name: 'Bowl Pós-Treino Salmão',
    subtitle: 'Salmão grelhado, batata-doce, brócolis e abacate',
    imageUrl: '/samples/bowl-salmao-pos-treino.jpg',
    mealType: 'dinner',
    items: [
      {
        name: 'Filé de salmão grelhado',
        portionLabel: '1 posta média (~150g)',
        portionGrams: 150,
        calories: 312,
        proteinG: 33,
        carbsG: 0,
        fatG: 19.5,
        confidence: 0.95,
      },
      {
        name: 'Batata-doce assada em cubos',
        portionLabel: '1 porção média (~150g)',
        portionGrams: 150,
        calories: 129,
        proteinG: 2.4,
        carbsG: 30,
        fatG: 0.2,
        confidence: 0.93,
      },
      {
        name: 'Brócolis no vapor',
        portionLabel: '1 xícara cheia (~90g)',
        portionGrams: 90,
        calories: 31,
        proteinG: 2.6,
        carbsG: 6,
        fatG: 0.3,
        confidence: 0.95,
      },
      {
        name: 'Abacate fatiado',
        portionLabel: '1/4 de unidade (~50g)',
        portionGrams: 50,
        calories: 80,
        proteinG: 1,
        carbsG: 4.2,
        fatG: 7.3,
        confidence: 0.91,
      },
    ],
  },
  {
    id: 'cafe-proteico',
    name: 'Café Proteico & Energia',
    subtitle: 'Ovos mexidos, pão integral, aveia e frutas',
    imageUrl: '/samples/cafe-proteico.jpg',
    mealType: 'breakfast',
    items: [
      {
        name: 'Ovos mexidos cremosos',
        portionLabel: '3 unidades (~150g)',
        portionGrams: 150,
        calories: 228,
        proteinG: 19.2,
        carbsG: 1.8,
        fatG: 16,
        confidence: 0.96,
      },
      {
        name: 'Pão de fermentação natural integral',
        portionLabel: '2 fatias (~70g)',
        portionGrams: 70,
        calories: 174,
        proteinG: 6.8,
        carbsG: 32,
        fatG: 2.1,
        confidence: 0.92,
      },
      {
        name: 'Bowl de frutas vermelhas com aveia',
        portionLabel: '1 tigela pequena (~110g)',
        portionGrams: 110,
        calories: 118,
        proteinG: 3.5,
        carbsG: 22,
        fatG: 2.2,
        confidence: 0.9,
      },
    ],
  },
];

function evaluateAlignment(
  mealCalories: number,
  mealProtein: number,
  ctx: AnalysisContext
): { alignment: 'ideal' | 'atencao' | 'excesso'; feedback: string } {
  const remainingAfter = ctx.diet.targetCalories - (ctx.consumedTodayKcal + mealCalories);
  const mealShare = mealCalories / ctx.diet.targetCalories;
  const goalLabel = GOAL_META[ctx.profile.goal].shortLabel;

  if (remainingAfter < -250 || mealShare > 0.52) {
    return {
      alignment: 'excesso',
      feedback: `Prato calórico (${mealCalories} kcal) para sua meta de ${goalLabel}. Considere reduzir 20–30% da porção de carboidratos/gorduras ou compensar nas próximas refeições para proteger seu saldo diário.`,
    };
  }

  if (mealProtein >= Math.round(ctx.diet.proteinG * 0.18)) {
    return {
      alignment: 'ideal',
      feedback: `Excelente encaixe para ${goalLabel}! Entrega ${Math.round(mealProtein)}g de proteína de alto valor biológico, favorecendo sua recuperação muscular e mantendo você dentro da meta de ${ctx.diet.targetCalories} kcal/dia.`,
    };
  }

  return {
    alignment: 'atencao',
    feedback: `Boas calorias (${mealCalories} kcal), mas a proteína (${Math.round(mealProtein)}g) está um pouco abaixo do ideal por refeição para ${goalLabel}. Adicionar uma fonte magra (+15–20g de proteína) otimiza o resultado do seu treino.`,
  };
}

export function recalculateMealTotals(items: FoodItem[]) {
  const totalCalories = Math.round(items.reduce((acc, it) => acc + it.calories, 0));
  const totalProteinG = Number(items.reduce((acc, it) => acc + it.proteinG, 0).toFixed(1));
  const totalCarbsG = Number(items.reduce((acc, it) => acc + it.carbsG, 0).toFixed(1));
  const totalFatG = Number(items.reduce((acc, it) => acc + it.fatG, 0).toFixed(1));
  return { totalCalories, totalProteinG, totalCarbsG, totalFatG };
}

export async function analyzeSampleDish(
  preset: SampleDishPreset,
  ctx: AnalysisContext
): Promise<MealAnalysisResult> {
  // Subtle realistic processing delay for smooth scanning UX
  await new Promise((r) => setTimeout(r, 850));

  const items: FoodItem[] = preset.items.map((it, idx) => ({
    ...it,
    id: `${preset.id}-${idx}-${Date.now()}`,
  }));

  const totals = recalculateMealTotals(items);
  const { alignment, feedback } = evaluateAlignment(totals.totalCalories, totals.totalProteinG, ctx);

  return {
    dishTitle: preset.name,
    items,
    ...totals,
    aiFeedback: feedback,
    goalAlignment: alignment,
    source: 'demo',
  };
}

export async function analyzePlatePhoto(
  base64Data: string,
  mimeType: string,
  ctx: AnalysisContext,
  userHint?: string
): Promise<MealAnalysisResult> {
  const resolvedKey =
    (ctx.apiKey && ctx.apiKey.trim()) ||
    (import.meta.env.VITE_GEMINI_API_KEY as string | undefined)?.trim();

  if (!resolvedKey) {
    // Fallback smart estimation mode when no Gemini API key is configured yet
    await new Promise((r) => setTimeout(r, 950));
    const fallbackItems: FoodItem[] = [
      {
        id: `demo-1-${Date.now()}`,
        name: 'Proteína Principal (ex: Frango / Carne / Peixe)',
        portionLabel: '1 porção média (~150g)',
        portionGrams: 150,
        calories: 245,
        proteinG: 42,
        carbsG: 0,
        fatG: 7.5,
        confidence: 0.78,
      },
      {
        id: `demo-2-${Date.now()}`,
        name: 'Carboidrato Base (ex: Arroz / Batata / Massa)',
        portionLabel: '1 porção média (~140g)',
        portionGrams: 140,
        calories: 185,
        proteinG: 3.8,
        carbsG: 40,
        fatG: 0.8,
        confidence: 0.76,
      },
      {
        id: `demo-3-${Date.now()}`,
        name: 'Vegetais & Molho / Azeite',
        portionLabel: '1 porção (~90g)',
        portionGrams: 90,
        calories: 82,
        proteinG: 2.1,
        carbsG: 6.5,
        fatG: 5.5,
        confidence: 0.74,
      },
    ];
    const totals = recalculateMealTotals(fallbackItems);
    const { alignment } = evaluateAlignment(totals.totalCalories, totals.totalProteinG, ctx);

    return {
      dishTitle: userHint?.trim() || 'Prato Analisado (Modo Estimativa)',
      items: fallbackItems,
      ...totals,
      aiFeedback:
        'Modo Demonstração ativo (sem chave Gemini). Você pode ajustar os alimentos e gramagens abaixo livremente, ou conectar sua chave gratuita da API Gemini no topo para reconhecimento visual real por IA!',
      goalAlignment: alignment,
      source: 'demo',
    };
  }

  const client = new GoogleGenAI({ apiKey: resolvedKey });
  const goalInfo = GOAL_META[ctx.profile.goal];
  const remainingKcal = Math.max(0, ctx.diet.targetCalories - ctx.consumedTodayKcal);

  const prompt = [
    'Você é um nutricionista esportivo brasileiro especialista em análise visual de refeições.',
    'Analise cuidadosamente a foto do prato enviada e identifique cada alimento visível, estimando a porção em gramas, calorias (kcal), proteínas (g), carboidratos (g) e gorduras (g).',
    `Contexto do usuário: objetivo=${goalInfo.label}, meta diária=${ctx.diet.targetCalories} kcal (P:${ctx.diet.proteinG}g, C:${ctx.diet.carbsG}g, G:${ctx.diet.fatG}g), calorias restantes hoje=${remainingKcal} kcal.`,
    userHint?.trim() ? `Observação do usuário sobre o prato: "${userHint.trim()}".` : '',
    'Responda estritamente em JSON válido seguindo o schema solicitado, em Português do Brasil. No campo aiFeedback, dê uma recomendação prática e objetiva conectando este prato ao objetivo e ao treino do usuário.',
  ]
    .filter(Boolean)
    .join('\n');

  const responseSchema = {
    type: 'object',
    properties: {
      dishTitle: {
        type: 'string',
        description: 'Nome curto e descritivo do prato em português',
      },
      items: {
        type: 'array',
        description: 'Lista de alimentos identificados no prato',
        items: {
          type: 'object',
          properties: {
            name: { type: 'string', description: 'Nome do alimento em português' },
            portionLabel: { type: 'string', description: 'Ex: 1 filé médio (~150g)' },
            portionGrams: { type: 'number', description: 'Peso estimado em gramas' },
            calories: { type: 'number', description: 'Calorias estimadas (kcal)' },
            proteinG: { type: 'number', description: 'Proteínas em gramas' },
            carbsG: { type: 'number', description: 'Carboidratos em gramas' },
            fatG: { type: 'number', description: 'Gorduras em gramas' },
            confidence: { type: 'number', description: 'Confiança de 0 a 1' },
          },
          required: ['name', 'portionLabel', 'portionGrams', 'calories', 'proteinG', 'carbsG', 'fatG'],
        },
      },
      aiFeedback: {
        type: 'string',
        description: 'Análise curta em 2 frases conectando o prato à meta de dieta e treino do usuário',
      },
      goalAlignment: {
        type: 'string',
        enum: ['ideal', 'atencao', 'excesso'],
        description: 'Quão bem o prato se encaixa no objetivo do usuário',
      },
    },
    required: ['dishTitle', 'items', 'aiFeedback', 'goalAlignment'],
  };

  const interaction = await client.interactions.create({
    model: 'gemini-4-hydrogen',
    input: [
      { type: 'text', text: prompt },
      { type: 'image', data: base64Data, mime_type: mimeType },
    ],
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: responseSchema,
    },
  });

  const rawText = interaction.output_text;
  if (!rawText) {
    throw new Error('A IA não retornou dados estruturados para esta imagem. Tente uma foto mais nítida.');
  }

  const parsed = JSON.parse(rawText) as {
    dishTitle: string;
    items: Omit<FoodItem, 'id'>[];
    aiFeedback: string;
    goalAlignment: 'ideal' | 'atencao' | 'excesso';
  };

  const items: FoodItem[] = (parsed.items || []).map((it, idx) => ({
    id: `ai-${idx}-${Date.now()}`,
    name: it.name || 'Alimento identificado',
    portionLabel: it.portionLabel || `${Math.round(it.portionGrams || 100)}g`,
    portionGrams: Math.max(1, Math.round(Number(it.portionGrams) || 100)),
    calories: Math.max(0, Math.round(Number(it.calories) || 0)),
    proteinG: Number((Number(it.proteinG) || 0).toFixed(1)),
    carbsG: Number((Number(it.carbsG) || 0).toFixed(1)),
    fatG: Number((Number(it.fatG) || 0).toFixed(1)),
    confidence: typeof it.confidence === 'number' ? it.confidence : 0.88,
  }));

  const totals = recalculateMealTotals(items);

  return {
    dishTitle: parsed.dishTitle || 'Prato Identificado por IA',
    items,
    ...totals,
    aiFeedback: parsed.aiFeedback || 'Análise concluída com sucesso.',
    goalAlignment: parsed.goalAlignment || 'ideal',
    source: 'gemini',
  };
}
