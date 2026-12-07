import React, { useMemo, useState } from 'react';
import {
  Camera,
  Droplets,
  Plus,
  Minus,
  Trash2,
  ArrowRight,
  Utensils,
  ChevronDown,
  ChevronUp,
  Star,
  LayoutGrid,
  Eye,
  EyeOff,
  ArrowUp,
  ArrowDown,
  RotateCcw,
  CheckCircle2,
  ShieldAlert,
  Scale,
  Leaf,
  Flame,
  Sparkles,
  MessageSquare,
  Check,
  TrendingUp,
} from 'lucide-react';
import {
  ActiveTab,
  DailyHabitsLog,
  DietPlan,
  FavoriteMeal,
  GoalType,
  HabitId,
  HomeWidgetConfig,
  HomeWidgetId,
  MealLog,
  MealType,
  UserProfile,
} from '../types';
import { GOAL_META } from '../engine/nutritionEngine';
import {
  DailyBudgetGuidance,
  SmartFoodRecommendation,
} from '../engine/dietRecommendationEngine';
import { formatDateFriendly, shiftDateKey } from '../hooks/useAppState';
import { ArcGauge, GaugeTone, TONE_STYLES } from './ArcGauge';
import { DAILY_HABITS_CATALOG } from '../data/habitsCatalog';

interface OverviewHubProps {
  profile: UserProfile;
  onUpdateGoal: (goal: GoalType) => void;
  dietPlan: DietPlan;
  dailyGuidance: DailyBudgetGuidance;
  todayKey: string;
  selectedDateKey: string;
  onSelectDateKey: (dateKey: string) => void;
  todayMeals: MealLog[];
  todayTotals: { calories: number; proteinG: number; carbsG: number; fatG: number };
  favorites: FavoriteMeal[];
  onLogFavorite: (fav: FavoriteMeal) => void;
  onFavoriteFromMeal: (meal: MealLog) => void;
  onQuickLogRecommendation: (rec: SmartFoodRecommendation) => void;
  activeDailyCalorieTarget: number;
  waterCupsToday: number;
  onUpdateWater: (delta: number) => void;
  todayHabits: DailyHabitsLog;
  onToggleHabit: (habitId: HabitId) => void;
  onRemoveMeal: (id: string) => void;
  homeLayout: HomeWidgetConfig[];
  onToggleHomeWidget: (id: HomeWidgetId) => void;
  onMoveHomeWidget: (id: HomeWidgetId, dir: -1 | 1) => void;
  onResetHomeLayout: () => void;
  onNavigate: (tab: ActiveTab) => void;
  onOpenScannerForMealType: (mealType: MealType) => void;
  onOpenQuickAdd: () => void;
  onOpenAssistant: (initialPrompt?: string) => void;
}

const WIDGET_META: Record<HomeWidgetId, { label: string; desc: string }> = {
  ai_briefing: {
    label: 'Briefing Inteligente (IA na Tela)',
    desc: 'Resumo proativo do dia com sugestão prática e acesso ao chat',
  },
  calories_macros: {
    label: 'Nutrition Score & Medidores em Arco',
    desc: 'Nota de qualidade (0–100), saldo calórico e 3 arcos semânticos de macros',
  },
  diary: {
    label: 'Registrado Hoje (Feed de Refeições)',
    desc: 'Refeições registradas no dia com indicadores de qualidade NOVA/TACO',
  },
  habits: {
    label: 'Hábitos & Hidratação',
    desc: 'Água do dia + check-in de 1 toque (sono, suplemento, cafeína, NOVA 4)',
  },
  smart_budget: {
    label: 'Guia Inteligente: Comer vs. Evitar',
    desc: 'Sugestões TACO que cabem nas calorias restantes',
  },
  favorites: {
    label: 'Repetir Favoritos (1 toque)',
    desc: 'Atalho rápido para pratos salvos',
  },
  weight_meta: {
    label: 'Peso & Meta',
    desc: 'Resumo de peso corporal e meta calórica',
  },
};

const MEAL_TYPE_BADGES: Record<MealType, string> = {
  breakfast: 'Café',
  lunch: 'Almoço',
  post_workout: 'Pré/Pós',
  snack: 'Lanche',
  dinner: 'Jantar',
};

const WEEKDAY_SHORT = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];

function getMacroTone(consumed: number, target: number, isFat = false): GaugeTone {
  if (consumed <= 0) return 'neutral';
  const ratio = consumed / Math.max(1, target);
  if (ratio > 1.15) return 'alert';
  if (isFat && ratio > 1.05) return 'attention';
  if (ratio >= 0.72) return 'optimal';
  return 'attention';
}

function getCalorieTone(consumed: number, target: number): GaugeTone {
  if (consumed <= 0) return 'neutral';
  const ratio = consumed / Math.max(1, target);
  if (ratio > 1.08) return 'alert';
  if (ratio >= 0.75) return 'optimal';
  return 'attention';
}

export const OverviewHub: React.FC<OverviewHubProps> = ({
  profile,
  onUpdateGoal,
  dietPlan,
  dailyGuidance,
  todayKey,
  selectedDateKey,
  onSelectDateKey,
  todayMeals,
  todayTotals,
  favorites,
  onLogFavorite,
  onFavoriteFromMeal,
  onQuickLogRecommendation,
  activeDailyCalorieTarget,
  waterCupsToday,
  onUpdateWater,
  todayHabits,
  onToggleHabit,
  onRemoveMeal,
  homeLayout,
  onToggleHomeWidget,
  onMoveHomeWidget,
  onResetHomeLayout,
  onNavigate,
  onOpenScannerForMealType,
  onOpenQuickAdd,
  onOpenAssistant,
}) => {
  const [isEditingLayout, setIsEditingLayout] = useState(false);
  const [showScoreBreakdown, setShowScoreBreakdown] = useState(false);
  const [budgetTab, setBudgetTab] = useState<'eat' | 'avoid'>('eat');
  const [showCategoryShortcuts, setShowCategoryShortcuts] = useState(false);

  const goalInfo = GOAL_META[profile.goal];
  const { nutritionScore, dailyBriefing } = dailyGuidance;

  const kcalPct = Math.min(
    100,
    Math.round((todayTotals.calories / Math.max(1, activeDailyCalorieTarget)) * 100)
  );
  const remainingKcal = activeDailyCalorieTarget - todayTotals.calories;
  const calorieTone = getCalorieTone(todayTotals.calories, activeDailyCalorieTarget);

  const weekDays = useMemo(() => {
    const anchor = selectedDateKey < shiftDateKey(todayKey, -6) ? selectedDateKey : todayKey;
    const days: {
      dateKey: string;
      dayNum: string;
      weekLetter: string;
      isSelected: boolean;
      isToday: boolean;
    }[] = [];
    for (let i = 6; i >= 0; i--) {
      const dk = shiftDateKey(anchor, -i);
      const [y, m, d] = dk.split('-').map(Number);
      const dt = new Date(y, (m || 1) - 1, d || 1);
      days.push({
        dateKey: dk,
        dayNum: String(d).padStart(2, '0'),
        weekLetter: WEEKDAY_SHORT[dt.getDay()],
        isSelected: dk === selectedDateKey,
        isToday: dk === todayKey,
      });
    }
    return days;
  }, [selectedDateKey, todayKey]);

  const targetWaterCups = Math.max(6, Math.round((dietPlan.waterLiters * 1000) / 250));
  const waterLitersConsumed = ((waterCupsToday * 250) / 1000).toFixed(2);
  const waterPct = Math.min(100, Math.round((waterCupsToday / targetWaterCups) * 100));

  const proteinPct = Math.min(
    100,
    Math.round((todayTotals.proteinG / Math.max(1, dietPlan.proteinG)) * 100)
  );
  const carbsPct = Math.min(
    100,
    Math.round((todayTotals.carbsG / Math.max(1, dietPlan.carbsG)) * 100)
  );
  const fatPct = Math.min(
    100,
    Math.round((todayTotals.fatG / Math.max(1, dietPlan.fatG)) * 100)
  );

  const proteinLeft = Math.max(0, Math.round(dietPlan.proteinG - todayTotals.proteinG));
  const carbsLeft = Math.max(0, Math.round(dietPlan.carbsG - todayTotals.carbsG));
  const fatLeft = Math.max(0, Math.round(dietPlan.fatG - todayTotals.fatG));

  const completedHabitsCount = DAILY_HABITS_CATALOG.filter((h) => Boolean(todayHabits[h.id])).length;

  const renderWidget = (widgetId: HomeWidgetId) => {
    switch (widgetId) {
      case 'ai_briefing': {
        const briefingPalette = TONE_STYLES[dailyBriefing.tone];
        return (
          <section
            key={widgetId}
            className="bevel-card relative overflow-hidden rounded-[26px] p-4 sm:p-5"
          >
            {/* Subtle top semantic glow */}
            <div
              className="pointer-events-none absolute -top-12 -right-12 h-32 w-32 rounded-full opacity-20 blur-2xl"
              style={{ backgroundColor: briefingPalette.stroke }}
            />

            <div className="relative flex items-start justify-between gap-3">
              <div className="flex items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${briefingPalette.badgeBg} ${briefingPalette.badgeText}`}
                >
                  <Sparkles className="h-3 w-3" />
                  {dailyBriefing.badge}
                </span>
                {dailyBriefing.projectedScore !== null && todayMeals.length > 0 && (
                  <span className="metric-num inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600 dark:bg-white/6 dark:text-slate-300">
                    <TrendingUp className="h-3 w-3 text-emerald-500" />
                    Potencial {dailyBriefing.projectedScore}+
                  </span>
                )}
              </div>

              <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${briefingPalette.dot}`} />
            </div>

            <p className="relative mt-2.5 text-sm font-extrabold leading-snug text-slate-950 dark:text-slate-50 sm:text-[15px]">
              {dailyBriefing.headline}
            </p>
            <p className="relative mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              {dailyBriefing.recommendation}
            </p>

            <div className="relative mt-3.5 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onOpenAssistant(dailyBriefing.suggestedPrompt)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-extrabold text-slate-950 shadow-sm shadow-emerald-500/20 transition hover:bg-emerald-400 active:scale-[0.98]"
              >
                <MessageSquare className="h-3.5 w-3.5" />
                Abrir conversa IA
              </button>
              <button
                type="button"
                onClick={() => onOpenAssistant()}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200/80 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-100 dark:border-white/10 dark:bg-white/5 dark:text-slate-300 dark:hover:bg-white/10"
              >
                Perguntar outra coisa
                <ArrowRight className="h-3 w-3" />
              </button>
            </div>
          </section>
        );
      }

      case 'calories_macros': {
        const scorePalette = TONE_STYLES[todayMeals.length > 0 ? nutritionScore.tone : 'neutral'];
        const calPalette = TONE_STYLES[calorieTone];

        return (
          <section key={widgetId} className="space-y-3">
            {/* Subtle Goal + Modular Layout Strip */}
            <div className="flex items-center justify-between gap-2 px-1">
              <div className="flex items-center gap-2">
                <select
                  value={profile.goal}
                  onChange={(e) => onUpdateGoal(e.target.value as GoalType)}
                  aria-label="Objetivo ativo"
                  className="bevel-card cursor-pointer rounded-full px-3 py-1.5 text-xs font-bold text-slate-800 focus:outline-none dark:text-slate-200"
                >
                  {(Object.keys(GOAL_META) as GoalType[]).map((g) => (
                    <option
                      key={g}
                      value={g}
                      className="bg-white text-slate-900 dark:bg-[#14171F] dark:text-slate-100"
                    >
                      {GOAL_META[g].shortLabel}
                    </option>
                  ))}
                </select>

                <span className="metric-num rounded-full border border-slate-200/70 bg-white/70 px-2.5 py-1 text-[11px] font-semibold text-slate-600 dark:border-white/8 dark:bg-white/5 dark:text-slate-300">
                  Meta {activeDailyCalorieTarget} kcal
                </span>
              </div>

              <button
                type="button"
                onClick={() => setIsEditingLayout((v) => !v)}
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold transition ${
                  isEditingLayout
                    ? 'bg-emerald-500 text-slate-950'
                    : 'text-slate-500 hover:bg-slate-200/70 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-slate-200'
                }`}
              >
                <LayoutGrid className="h-3 w-3" />
                {isEditingLayout ? 'Pronto' : 'Módulos'}
              </button>
            </div>

            {/* Bevel Dual Hero Gauges: Nutrition Score (0-100) + Calorie Balance */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {/* Nutrition Score Gauge Card */}
              <div className="bevel-card flex flex-col justify-between rounded-[28px] p-5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Nutrition Score
                    </p>
                    <span
                      className={`mt-1 inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold ${scorePalette.badgeBg} ${scorePalette.badgeText}`}
                    >
                      <span className={`h-1.5 w-1.5 rounded-full ${scorePalette.dot}`} />
                      {nutritionScore.statusLabel}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowScoreBreakdown((v) => !v)}
                    className="rounded-lg px-2 py-1 text-[11px] font-bold text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/8 dark:hover:text-slate-100"
                  >
                    {showScoreBreakdown ? 'Ocultar' : 'Detalhes'}
                  </button>
                </div>

                <div className="my-2 flex items-center justify-center">
                  <ArcGauge
                    percent={todayMeals.length > 0 ? nutritionScore.score : 0}
                    tone={todayMeals.length > 0 ? nutritionScore.tone : 'neutral'}
                    size="lg"
                    valueLabel={todayMeals.length > 0 ? String(nutritionScore.score) : '--'}
                    subLabel={
                      todayMeals.length === 0
                        ? 'de 100 pts'
                        : nutritionScore.isUnlocked
                          ? 'de 100 pts'
                          : `prévia · ${nutritionScore.unlockProgressPct}%`
                    }
                    muted={todayMeals.length === 0}
                  />
                </div>

                {/* Contributor Chips */}
                <div className="flex flex-wrap gap-1.5">
                  {nutritionScore.contributors.slice(0, 3).map((c) => (
                    <span
                      key={c.id}
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold ${
                        c.impact === 'positive'
                          ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300'
                          : c.impact === 'negative'
                            ? 'bg-rose-500/12 text-rose-700 dark:text-rose-300'
                            : 'bg-slate-100 text-slate-600 dark:bg-white/8 dark:text-slate-300'
                      }`}
                    >
                      <span>{c.impact === 'positive' ? '+' : c.impact === 'negative' ? '−' : '•'}</span>
                      {c.label}
                    </span>
                  ))}
                </div>
              </div>

              {/* Calorie Balance Gauge Card */}
              <div className="bevel-card flex flex-col justify-between rounded-[28px] p-5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Energia do Dia
                    </p>
                    <span
                      className={`mt-1 inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold ${calPalette.badgeBg} ${calPalette.badgeText}`}
                    >
                      <span className={`h-1.5 w-1.5 rounded-full ${calPalette.dot}`} />
                      {remainingKcal >= 0 ? 'Dentro da meta' : 'Acima da meta'}
                    </span>
                  </div>
                  <span className="metric-num text-xs font-extrabold text-slate-600 dark:text-slate-300">
                    {kcalPct}%
                  </span>
                </div>

                <div className="my-2 flex items-center justify-center">
                  <ArcGauge
                    percent={kcalPct}
                    tone={calorieTone}
                    size="lg"
                    valueLabel={String(Math.abs(remainingKcal))}
                    subLabel={remainingKcal >= 0 ? 'kcal restantes' : 'kcal excedidas'}
                    muted={todayTotals.calories === 0}
                  />
                </div>

                <div className="flex items-center justify-between rounded-2xl bg-slate-100/80 px-3.5 py-2 text-[11px] dark:bg-white/5">
                  <span className="font-semibold text-slate-500 dark:text-slate-400">Consumido</span>
                  <span className="metric-num font-extrabold text-slate-900 dark:text-slate-100">
                    {todayTotals.calories}{' '}
                    <span className="font-semibold text-slate-400">
                      / {activeDailyCalorieTarget} kcal
                    </span>
                  </span>
                </div>
              </div>
            </div>

            {/* Expandable Nutrition Score Breakdown + WHO/TACO Micros */}
            {showScoreBreakdown && (
              <div className="bevel-card space-y-3 rounded-[24px] p-4">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-slate-900 dark:text-slate-100">
                    <Leaf className="h-3.5 w-3.5 text-emerald-500" />
                    Composição do Nutrition Score (0–100)
                  </span>
                  <span className="metric-num text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                    {dailyGuidance.inNaturaPct}% in natura
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  {[
                    {
                      label: 'Precisão Calórica',
                      val: nutritionScore.breakdown.caloriePrecision,
                    },
                    {
                      label: 'Ritmo Proteico',
                      val: nutritionScore.breakdown.proteinScore,
                    },
                    {
                      label: 'Qualidade TACO',
                      val: nutritionScore.breakdown.foodQuality,
                    },
                    {
                      label: 'Fibras & OMS',
                      val: nutritionScore.breakdown.micronutrientBalance,
                    },
                  ].map((item) => {
                    const pct = Math.round((item.val / 25) * 100);
                    const barColor =
                      pct >= 76
                        ? 'bg-emerald-500'
                        : pct >= 52
                          ? 'bg-amber-500'
                          : 'bg-rose-500';
                    return (
                      <div
                        key={item.label}
                        className="bevel-card-elevated rounded-2xl p-2.5"
                      >
                        <div className="flex items-center justify-between text-[10px]">
                          <span className="font-semibold text-slate-500 dark:text-slate-400">
                            {item.label}
                          </span>
                          <span className="metric-num font-extrabold text-slate-900 dark:text-slate-100">
                            {item.val}/25
                          </span>
                        </div>
                        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-white/10">
                          <div
                            className={`h-full rounded-full ${barColor} transition-all duration-500`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="grid grid-cols-3 gap-2 border-t border-slate-200/70 pt-3 text-center dark:border-white/8">
                  <div className="bevel-card-elevated rounded-xl p-2">
                    <p className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                      Fibras
                    </p>
                    <p className="metric-num text-xs font-extrabold text-slate-900 dark:text-slate-100">
                      {dailyGuidance.consumedFiberG}/{dailyGuidance.targetFiberG}g
                    </p>
                  </div>
                  <div className="bevel-card-elevated rounded-xl p-2">
                    <p className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                      Sódio (OMS)
                    </p>
                    <p
                      className={`metric-num text-xs font-extrabold ${
                        dailyGuidance.consumedSodiumMg > 2000
                          ? 'text-rose-500'
                          : 'text-slate-900 dark:text-slate-100'
                      }`}
                    >
                      {dailyGuidance.consumedSodiumMg}/2000mg
                    </p>
                  </div>
                  <div className="bevel-card-elevated rounded-xl p-2">
                    <p className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                      Açúcar (OMS)
                    </p>
                    <p
                      className={`metric-num text-xs font-extrabold ${
                        dailyGuidance.consumedSugarG > dailyGuidance.maxSugarG
                          ? 'text-rose-500'
                          : 'text-slate-900 dark:text-slate-100'
                      }`}
                    >
                      {dailyGuidance.consumedSugarG}/{dailyGuidance.maxSugarG}g
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* 3 Semantic Macro ArcGauges */}
            <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
              {[
                {
                  label: 'Proteína',
                  consumed: Math.round(todayTotals.proteinG),
                  target: dietPlan.proteinG,
                  left: proteinLeft,
                  pct: proteinPct,
                  tone: getMacroTone(todayTotals.proteinG, dietPlan.proteinG),
                },
                {
                  label: 'Carbos',
                  consumed: Math.round(todayTotals.carbsG),
                  target: dietPlan.carbsG,
                  left: carbsLeft,
                  pct: carbsPct,
                  tone: getMacroTone(todayTotals.carbsG, dietPlan.carbsG),
                },
                {
                  label: 'Gorduras',
                  consumed: Math.round(todayTotals.fatG),
                  target: dietPlan.fatG,
                  left: fatLeft,
                  pct: fatPct,
                  tone: getMacroTone(todayTotals.fatG, dietPlan.fatG, true),
                },
              ].map((m) => (
                <div
                  key={m.label}
                  className="bevel-card flex flex-col items-center justify-between rounded-[24px] px-2.5 py-3.5 text-center sm:p-4"
                >
                  <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                    {m.label}
                  </p>
                  <div className="mt-1">
                    <ArcGauge
                      percent={m.pct}
                      tone={m.tone}
                      size="sm"
                      valueLabel={`${m.left}g`}
                      subLabel="rest."
                      showTicks={false}
                      muted={m.consumed === 0}
                    />
                  </div>
                  <p className="metric-num -mt-1 text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                    {m.consumed}/{m.target}g
                  </p>
                </div>
              ))}
            </div>
          </section>
        );
      }

      case 'habits':
        return (
          <section key={widgetId} className="bevel-card space-y-3.5 rounded-[26px] p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-extrabold text-slate-950 dark:text-slate-50">
                  Hábitos & Hidratação
                </h2>
                <p className="metric-num text-[11px] text-slate-500 dark:text-slate-400">
                  {completedHabitsCount}/{DAILY_HABITS_CATALOG.length} hábitos · {waterLitersConsumed}L /{' '}
                  {dietPlan.waterLiters}L água
                </p>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onUpdateWater(-1)}
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 text-slate-600 transition hover:bg-slate-100 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/10"
                  aria-label="Remover 1 copo de água"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateWater(1)}
                  className="inline-flex h-8 items-center gap-1 rounded-full bg-sky-500 px-3 text-xs font-extrabold text-slate-950 transition hover:bg-sky-400 active:scale-95"
                  aria-label="Adicionar 1 copo de água"
                >
                  <Droplets className="h-3.5 w-3.5" />
                  +250ml
                </button>
              </div>
            </div>

            {/* Water progress bar */}
            <div className="space-y-1">
              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200/80 dark:bg-white/8">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-sky-500 to-emerald-400 transition-all duration-500"
                  style={{ width: `${waterPct}%` }}
                />
              </div>
              <div className="metric-num flex justify-between text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                <span>
                  {waterCupsToday}/{targetWaterCups} copos
                </span>
                <span>{waterPct}%</span>
              </div>
            </div>

            {/* 1-Tap Habit Journal Grid */}
            <div className="grid grid-cols-2 gap-2">
              {DAILY_HABITS_CATALOG.map((habit) => {
                const done = Boolean(todayHabits[habit.id]);
                return (
                  <button
                    key={habit.id}
                    type="button"
                    onClick={() => onToggleHabit(habit.id)}
                    className={`flex items-center justify-between gap-2 rounded-2xl border px-3 py-2.5 text-left transition active:scale-[0.98] ${
                      done
                        ? 'border-emerald-500/35 bg-emerald-500/12 text-emerald-800 dark:text-emerald-200'
                        : 'border-slate-200/80 bg-slate-50/70 text-slate-700 hover:border-slate-300 dark:border-white/8 dark:bg-white/4 dark:text-slate-300 dark:hover:bg-white/8'
                    }`}
                  >
                    <span className="truncate text-xs font-bold">{habit.shortLabel}</span>
                    <span
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition ${
                        done
                          ? 'border-emerald-500 bg-emerald-500 text-slate-950'
                          : 'border-slate-300 dark:border-white/20'
                      }`}
                    >
                      {done && <Check className="h-3 w-3 stroke-[3]" />}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        );

      case 'diary':
        return (
          <section key={widgetId} className="space-y-3 pt-1">
            <div className="flex items-center justify-between px-1">
              <h2 className="text-base font-extrabold tracking-tight text-slate-950 dark:text-slate-50">
                Registrado {formatDateFriendly(selectedDateKey).toLowerCase()}
              </h2>
              <button
                type="button"
                onClick={() => setShowCategoryShortcuts((v) => !v)}
                className="text-xs font-bold text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
              >
                {showCategoryShortcuts ? 'Ocultar horários' : '+ Por refeição'}
              </button>
            </div>

            {showCategoryShortcuts && (
              <div className="flex gap-1.5 overflow-x-auto pb-1">
                {(Object.keys(MEAL_TYPE_BADGES) as MealType[]).map((mt) => (
                  <button
                    key={mt}
                    type="button"
                    onClick={() => onOpenScannerForMealType(mt)}
                    className="bevel-card inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1.5 text-xs font-bold text-slate-700 transition hover:border-emerald-500/40 hover:text-emerald-600 dark:text-slate-200 dark:hover:text-emerald-400"
                  >
                    <Plus className="h-3 w-3" />
                    {MEAL_TYPE_BADGES[mt]}
                  </button>
                ))}
              </div>
            )}

            {todayMeals.length === 0 ? (
              <button
                type="button"
                onClick={onOpenQuickAdd}
                className="flex w-full flex-col items-center justify-center rounded-[28px] border border-dashed border-slate-300 bg-white/70 px-6 py-9 text-center transition hover:border-emerald-500/50 hover:bg-white dark:border-white/15 dark:bg-[#14171F]/70 dark:hover:border-emerald-500/40 dark:hover:bg-[#14171F]"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-500 text-slate-950 shadow-lg shadow-emerald-500/20">
                  <Camera className="h-5 w-5" />
                </div>
                <p className="mt-3 text-sm font-extrabold text-slate-900 dark:text-slate-100">
                  Nenhuma refeição registrada ainda
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Toque aqui ou no botão <strong>+</strong> para registrar uma refeição ou hábito do dia
                </p>
              </button>
            ) : (
              <div className="space-y-2.5">
                {todayMeals.map((meal) => {
                  const isFavorited = favorites.some(
                    (f) =>
                      f.title.toLowerCase() === meal.dishTitle.toLowerCase() &&
                      f.totalCalories === meal.totalCalories
                  );
                  const hasUltraProcessed = meal.items.some((i) => i.novaGroup === 4);
                  const alignmentTone =
                    meal.goalAlignment === 'ideal'
                      ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300'
                      : meal.goalAlignment === 'atencao'
                        ? 'bg-amber-500/12 text-amber-700 dark:text-amber-300'
                        : 'bg-rose-500/12 text-rose-700 dark:text-rose-300';

                  return (
                    <div
                      key={meal.id}
                      className="bevel-card flex items-center gap-3.5 rounded-[24px] p-3"
                    >
                      {meal.imageUrl ? (
                        <img
                          src={meal.imageUrl}
                          alt={meal.dishTitle}
                          className="h-16 w-16 shrink-0 rounded-2xl object-cover"
                        />
                      ) : (
                        <div className="bevel-card-elevated flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl text-slate-500 dark:text-slate-300">
                          <Utensils className="h-6 w-6" />
                        </div>
                      )}

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="truncate text-sm font-extrabold text-slate-950 dark:text-slate-50">
                            {meal.dishTitle}
                          </p>
                          <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-500 dark:bg-white/8 dark:text-slate-400">
                            {MEAL_TYPE_BADGES[meal.mealType]} · {meal.timestamp}
                          </span>
                        </div>

                        <div className="mt-1 flex flex-wrap items-center gap-2">
                          <p className="metric-num flex items-center gap-1 text-sm font-extrabold text-slate-950 dark:text-slate-50">
                            <Flame className="h-3.5 w-3.5 text-emerald-500" />
                            {meal.totalCalories} kcal
                          </p>
                          <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${alignmentTone}`}>
                            {hasUltraProcessed ? 'NOVA 4' : meal.goalAlignment === 'ideal' ? 'Alinhado' : meal.goalAlignment === 'atencao' ? 'Moderado' : 'Excesso'}
                          </span>
                        </div>

                        <div className="mt-1 flex items-center justify-between">
                          <div className="metric-num flex items-center gap-2.5 text-[11px] font-semibold">
                            <span className="text-emerald-600 dark:text-emerald-400">
                              P {Math.round(meal.totalProteinG)}g
                            </span>
                            <span className="text-amber-600 dark:text-amber-400">
                              C {Math.round(meal.totalCarbsG)}g
                            </span>
                            <span className="text-sky-600 dark:text-sky-400">
                              G {Math.round(meal.totalFatG)}g
                            </span>
                          </div>

                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => onFavoriteFromMeal(meal)}
                              className={`rounded-lg p-1 transition ${
                                isFavorited
                                  ? 'text-amber-500'
                                  : 'text-slate-300 hover:text-amber-500 dark:text-slate-600 dark:hover:text-amber-400'
                              }`}
                              aria-label="Salvar nos favoritos"
                            >
                              <Star className={`h-3.5 w-3.5 ${isFavorited ? 'fill-amber-500' : ''}`} />
                            </button>
                            <button
                              type="button"
                              onClick={() => onRemoveMeal(meal.id)}
                              className="rounded-lg p-1 text-slate-300 transition hover:text-rose-500 dark:text-slate-600 dark:hover:text-rose-400"
                              aria-label="Remover refeição"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        );

      case 'smart_budget':
        return (
          <section key={widgetId} className="bevel-card rounded-[26px] p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-extrabold text-slate-950 dark:text-slate-50">
                  Sugestões para o Saldo
                </h2>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Baseado na TACO e no que você já come
                </p>
              </div>

              <div className="inline-flex rounded-full bg-slate-100 p-0.5 text-[11px] font-bold dark:bg-white/6">
                <button
                  type="button"
                  onClick={() => setBudgetTab('eat')}
                  className={`rounded-full px-3 py-1 transition ${
                    budgetTab === 'eat'
                      ? 'bg-emerald-500 text-slate-950'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  Pode Comer
                </button>
                <button
                  type="button"
                  onClick={() => setBudgetTab('avoid')}
                  className={`rounded-full px-3 py-1 transition ${
                    budgetTab === 'avoid'
                      ? 'bg-rose-500 text-white'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  Evitar
                </button>
              </div>
            </div>

            {budgetTab === 'eat' ? (
              <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
                {dailyGuidance.canEatNow.slice(0, 3).map((rec) => (
                  <div
                    key={rec.id}
                    className="bevel-card-elevated flex items-center justify-between gap-2 rounded-2xl p-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-slate-900 dark:text-slate-100">
                        {rec.name}
                      </p>
                      <p className="metric-num text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                        {rec.calories} kcal · P {Math.round(rec.proteinG)}g
                        {rec.fromUserHabit ? ' · ★' : ''}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onQuickLogRecommendation(rec)}
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-slate-950 transition hover:bg-emerald-400"
                      aria-label={`Adicionar ${rec.name}`}
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="mt-3 space-y-2">
                {dailyGuidance.avoidNow.slice(0, 3).map((alert) => (
                  <div
                    key={alert.id}
                    className="flex items-start gap-2.5 rounded-2xl border border-rose-500/20 bg-rose-500/8 p-3"
                  >
                    <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" />
                    <div>
                      <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                        {alert.title}
                      </p>
                      <p className="text-[11px] text-slate-600 dark:text-slate-400">
                        {alert.reason}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        );

      case 'favorites':
        if (favorites.length === 0) return null;
        return (
          <section key={widgetId} className="bevel-card rounded-[26px] p-4">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs font-extrabold text-slate-900 dark:text-slate-100">
                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
                Repetir Favorito
              </span>
              <button
                type="button"
                onClick={() => onNavigate('scanner')}
                className="text-[11px] font-bold text-slate-500 hover:text-emerald-500 dark:text-slate-400"
              >
                Ver todos
              </button>
            </div>
            <div className="mt-2.5 flex gap-2 overflow-x-auto pb-1">
              {favorites.slice(0, 6).map((fav) => (
                <button
                  key={fav.id}
                  type="button"
                  onClick={() => onLogFavorite(fav)}
                  className="bevel-card-elevated flex shrink-0 items-center gap-2.5 rounded-2xl px-3 py-2 text-left transition hover:border-emerald-500/40"
                >
                  <div>
                    <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                      {fav.title}
                    </p>
                    <p className="metric-num text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                      {fav.totalCalories} kcal · P {Math.round(fav.totalProteinG)}g
                    </p>
                  </div>
                  <Plus className="h-3.5 w-3.5 text-emerald-500" />
                </button>
              ))}
            </div>
          </section>
        );

      case 'weight_meta':
        return (
          <section key={widgetId} className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => onNavigate('progress')}
              className="bevel-card flex items-center justify-between rounded-[24px] p-4 text-left transition hover:border-emerald-500/35"
            >
              <div>
                <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  Peso Atual
                </p>
                <p className="metric-num mt-0.5 text-lg font-extrabold text-slate-950 dark:text-slate-50">
                  {profile.weightKg} kg
                </p>
              </div>
              <Scale className="h-5 w-5 text-slate-400" />
            </button>

            <button
              type="button"
              onClick={() => onNavigate('diet')}
              className="bevel-card flex items-center justify-between rounded-[24px] p-4 text-left transition hover:border-emerald-500/35"
            >
              <div>
                <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  {goalInfo.shortLabel}
                </p>
                <p className="metric-num mt-0.5 text-lg font-extrabold text-slate-950 dark:text-slate-50">
                  {dietPlan.targetCalories} kcal
                </p>
              </div>
              <ArrowRight className="h-5 w-5 text-slate-400" />
            </button>
          </section>
        );

      default:
        return null;
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      {/* 7-Day Horizontal Strip */}
      <div className="bevel-card flex items-center justify-between gap-1 rounded-[24px] px-2.5 py-2.5 sm:px-4">
        {weekDays.map((d) => (
          <button
            key={d.dateKey}
            type="button"
            onClick={() => onSelectDateKey(d.dateKey)}
            className={`flex flex-1 flex-col items-center justify-center rounded-2xl py-2 transition ${
              d.isSelected
                ? 'bg-emerald-500 text-slate-950 shadow-sm shadow-emerald-500/25'
                : 'text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-white/6'
            }`}
          >
            <span
              className={`text-[10px] font-bold ${
                d.isSelected ? 'text-slate-900/75' : 'text-slate-400 dark:text-slate-500'
              }`}
            >
              {d.weekLetter}
            </span>
            <span className="metric-num mt-0.5 text-xs font-extrabold sm:text-sm">{d.dayNum}</span>
            {d.isToday && !d.isSelected && (
              <span className="mt-0.5 h-1 w-1 rounded-full bg-emerald-500" />
            )}
          </button>
        ))}
      </div>

      {/* Modular Home Editor Drawer */}
      {isEditingLayout && (
        <section className="bevel-card rounded-[26px] border-emerald-500/40 p-4 shadow-lg">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-extrabold text-slate-950 dark:text-slate-50">
                Personalizar Tela Inicial
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Mostre, oculte ou reordene os módulos.
              </p>
            </div>
            <button
              type="button"
              onClick={onResetHomeLayout}
              className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-200 dark:bg-white/8 dark:text-slate-200 dark:hover:bg-white/12"
            >
              <RotateCcw className="h-3 w-3" />
              Padrão Bevel
            </button>
          </div>

          <div className="mt-3 space-y-1.5">
            {homeLayout.map((widget, idx) => {
              const meta = WIDGET_META[widget.id];
              if (!meta) return null;
              return (
                <div
                  key={widget.id}
                  className={`flex items-center justify-between gap-2 rounded-2xl border px-3 py-2 ${
                    widget.visible
                      ? 'border-slate-200 bg-slate-50/70 dark:border-white/10 dark:bg-white/5'
                      : 'border-slate-100 bg-slate-50/30 opacity-55 dark:border-white/5 dark:bg-white/2'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-slate-900 dark:text-slate-100">
                      {meta.label}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => onMoveHomeWidget(widget.id, -1)}
                      className="rounded-lg border border-slate-200 bg-white p-1 text-slate-600 disabled:opacity-30 dark:border-white/10 dark:bg-white/5 dark:text-slate-300"
                      aria-label="Subir"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === homeLayout.length - 1}
                      onClick={() => onMoveHomeWidget(widget.id, 1)}
                      className="rounded-lg border border-slate-200 bg-white p-1 text-slate-600 disabled:opacity-30 dark:border-white/10 dark:bg-white/5 dark:text-slate-300"
                      aria-label="Descer"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleHomeWidget(widget.id)}
                      className={`rounded-lg p-1.5 transition ${
                        widget.visible
                          ? 'bg-emerald-500 text-slate-950'
                          : 'bg-slate-200 text-slate-500 dark:bg-white/10 dark:text-slate-400'
                      }`}
                      aria-label={widget.visible ? 'Ocultar' : 'Mostrar'}
                    >
                      {widget.visible ? (
                        <Eye className="h-3.5 w-3.5" />
                      ) : (
                        <EyeOff className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Render Active Widgets */}
      <div className="space-y-4">
        {homeLayout.filter((w) => w.visible).map((w) => renderWidget(w.id))}
      </div>

      {homeLayout.every((w) => !w.visible) && (
        <div className="bevel-card rounded-[28px] border-dashed p-8 text-center">
          <CheckCircle2 className="mx-auto h-6 w-6 text-slate-400" />
          <p className="mt-2 text-sm font-bold text-slate-700 dark:text-slate-300">
            Todos os módulos estão ocultos.
          </p>
          <button
            type="button"
            onClick={onResetHomeLayout}
            className="mt-3 rounded-full bg-emerald-500 px-5 py-2 text-xs font-extrabold text-slate-950"
          >
            Restaurar padrão
          </button>
        </div>
      )}
    </div>
  );
};
