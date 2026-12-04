import { GoogleGenAI } from '@google/genai';
import { DietPlan, FoodItem, MealAnalysisResult, UserProfile } from '../types';
import { GOAL_META } from '../engine/nutritionEngine';
import { aiMealResponseSchema } from '../schemas/appSchemas';
import { parseNaturalMealTextLocally } from '../engine/naturalTextParser';
import { buildTacoGroundingContext } from '../data/tacoDatabase';

export interface AnalysisContext {
  profile: UserProfile;
  diet: DietPlan;
  activeTargetCalories?: number;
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

const MEAL_JSON_SCHEMA = {
  type: 'object',
  properties: {
    dishTitle: {
      type: 'string',
      description: 'Nome curto e descritivo do prato em português',
    },
    items: {
      type: 'array',
      description: 'Lista de alimentos identificados',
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
          fiberG: { type: 'number', description: 'Fibras alimentares em gramas' },
          sodiumMg: { type: 'number', description: 'Sódio estimado em miligramas (mg)' },
          sugarG: { type: 'number', description: 'Açúcares em gramas' },
          novaGroup: { type: 'number', description: 'Classificação NOVA de 1 (in natura) a 4 (ultraprocessado)' },
          confidence: { type: 'number', description: 'Confiança de 0 a 1' },
        },
        required: ['name', 'portionLabel', 'portionGrams', 'calories', 'proteinG', 'carbsG', 'fatG'],
      },
    },
    aiFeedback: {
      type: 'string',
      description: 'Análise curta em 2 frases conectando o prato à meta de dieta do usuário',
    },
    goalAlignment: {
      type: 'string',
      enum: ['ideal', 'atencao', 'excesso'],
      description: 'Quão bem o prato se encaixa no objetivo do usuário',
    },
  },
  required: ['dishTitle', 'items', 'aiFeedback', 'goalAlignment'],
};

export function evaluateAlignment(
  mealCalories: number,
  mealProtein: number,
  ctx: AnalysisContext
): { alignment: 'ideal' | 'atencao' | 'excesso'; feedback: string } {
  const effectiveTarget = ctx.activeTargetCalories || ctx.diet.targetCalories;
  const remainingAfter = effectiveTarget - (ctx.consumedTodayKcal + mealCalories);
  const mealShare = mealCalories / Math.max(1, effectiveTarget);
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
      feedback: `Excelente encaixe para ${goalLabel}! Entrega ${Math.round(mealProtein)}g de proteína de alto valor biológico, favorecendo sua meta de ${effectiveTarget} kcal/dia.`,
    };
  }

  return {
    alignment: 'atencao',
    feedback: `Boas calorias (${mealCalories} kcal), mas a proteína (${Math.round(mealProtein)}g) está abaixo do ideal por refeição para ${goalLabel}. Adicionar uma fonte magra (+15–20g de proteína) melhora a saciedade.`,
  };
}

export function recalculateMealTotals(items: FoodItem[]) {
  const totalCalories = Math.round(items.reduce((acc, it) => acc + it.calories, 0));
  const totalProteinG = Number(items.reduce((acc, it) => acc + it.proteinG, 0).toFixed(1));
  const totalCarbsG = Number(items.reduce((acc, it) => acc + it.carbsG, 0).toFixed(1));
  const totalFatG = Number(items.reduce((acc, it) => acc + it.fatG, 0).toFixed(1));
  const totalFiberG = Number(items.reduce((acc, it) => acc + (it.fiberG ?? 0), 0).toFixed(1));
  const totalSodiumMg = Math.round(items.reduce((acc, it) => acc + (it.sodiumMg ?? 0), 0));
  const totalSugarG = Number(items.reduce((acc, it) => acc + (it.sugarG ?? 0), 0).toFixed(1));
  return {
    totalCalories,
    totalProteinG,
    totalCarbsG,
    totalFatG,
    totalFiberG,
    totalSodiumMg,
    totalSugarG,
  };
}

function extractJsonPayload(rawText: string): string {
  const trimmed = rawText.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced?.[1]) {
    return fenced[1].trim();
  }
  const firstBrace = trimmed.indexOf('{');
  const lastBrace = trimmed.lastIndexOf('}');
  if (firstBrace >= 0 && lastBrace > firstBrace) {
    return trimmed.slice(firstBrace, lastBrace + 1);
  }
  return trimmed;
}

function parseAndValidateAiJson(rawText: string, source: 'gemini' | 'text-ai'): MealAnalysisResult {
  const jsonObj = JSON.parse(extractJsonPayload(rawText));
  const validated = aiMealResponseSchema.safeParse(jsonObj);

  if (!validated.success) {
    throw new Error('A resposta da IA não passou na validação de contrato (Zod). Tente novamente.');
  }

  const parsed = validated.data;
  const items: FoodItem[] = parsed.items.map((it, idx) => ({
    id: `ai-${idx}-${Date.now()}`,
    name: it.name,
    portionLabel: it.portionLabel || `${Math.round(it.portionGrams)}g`,
    portionGrams: Math.max(1, Math.round(it.portionGrams)),
    calories: Math.max(0, Math.round(it.calories)),
    proteinG: Number(it.proteinG.toFixed(1)),
    carbsG: Number(it.carbsG.toFixed(1)),
    fatG: Number(it.fatG.toFixed(1)),
    fiberG: typeof it.fiberG === 'number' ? Number(it.fiberG.toFixed(1)) : undefined,
    sodiumMg: typeof it.sodiumMg === 'number' ? Math.round(it.sodiumMg) : undefined,
    sugarG: typeof it.sugarG === 'number' ? Number(it.sugarG.toFixed(1)) : undefined,
    novaGroup:
      it.novaGroup === 1 || it.novaGroup === 2 || it.novaGroup === 3 || it.novaGroup === 4
        ? it.novaGroup
        : undefined,
    confidence: typeof it.confidence === 'number' ? it.confidence : 0.9,
  }));

  const totals = recalculateMealTotals(items);

  return {
    dishTitle: parsed.dishTitle,
    items,
    ...totals,
    aiFeedback: parsed.aiFeedback,
    goalAlignment: parsed.goalAlignment,
    source,
  };
}

export async function analyzeSampleDish(
  preset: SampleDishPreset,
  ctx: AnalysisContext
): Promise<MealAnalysisResult> {
  await new Promise((r) => setTimeout(r, 750));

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
    await new Promise((r) => setTimeout(r, 850));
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
        'Modo Demonstração ativo (sem chave Gemini). Você pode ajustar os alimentos e gramagens abaixo livremente, ou conectar sua chave gratuita da API Gemini para reconhecimento visual real!',
      goalAlignment: alignment,
      source: 'demo',
    };
  }

  const cleanBase64 = base64Data.replace(/^data:[^;]+;base64,/, '').trim();
  if (!cleanBase64) {
    throw new Error('A imagem processada está vazia. Tente selecionar outra foto.');
  }
  const safeMimeType = mimeType && mimeType.startsWith('image/') ? mimeType : 'image/jpeg';

  const goalInfo = GOAL_META[ctx.profile.goal];
  const remainingKcal = Math.max(0, ctx.diet.targetCalories - ctx.consumedTodayKcal);

  const tacoGrounding = userHint?.trim() ? buildTacoGroundingContext(userHint, 6) : '';

  const prompt = [
    'Você é um nutricionista esportivo brasileiro especialista em análise visual de refeições baseado oficialmente na Tabela TACO (NEPA/UNICAMP 4ª ed.).',
    'Analise cuidadosamente a foto do prato enviada e identifique cada alimento visível, estimando a porção em gramas, calorias (kcal), proteínas (g), carboidratos (g), gorduras (g), fibras (g) e sódio (mg).',
    `Contexto do usuário: objetivo=${goalInfo.label}, meta diária=${ctx.diet.targetCalories} kcal (P:${ctx.diet.proteinG}g, C:${ctx.diet.carbsG}g, G:${ctx.diet.fatG}g), calorias restantes hoje=${remainingKcal} kcal.`,
    userHint?.trim() ? `Observação do usuário sobre o prato: "${userHint.trim()}".` : '',
    tacoGrounding,
    'Responda estritamente em JSON válido seguindo o schema solicitado, em Português do Brasil. No campo aiFeedback, dê uma recomendação prática e objetiva conectando este prato ao objetivo e à dieta do usuário.',
  ]
    .filter(Boolean)
    .join('\n');

  const inlineImageBlock = { type: 'image' as const, data: cleanBase64, mime_type: safeMimeType };
  const interaction = await executeVisionWithFallback(resolvedKey, prompt, inlineImageBlock, safeMimeType, cleanBase64);

  const rawText = interaction.output_text;
  if (!rawText) {
    throw new Error('A IA não retornou dados estruturados para esta imagem. Tente uma foto mais nítida.');
  }

  return parseAndValidateAiJson(rawText, 'gemini');
}

const VISION_MODEL_CHAIN = ['gemini-4-hydrogen', 'gemini-3.5-flash-lite'] as const;
const HYDROGEN_503_RETRY_DELAY_MS = 1800;

function isRetryable503Error(err: unknown): boolean {
  const status = (err as { statusCode?: number; status?: number })?.statusCode ??
    (err as { statusCode?: number; status?: number })?.status;
  const msg = err instanceof Error ? err.message.toLowerCase() : String(err).toLowerCase();
  return (
    status === 503 ||
    msg.includes('503') ||
    msg.includes('high demand') ||
    msg.includes('overloaded') ||
    msg.includes('unavailable')
  );
}

function isCapacityOrRateError(err: unknown): boolean {
  const status = (err as { statusCode?: number; status?: number })?.statusCode ??
    (err as { statusCode?: number; status?: number })?.status;
  const msg = err instanceof Error ? err.message.toLowerCase() : String(err).toLowerCase();
  return (
    isRetryable503Error(err) ||
    status === 429 ||
    msg.includes('429') ||
    msg.includes('resource_exhausted')
  );
}

async function runWithModelFallback<T>(runForModel: (model: string) => Promise<T>): Promise<T> {
  let lastCapacityErr: unknown;
  for (let i = 0; i < VISION_MODEL_CHAIN.length; i++) {
    const model = VISION_MODEL_CHAIN[i];
    try {
      return await runForModel(model);
    } catch (err) {
      if (i === 0 && isRetryable503Error(err)) {
        await new Promise((r) => setTimeout(r, HYDROGEN_503_RETRY_DELAY_MS));
        try {
          return await runForModel(model);
        } catch (retryErr) {
          if (isCapacityOrRateError(retryErr)) {
            lastCapacityErr = retryErr;
            continue;
          }
          throw retryErr;
        }
      }
      if (isCapacityOrRateError(err)) {
        lastCapacityErr = err;
        continue;
      }
      throw err;
    }
  }
  throw lastCapacityErr;
}

function isBadRequestImageError(err: unknown): boolean {
  const status = (err as { statusCode?: number; status?: number })?.statusCode ??
    (err as { statusCode?: number; status?: number })?.status;
  const msg = err instanceof Error ? err.message.toLowerCase() : String(err).toLowerCase();
  return (
    status === 400 ||
    msg.includes('400') ||
    msg.includes('not supported') ||
    msg.includes('invalid_argument')
  );
}

function base64ToBlob(base64: string, mimeType: string): Blob {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mimeType });
}

async function createVisionInteraction(
  client: GoogleGenAI,
  prompt: string,
  imageBlock:
    | { type: 'image'; data: string; mime_type: string }
    | { type: 'image'; uri: string; mime_type: string },
  withResponseFormat: boolean
) {
  return runWithModelFallback((model) =>
    client.interactions.create({
      model,
      input: [{ type: 'text', text: prompt }, imageBlock],
      ...(withResponseFormat
        ? {
            response_format: {
              type: 'text',
              mime_type: 'application/json',
              schema: MEAL_JSON_SCHEMA,
            },
          }
        : {}),
    })
  );
}

async function executeVisionWithFallback(
  apiKey: string,
  prompt: string,
  inlineImageBlock: { type: 'image'; data: string; mime_type: string },
  mimeType: string,
  cleanBase64: string
) {
  const defaultClient = new GoogleGenAI({ apiKey });
  try {
    return await createVisionInteraction(defaultClient, prompt, inlineImageBlock, true);
  } catch (primaryErr) {
    if (!isBadRequestImageError(primaryErr)) throw primaryErr;
  }

  // Fallback 1: explicit v1beta endpoint (required for some Interactions API features/accounts)
  const betaClient = new GoogleGenAI({ apiKey, apiVersion: 'v1beta' });
  try {
    return await createVisionInteraction(betaClient, prompt, inlineImageBlock, true);
  } catch (betaErr) {
    if (!isBadRequestImageError(betaErr)) throw betaErr;
  }

  // Fallback 2: upload image via Files API and pass URI instead of inline base64
  try {
    const uploaded = await betaClient.files.upload({
      file: base64ToBlob(cleanBase64, mimeType),
      config: { mimeType },
    });
    if (uploaded.uri) {
      const uriImageBlock = {
        type: 'image' as const,
        uri: uploaded.uri,
        mime_type: uploaded.mimeType || mimeType,
      };
      try {
        return await createVisionInteraction(betaClient, prompt, uriImageBlock, true);
      } catch (uriErr) {
        if (!isBadRequestImageError(uriErr)) throw uriErr;
        return await createVisionInteraction(betaClient, prompt, uriImageBlock, false);
      }
    }
  } catch (uploadErr) {
    if (!isBadRequestImageError(uploadErr)) throw uploadErr;
  }

  // Fallback 3: inline image without structured response_format (prompt already enforces JSON)
  return createVisionInteraction(betaClient, prompt, inlineImageBlock, false);
}

export async function analyzeNaturalTextMeal(
  mealText: string,
  ctx: AnalysisContext
): Promise<MealAnalysisResult> {
  const cleanedText = mealText.trim();
  if (!cleanedText) {
    throw new Error('Descreva o que você comeu antes de calcular.');
  }

  const resolvedKey =
    (ctx.apiKey && ctx.apiKey.trim()) ||
    (import.meta.env.VITE_GEMINI_API_KEY as string | undefined)?.trim();

  if (!resolvedKey) {
    await new Promise((r) => setTimeout(r, 450));
    const parsedItems = parseNaturalMealTextLocally(cleanedText);
    if (parsedItems.length === 0) {
      throw new Error(
        'Não reconheci os alimentos no texto local. Tente incluir itens comuns como "150g de frango, 4 colheres de arroz, 1 concha de feijão, 2 ovos, 1 banana" ou conecte sua chave Gemini AI.'
      );
    }
    const totals = recalculateMealTotals(parsedItems);
    const { alignment, feedback } = evaluateAlignment(totals.totalCalories, totals.totalProteinG, ctx);
    const shortTitle =
      parsedItems.length === 1
        ? parsedItems[0].name
        : `${parsedItems[0].name.split(' ')[0]} + ${parsedItems.length - 1} item(ns)`;

    return {
      dishTitle: shortTitle,
      items: parsedItems,
      ...totals,
      aiFeedback: `${feedback} (Calculado instantaneamente via parser brasileiro TACO.)`,
      goalAlignment: alignment,
      source: 'text-local',
    };
  }

  const client = new GoogleGenAI({ apiKey: resolvedKey });
  const goalInfo = GOAL_META[ctx.profile.goal];
  const remainingKcal = Math.max(0, ctx.diet.targetCalories - ctx.consumedTodayKcal);

  const tacoGrounding = buildTacoGroundingContext(cleanedText, 8);

  const prompt = [
    'Você é um nutricionista esportivo brasileiro especialista na Tabela TACO (NEPA/UNICAMP 4ª ed.).',
    `O usuário descreveu sua refeição em texto livre: "${cleanedText}".`,
    'Separe cada alimento mencionado, converta medidas caseiras brasileiras (colher, concha, fatia, scoop, unidade) para gramas e calcule calorias, proteínas, carboidratos, gorduras, fibras e sódio.',
    tacoGrounding,
    `Contexto do usuário: objetivo=${goalInfo.label}, meta diária=${ctx.diet.targetCalories} kcal (P:${ctx.diet.proteinG}g, C:${ctx.diet.carbsG}g, G:${ctx.diet.fatG}g), calorias restantes hoje=${remainingKcal} kcal.`,
    'Responda estritamente em JSON válido seguindo o schema solicitado, em Português do Brasil.',
  ]
    .filter(Boolean)
    .join('\n');

  const interaction = await runWithModelFallback((model) =>
    client.interactions.create({
      model,
      input: prompt,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: MEAL_JSON_SCHEMA,
      },
    })
  );

  const rawText = interaction.output_text;
  if (!rawText) {
    throw new Error('A IA não retornou dados estruturados para esta descrição.');
  }

  return parseAndValidateAiJson(rawText, 'text-ai');
}
