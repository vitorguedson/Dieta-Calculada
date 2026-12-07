import { GoogleGenAI } from '@google/genai';
import {
  AiProviderConfig,
  DietPlan,
  FoodItem,
  MealLog,
  MealType,
  UserProfile,
} from '../types';
import { GOAL_META } from '../engine/nutritionEngine';
import { DailyBudgetGuidance } from '../engine/dietRecommendationEngine';
import { parseNaturalMealTextLocally } from '../engine/naturalTextParser';
import { buildTacoGroundingContext } from '../data/tacoDatabase';
import { recalculateMealTotals } from './geminiFoodAnalyzer';
import { fetchWithTimeout } from '../utils/fetchWithTimeout';

export interface AssistantChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  providerLabel?: string;
  detectedMeal?: {
    title: string;
    mealType: MealType;
    items: FoodItem[];
    totalCalories: number;
    totalProteinG: number;
    totalCarbsG: number;
    totalFatG: number;
    logged?: boolean;
  };
}

export interface AssistantContext {
  profile: UserProfile;
  dietPlan: DietPlan;
  guidance: DailyBudgetGuidance;
  todayMeals: MealLog[];
  aiConfig: AiProviderConfig;
}

const LOGGING_VERBS_REGEX =
  /\b(comi|almocei|jantei|tomei|lanchei|registrar|lancar|lançar|adiciona|adicionar|anota|anotar)\b/i;

function inferMealTypeFromMessage(text: string): MealType {
  const lower = text.toLowerCase();
  if (lower.includes('cafe') || lower.includes('café') || lower.includes('manha') || lower.includes('manhã')) {
    return 'breakfast';
  }
  if (lower.includes('almoc') || lower.includes('almoç')) return 'lunch';
  if (lower.includes('jant')) return 'dinner';
  if (lower.includes('treino') || lower.includes('whey')) return 'post_workout';
  return 'snack';
}

function buildSystemPrompt(ctx: AssistantContext, userText: string): string {
  const goalInfo = GOAL_META[ctx.profile.goal];
  const g = ctx.guidance;
  const eatenSummary =
    ctx.todayMeals.length > 0
      ? ctx.todayMeals.map((m) => `${m.dishTitle} (${m.totalCalories} kcal, P:${m.totalProteinG}g)`).join('; ')
      : 'nenhuma refeição registrada hoje ainda';

  const habitNames = g.canEatNow
    .filter((r) => r.fromUserHabit)
    .map((r) => r.name)
    .join(', ');

  const tacoGrounding = buildTacoGroundingContext(userText, 6);

  return [
    'Você é o Assistente de Dieta do aplicativo Dieta Calculada (base científica oficial: Tabela TACO NEPA/UNICAMP 4ª ed. com 597 alimentos, ISSN, OMS e Classificação NOVA).',
    'Responda sempre em Português do Brasil de forma objetiva, prática e encorajadora (máximo 2 parágrafos curtos ou lista objetiva).',
    `Usuário: ${ctx.profile.name}, ${ctx.profile.weightKg}kg, objetivo=${goalInfo.label}.`,
    `Saldo de hoje: consumiu ${g.consumedCalories} kcal de ${g.targetCalories} kcal (restam ${g.remainingCalories} kcal).`,
    `Nutrition Score hoje: ${g.nutritionScore.score}/100 (${g.nutritionScore.statusLabel}) — Precisão ${g.nutritionScore.breakdown.caloriePrecision}/25, Proteína ${g.nutritionScore.breakdown.proteinScore}/25, Qualidade TACO ${g.nutritionScore.breakdown.foodQuality}/25, Fibras/OMS ${g.nutritionScore.breakdown.micronutrientBalance}/25.`,
    `Briefing atual: ${g.dailyBriefing.headline} ${g.dailyBriefing.recommendation}`,
    `Macros restantes: Proteína ${g.remainingProteinG}g | Carboidratos ${g.remainingCarbsG}g | Gorduras ${g.remainingFatG}g.`,
    `Micronutrientes hoje (OMS/DRI): Fibras ${g.consumedFiberG}/${g.targetFiberG}g | Sódio ${g.consumedSodiumMg}/${g.maxSodiumMg}mg | Açúcar ${g.consumedSugarG}/${g.maxSugarG}g | In Natura ${g.inNaturaPct}%.`,
    `Já comeu hoje: ${eatenSummary}.`,
    habitNames ? `Alimentos que o usuário costuma comer: ${habitNames}.` : '',
    tacoGrounding,
    'Quando o usuário perguntar o que comer ou evitar, sugira alimentos brasileiros concretos com porção em gramas baseados na TACO que caibam no saldo calórico e macro restante.',
  ]
    .filter(Boolean)
    .join('\n');
}

function resolveGeminiKey(config: AiProviderConfig): string {
  return (
    config.geminiKey.trim() ||
    (import.meta.env.VITE_GEMINI_API_KEY as string | undefined)?.trim() ||
    ''
  );
}

export function getActiveProviderStatus(config: AiProviderConfig): {
  isConfigured: boolean;
  label: string;
} {
  if (config.provider === 'gemini') {
    const hasKey = Boolean(resolveGeminiKey(config));
    return {
      isConfigured: hasKey,
      label: hasKey ? 'Gemini 4 Hydrogen' : 'Assistente Local (TACO/OMS)',
    };
  }
  if (config.provider === 'openai') {
    const hasKey = Boolean(config.openaiKey.trim());
    return {
      isConfigured: hasKey,
      label: hasKey ? `OpenAI (${config.openaiModel || 'gpt-4o-mini'})` : 'Assistente Local (TACO/OMS)',
    };
  }
  if (config.provider === 'claude') {
    const hasKey = Boolean(config.claudeKey.trim());
    return {
      isConfigured: hasKey,
      label: hasKey ? `Claude (${config.claudeModel || 'sonnet'})` : 'Assistente Local (TACO/OMS)',
    };
  }
  return {
    isConfigured: Boolean(config.localBaseUrl.trim()),
    label: `Local (${config.localModel || 'ollama'})`,
  };
}

function buildOfflineReply(
  userText: string,
  ctx: AssistantContext,
  detectedItems: FoodItem[]
): string {
  const g = ctx.guidance;
  const lower = userText.toLowerCase();

  if (detectedItems.length > 0 && LOGGING_VERBS_REGEX.test(userText)) {
    const totals = recalculateMealTotals(detectedItems);
    const after = g.remainingCalories - totals.totalCalories;
    return `Identifiquei ${detectedItems.length} alimento(s) pela Tabela TACO somando **${totals.totalCalories} kcal** (P ${Math.round(totals.totalProteinG)}g · C ${Math.round(totals.totalCarbsG)}g · G ${Math.round(totals.totalFatG)}g). ${
      after >= 0
        ? `Ainda restarão ${after} kcal no seu saldo de hoje.`
        : `Isso ultrapassaria sua meta em ${Math.abs(after)} kcal.`
    } Clique no botão abaixo para lançar direto no seu Diário!`;
  }

  if (lower.includes('score') || lower.includes('nota') || lower.includes('pontu')) {
    const b = g.nutritionScore.breakdown;
    return `Seu **Nutrition Score** está em **${g.nutritionScore.score}/100** (${g.nutritionScore.statusLabel}):\n• Precisão calórica: ${b.caloriePrecision}/25\n• Ritmo proteico: ${b.proteinScore}/25\n• Qualidade TACO (in natura): ${b.foodQuality}/25\n• Fibras & limites OMS: ${b.micronutrientBalance}/25\n\n${g.dailyBriefing.recommendation}`;
  }

  if (lower.includes('evitar') || lower.includes('nao comer') || lower.includes('não comer')) {
    const alerts = g.avoidNow.map((a) => `• ${a.title} (${a.basis})`).join('\n');
    return `Com base no seu saldo atual (${g.remainingCalories} kcal restantes) e diretrizes da OMS/NOVA, recomendo evitar agora:\n${alerts}`;
  }

  if (
    lower.includes('comer') ||
    lower.includes('jantar') ||
    lower.includes('lanche') ||
    lower.includes('almoc') ||
    lower.includes('almoç') ||
    lower.includes('sug') ||
    lower.includes('recomend')
  ) {
    const picks = g.canEatNow
      .slice(0, 3)
      .map(
        (r) =>
          `• ${r.name} (${r.portionLabel} — ${r.calories} kcal, P ${Math.round(r.proteinG)}g)${r.fromUserHabit ? ' ★ do seu hábito' : ''}`
      )
      .join('\n');
    return `Você já consumiu ${g.consumedCalories} kcal e ainda tem **${g.remainingCalories} kcal** (faltam ${g.remainingProteinG}g de proteína). Boas opções que cabem agora:\n${picks}`;
  }

  return `Resumo do seu dia: você consumiu **${g.consumedCalories} kcal** de ${g.targetCalories} kcal (restam **${g.remainingCalories} kcal**). Faltam ${g.remainingProteinG}g de proteína, ${g.remainingCarbsG}g de carbo e ${g.remainingFatG}g de gordura. Você pode me pedir *"o que posso comer agora?"*, *"o que evitar?"* ou dizer *"comi 150g de frango e 4 colheres de arroz"* para registrar!`;
}

export async function sendDietAssistantMessage(
  userText: string,
  history: AssistantChatMessage[],
  ctx: AssistantContext
): Promise<AssistantChatMessage> {
  const cleanText = userText.trim();
  const parsedItems = parseNaturalMealTextLocally(cleanText);
  const looksLikeMealLog = parsedItems.length > 0 && LOGGING_VERBS_REGEX.test(cleanText);

  let detectedMeal: AssistantChatMessage['detectedMeal'] | undefined;
  if (looksLikeMealLog) {
    const totals = recalculateMealTotals(parsedItems);
    detectedMeal = {
      title:
        parsedItems.length === 1
          ? parsedItems[0].name
          : `${parsedItems[0].name.split(' ')[0]} + ${parsedItems.length - 1} item(ns)`,
      mealType: inferMealTypeFromMessage(cleanText),
      items: parsedItems,
      totalCalories: totals.totalCalories,
      totalProteinG: totals.totalProteinG,
      totalCarbsG: totals.totalCarbsG,
      totalFatG: totals.totalFatG,
    };
  }

  const status = getActiveProviderStatus(ctx.aiConfig);
  const systemPrompt = buildSystemPrompt(ctx, cleanText);
  const recentHistory = history.slice(-6).map((m) => ({
    role: m.role,
    content: m.text,
  }));

  let replyText = '';
  let usedLabel = status.label;

  try {
    if (ctx.aiConfig.provider === 'gemini') {
      const key = resolveGeminiKey(ctx.aiConfig);
      if (key) {
        const client = new GoogleGenAI({ apiKey: key });
        const conversationBlock = recentHistory
          .map((m) => `${m.role === 'user' ? 'Usuário' : 'Assistente'}: ${m.content}`)
          .join('\n');
        const fullPrompt = [
          systemPrompt,
          conversationBlock ? `Histórico recente:\n${conversationBlock}` : '',
          `Mensagem atual do usuário: ${cleanText}`,
        ]
          .filter(Boolean)
          .join('\n\n');

        const interaction = await client.interactions.create({
          model: 'gemini-4-hydrogen',
          input: fullPrompt,
        });
        replyText = interaction.output_text?.trim() || '';
      }
    } else if (ctx.aiConfig.provider === 'openai' && ctx.aiConfig.openaiKey.trim()) {
      const res = await fetchWithTimeout(
        'https://api.openai.com/v1/chat/completions',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${ctx.aiConfig.openaiKey.trim()}`,
          },
          body: JSON.stringify({
            model: ctx.aiConfig.openaiModel.trim() || 'gpt-4o-mini',
            messages: [
              { role: 'system', content: systemPrompt },
              ...recentHistory,
              { role: 'user', content: cleanText },
            ],
            temperature: 0.4,
          }),
        },
        18000
      );
      if (!res.ok) throw new Error(`OpenAI HTTP ${res.status}`);
      const data = (await res.json()) as {
        choices?: { message?: { content?: string } }[];
      };
      replyText = data.choices?.[0]?.message?.content?.trim() || '';
    } else if (ctx.aiConfig.provider === 'claude' && ctx.aiConfig.claudeKey.trim()) {
      const res = await fetchWithTimeout(
        'https://api.anthropic.com/v1/messages',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-api-key': ctx.aiConfig.claudeKey.trim(),
            'anthropic-version': '2023-06-01',
            'anthropic-dangerous-direct-browser-access': 'true',
          },
          body: JSON.stringify({
            model: ctx.aiConfig.claudeModel.trim() || 'claude-sonnet-4-20250514',
            max_tokens: 512,
            system: systemPrompt,
            messages: [...recentHistory, { role: 'user', content: cleanText }],
          }),
        },
        18000
      );
      if (!res.ok) throw new Error(`Claude HTTP ${res.status}`);
      const data = (await res.json()) as {
        content?: { type: string; text?: string }[];
      };
      replyText = data.content?.find((c) => c.type === 'text')?.text?.trim() || '';
    } else if (ctx.aiConfig.provider === 'local' && ctx.aiConfig.localBaseUrl.trim()) {
      const base = ctx.aiConfig.localBaseUrl.trim().replace(/\/$/, '');
      const res = await fetchWithTimeout(
        `${base}/chat/completions`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            model: ctx.aiConfig.localModel.trim() || 'llama3.2',
            messages: [
              { role: 'system', content: systemPrompt },
              ...recentHistory,
              { role: 'user', content: cleanText },
            ],
            temperature: 0.4,
          }),
        },
        20000
      );
      if (!res.ok) throw new Error(`Modelo local HTTP ${res.status}`);
      const data = (await res.json()) as {
        choices?: { message?: { content?: string } }[];
      };
      replyText = data.choices?.[0]?.message?.content?.trim() || '';
    }
  } catch (err) {
    const fallback = buildOfflineReply(cleanText, ctx, parsedItems);
    const reason = err instanceof Error ? err.message : 'erro de conexão';
    replyText = `${fallback}\n\n_(Fallback offline acionado — não foi possível conectar ao provedor ${status.label}: ${reason}.)_`;
    usedLabel = 'Assistente Local (Fallback)';
  }

  if (!replyText) {
    replyText = buildOfflineReply(cleanText, ctx, parsedItems);
    usedLabel = 'Assistente Local (TACO/OMS)';
  }

  return {
    id: `asst-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    role: 'assistant',
    text: replyText,
    providerLabel: usedLabel,
    detectedMeal,
  };
}
