import React, { useState } from 'react';
import {
  Camera,
  Dumbbell,
  Droplets,
  Plus,
  Minus,
  Trash2,
  ArrowRight,
  Utensils,
  Zap,
  Calendar,
  ChevronLeft,
  ChevronRight,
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
  Bot,
  Scale,
  Leaf,
  MessageSquareText,
} from 'lucide-react';
import {
  ActiveTab,
  DietPlan,
  FavoriteMeal,
  GoalType,
  HomeWidgetConfig,
  HomeWidgetId,
  MealLog,
  MealType,
  TrainingPlan,
  UserProfile,
} from '../types';
import { GOAL_META } from '../engine/nutritionEngine';
import {
  DailyBudgetGuidance,
  SmartFoodRecommendation,
} from '../engine/dietRecommendationEngine';
import { formatDateFriendly, shiftDateKey } from '../hooks/useAppState';

interface OverviewHubProps {
  profile: UserProfile;
  onUpdateGoal: (goal: GoalType) => void;
  dietPlan: DietPlan;
  trainingPlan: TrainingPlan;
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
  isTrainingDay: boolean;
  onToggleTrainingDay: (val: boolean) => void;
  waterCupsToday: number;
  onUpdateWater: (delta: number) => void;
  onRemoveMeal: (id: string) => void;
  homeLayout: HomeWidgetConfig[];
  onToggleHomeWidget: (id: HomeWidgetId) => void;
  onMoveHomeWidget: (id: HomeWidgetId, dir: -1 | 1) => void;
  onResetHomeLayout: () => void;
  onNavigate: (tab: ActiveTab) => void;
  onOpenScannerForMealType: (mealType: MealType) => void;
  onOpenAssistant: () => void;
}

const WIDGET_META: Record<HomeWidgetId, { label: string; desc: string }> = {
  calories_macros: {
    label: 'Resumo Calórico & Macros',
    desc: 'Anel principal de calorias, P/C/G, ações rápidas e micronutrientes OMS',
  },
  diary: {
    label: 'Diário Alimentar Compacto',
    desc: 'Café, Almoço, Pré/Pós-Treino, Lanches e Jantar em linhas limpas',
  },
  smart_budget: {
    label: 'Guia do Saldo: Comer vs. Evitar',
    desc: 'Sugestões que cabem nas calorias restantes baseadas no seu hábito',
  },
  favorites: {
    label: 'Favoritos (1 toque)',
    desc: 'Atalho rápido quando houver refeições favoritadas',
  },
  hydration: {
    label: 'Hidratação Diária',
    desc: 'Controle rápido de água',
  },
  weight_meta: {
    label: 'Peso & Resumo TMB/GET',
    desc: 'Atalho para peso corporal e regressão linear',
  },
  training_rec: {
    label: 'Treino Ideal Recomendado',
    desc: 'Resumo do estilo de treino alinhado à dieta',
  },
};

const DIARY_CATEGORIES: { id: MealType; label: string; iconBg: string }[] = [
  { id: 'breakfast', label: 'Café da Manhã', iconBg: 'bg-amber-100 text-amber-700' },
  { id: 'lunch', label: 'Almoço', iconBg: 'bg-emerald-100 text-emerald-700' },
  { id: 'post_workout', label: 'Pré / Pós-Treino', iconBg: 'bg-indigo-100 text-indigo-700' },
  { id: 'snack', label: 'Lanches', iconBg: 'bg-sky-100 text-sky-700' },
  { id: 'dinner', label: 'Jantar', iconBg: 'bg-violet-100 text-violet-700' },
];

export const OverviewHub: React.FC<OverviewHubProps> = ({
  profile,
  onUpdateGoal,
  dietPlan,
  trainingPlan,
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
  isTrainingDay,
  onToggleTrainingDay,
  waterCupsToday,
  onUpdateWater,
  onRemoveMeal,
  homeLayout,
  onToggleHomeWidget,
  onMoveHomeWidget,
  onResetHomeLayout,
  onNavigate,
  onOpenScannerForMealType,
  onOpenAssistant,
}) => {
  const [isEditingLayout, setIsEditingLayout] = useState(false);
  const [showMicros, setShowMicros] = useState(false);
  const [budgetTab, setBudgetTab] = useState<'eat' | 'avoid'>('eat');
  const [showAllRecs, setShowAllRecs] = useState(false);
  const [expandedCategories, setExpandedCategories] = useState<Record<string, boolean>>({});

  const goalInfo = GOAL_META[profile.goal];
  const kcalPct = Math.min(100, Math.round((todayTotals.calories / activeDailyCalorieTarget) * 100));
  const remainingKcal = activeDailyCalorieTarget - todayTotals.calories;
  const isToday = selectedDateKey === todayKey;

  const hasOmsWarning =
    dailyGuidance.consumedSodiumMg > dailyGuidance.maxSodiumMg * 0.85 ||
    dailyGuidance.consumedSugarG > dailyGuidance.maxSugarG * 0.85;

  const radius = 62;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (kcalPct / 100) * circumference;

  const targetWaterCups = Math.max(6, Math.round((dietPlan.waterLiters * 1000) / 250));
  const waterLitersConsumed = ((waterCupsToday * 250) / 1000).toFixed(2);

  const macroBars = [
    {
      label: 'Proteína',
      current: todayTotals.proteinG,
      target: dietPlan.proteinG,
      color: 'bg-emerald-500',
      track: 'bg-emerald-100',
      text: 'text-emerald-700',
    },
    {
      label: 'Carboidratos',
      current: todayTotals.carbsG,
      target: dietPlan.carbsG,
      color: 'bg-amber-500',
      track: 'bg-amber-100',
      text: 'text-amber-700',
    },
    {
      label: 'Gorduras',
      current: todayTotals.fatG,
      target: dietPlan.fatG,
      color: 'bg-violet-500',
      track: 'bg-violet-100',
      text: 'text-violet-700',
    },
  ];

  const toggleCategoryOpen = (catId: string, currentlyHasMeals: boolean) => {
    setExpandedCategories((prev) => {
      const current = prev[catId] ?? currentlyHasMeals;
      return { ...prev, [catId]: !current };
    });
  };

  const renderWidget = (widgetId: HomeWidgetId) => {
    switch (widgetId) {
      case 'calories_macros':
        return (
          <section
            key={widgetId}
            className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6"
          >
            {/* Unified Header: Goal Selector + Treino/Descanso Pill */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3.5">
              <div className="flex items-center gap-2">
                <select
                  value={profile.goal}
                  onChange={(e) => onUpdateGoal(e.target.value as GoalType)}
                  aria-label="Objetivo ativo"
                  className="cursor-pointer rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-extrabold text-slate-900 focus:border-emerald-500 focus:outline-none"
                >
                  {(Object.keys(GOAL_META) as GoalType[]).map((g) => (
                    <option key={g} value={g}>
                      Objetivo: {GOAL_META[g].shortLabel}
                    </option>
                  ))}
                </select>
              </div>

              <div className="inline-flex rounded-xl bg-slate-100 p-0.5 text-[11px] font-bold">
                <button
                  type="button"
                  onClick={() => onToggleTrainingDay(true)}
                  className={`rounded-lg px-2.5 py-1 transition ${
                    isTrainingDay ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-500'
                  }`}
                >
                  Treino ({dietPlan.trainingDayCalories})
                </button>
                <button
                  type="button"
                  onClick={() => onToggleTrainingDay(false)}
                  className={`rounded-lg px-2.5 py-1 transition ${
                    !isTrainingDay ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-500'
                  }`}
                >
                  Descanso ({dietPlan.restDayCalories})
                </button>
              </div>
            </div>

            {/* Ring + Macros (MacroFactor / Lifesum clean single-glance card) */}
            <div className="mt-5 flex flex-col items-center gap-6 sm:flex-row">
              <div className="relative flex h-40 w-40 shrink-0 items-center justify-center">
                <svg className="h-full w-full -rotate-90" viewBox="0 0 150 150">
                  <circle cx="75" cy="75" r={radius} fill="none" stroke="#f1f5f9" strokeWidth="13" />
                  <circle
                    cx="75"
                    cy="75"
                    r={radius}
                    fill="none"
                    stroke={remainingKcal < -150 ? '#f43f5e' : '#10b981'}
                    strokeWidth="13"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={strokeDashoffset}
                    className="transition-all duration-700 ease-out"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    {remainingKcal >= 0 ? 'Restam' : 'Excedeu'}
                  </span>
                  <span
                    className={`text-3xl font-extrabold tracking-tight ${
                      remainingKcal < -150 ? 'text-rose-600' : 'text-slate-900'
                    }`}
                  >
                    {Math.abs(remainingKcal)}
                  </span>
                  <span className="text-[11px] font-medium text-slate-500">
                    consumiu {todayTotals.calories} kcal
                  </span>
                </div>
              </div>

              <div className="w-full flex-1 space-y-3.5">
                {macroBars.map((macro) => {
                  const pct = Math.min(100, Math.round((macro.current / macro.target) * 100));
                  const left = Math.max(0, Math.round(macro.target - macro.current));
                  return (
                    <div key={macro.label} className="space-y-1">
                      <div className="flex items-baseline justify-between text-xs">
                        <span className="font-semibold text-slate-700">{macro.label}</span>
                        <span className="font-medium text-slate-500">
                          <strong className={macro.text}>{Math.round(macro.current)}g</strong> /{' '}
                          {macro.target}g <span className="text-slate-400">({left}g rest.)</span>
                        </span>
                      </div>
                      <div className={`h-2 w-full overflow-hidden rounded-full ${macro.track}`}>
                        <div
                          className={`h-full rounded-full ${macro.color} transition-all duration-500`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Cal AI-style Primary Quick Actions */}
            <div className="mt-5 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => onNavigate('scanner')}
                className="flex items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-4 py-3 text-xs font-extrabold text-white shadow-sm shadow-emerald-600/20 transition hover:bg-emerald-700"
              >
                <Camera className="h-4 w-4" />
                Foto / Galeria
              </button>
              <button
                type="button"
                onClick={onOpenAssistant}
                className="flex items-center justify-center gap-2 rounded-2xl bg-slate-900 px-4 py-3 text-xs font-extrabold text-white transition hover:bg-slate-800"
              >
                <MessageSquareText className="h-4 w-4 text-emerald-400" />
                Chat IA / Texto
              </button>
            </div>

            {/* Cronometer-style Collapsible Micronutrients Drawer */}
            <div className="mt-4 border-t border-slate-100 pt-3">
              <button
                type="button"
                onClick={() => setShowMicros((v) => !v)}
                className="flex w-full items-center justify-between text-xs font-semibold text-slate-500 hover:text-slate-800"
              >
                <span className="inline-flex items-center gap-1.5">
                  <Leaf className="h-3.5 w-3.5 text-emerald-600" />
                  Qualidade & Micronutrientes (TACO · OMS · NOVA {dailyGuidance.inNaturaPct}% in natura)
                  {hasOmsWarning && (
                    <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-700">
                      Atenção OMS
                    </span>
                  )}
                </span>
                {showMicros || hasOmsWarning ? (
                  <ChevronUp className="h-4 w-4" />
                ) : (
                  <ChevronDown className="h-4 w-4" />
                )}
              </button>

              {(showMicros || hasOmsWarning) && (
                <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  <div className="rounded-2xl bg-slate-50 p-2.5">
                    <p className="text-[10px] font-bold uppercase text-slate-400">Fibras (DRI)</p>
                    <p className="mt-0.5 text-xs font-extrabold text-slate-900">
                      {dailyGuidance.consumedFiberG}g / {dailyGuidance.targetFiberG}g
                    </p>
                  </div>
                  <div className="rounded-2xl bg-slate-50 p-2.5">
                    <p className="text-[10px] font-bold uppercase text-slate-400">Sódio (OMS)</p>
                    <p
                      className={`mt-0.5 text-xs font-extrabold ${
                        dailyGuidance.consumedSodiumMg > dailyGuidance.maxSodiumMg
                          ? 'text-rose-600'
                          : 'text-slate-900'
                      }`}
                    >
                      {dailyGuidance.consumedSodiumMg} / 2000 mg
                    </p>
                  </div>
                  <div className="rounded-2xl bg-slate-50 p-2.5">
                    <p className="text-[10px] font-bold uppercase text-slate-400">Açúcar (OMS)</p>
                    <p
                      className={`mt-0.5 text-xs font-extrabold ${
                        dailyGuidance.consumedSugarG > dailyGuidance.maxSugarG
                          ? 'text-rose-600'
                          : 'text-slate-900'
                      }`}
                    >
                      {dailyGuidance.consumedSugarG}g / {dailyGuidance.maxSugarG}g
                    </p>
                  </div>
                  <div className="rounded-2xl bg-emerald-50/70 p-2.5">
                    <p className="text-[10px] font-bold uppercase text-emerald-700">In Natura</p>
                    <p className="mt-0.5 text-xs font-extrabold text-emerald-900">
                      {dailyGuidance.inNaturaPct}% NOVA 1-2
                    </p>
                  </div>
                </div>
              )}
            </div>
          </section>
        );

      case 'diary':
        return (
          <section
            key={widgetId}
            className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6"
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Diário Alimentar — {formatDateFriendly(selectedDateKey)}
                </h2>
                <p className="text-xs text-slate-500">
                  {todayMeals.length === 0
                    ? 'Toque no + da refeição para adicionar'
                    : `${todayMeals.length} registro(s) · ${todayTotals.calories} kcal no dia`}
                </p>
              </div>
            </div>

            {/* Lifesum-inspired sleek 1-line meal rows (only expands when populated or tapped!) */}
            <div className="mt-4 divide-y divide-slate-100 rounded-2xl border border-slate-200/80 bg-slate-50/40">
              {DIARY_CATEGORIES.map((cat) => {
                const catMeals = todayMeals.filter((m) => m.mealType === cat.id);
                const catKcal = catMeals.reduce((acc, m) => acc + m.totalCalories, 0);
                const catP = Math.round(catMeals.reduce((acc, m) => acc + m.totalProteinG, 0));
                const isOpen = expandedCategories[cat.id] ?? catMeals.length > 0;

                return (
                  <div key={cat.id} className="p-3 sm:px-4">
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => toggleCategoryOpen(cat.id, catMeals.length > 0)}
                        className="flex min-w-0 flex-1 items-center gap-3 text-left"
                      >
                        <div
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${cat.iconBg}`}
                        >
                          <Utensils className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-xs font-extrabold text-slate-900">
                            {cat.label}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            {catMeals.length > 0
                              ? `${catKcal} kcal · ${catP}g prot (${catMeals.length})`
                              : '0 kcal'}
                          </p>
                        </div>
                      </button>

                      <div className="flex items-center gap-1.5">
                        {catMeals.length > 0 && (
                          <button
                            type="button"
                            onClick={() => toggleCategoryOpen(cat.id, catMeals.length > 0)}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
                            aria-label="Expandir categoria"
                          >
                            {isOpen ? (
                              <ChevronUp className="h-4 w-4" />
                            ) : (
                              <ChevronDown className="h-4 w-4" />
                            )}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onOpenScannerForMealType(cat.id)}
                          className="flex h-8 w-8 items-center justify-center rounded-xl bg-white text-emerald-700 shadow-2xs ring-1 ring-slate-200 transition hover:bg-emerald-600 hover:text-white hover:ring-emerald-600"
                          title={`Adicionar em ${cat.label}`}
                          aria-label={`Adicionar em ${cat.label}`}
                        >
                          <Plus className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    {isOpen && catMeals.length > 0 && (
                      <div className="mt-2.5 space-y-2 pl-0 sm:pl-12">
                        {catMeals.map((meal) => {
                          const isFavorited = favorites.some(
                            (f) =>
                              f.title.toLowerCase() === meal.dishTitle.toLowerCase() &&
                              f.totalCalories === meal.totalCalories
                          );
                          return (
                            <div
                              key={meal.id}
                              className="flex items-center justify-between gap-2.5 rounded-xl border border-slate-200/80 bg-white p-2.5"
                            >
                              <div className="flex min-w-0 items-center gap-2.5">
                                {meal.imageUrl && (
                                  <img
                                    src={meal.imageUrl}
                                    alt={meal.dishTitle}
                                    className="h-10 w-10 shrink-0 rounded-lg object-cover"
                                  />
                                )}
                                <div className="min-w-0">
                                  <p className="truncate text-xs font-bold text-slate-900">
                                    {meal.dishTitle}
                                  </p>
                                  <p className="truncate text-[10px] text-slate-500">
                                    P {Math.round(meal.totalProteinG)}g · C{' '}
                                    {Math.round(meal.totalCarbsG)}g · G{' '}
                                    {Math.round(meal.totalFatG)}g
                                  </p>
                                </div>
                              </div>

                              <div className="flex shrink-0 items-center gap-1">
                                <span className="mr-1 text-xs font-extrabold text-slate-900">
                                  {meal.totalCalories} kcal
                                </span>
                                <button
                                  type="button"
                                  onClick={() => onFavoriteFromMeal(meal)}
                                  className={`rounded-lg p-1.5 transition ${
                                    isFavorited
                                      ? 'text-amber-500'
                                      : 'text-slate-300 hover:text-amber-500'
                                  }`}
                                  aria-label="Favoritar"
                                >
                                  <Star className={`h-3.5 w-3.5 ${isFavorited ? 'fill-amber-500' : ''}`} />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onRemoveMeal(meal.id)}
                                  className="rounded-lg p-1.5 text-slate-300 transition hover:text-rose-600"
                                  aria-label="Remover refeição"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        );

      case 'smart_budget': {
        const visibleRecs = showAllRecs
          ? dailyGuidance.canEatNow
          : dailyGuidance.canEatNow.slice(0, 3);

        return (
          <section
            key={widgetId}
            className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-slate-900">Guia do Saldo de Hoje</h2>
                <p className="text-xs text-slate-500">{dailyGuidance.statusHeadline}</p>
              </div>

              {/* Clean Segmented Switcher instead of stacking 10 cards */}
              <div className="inline-flex rounded-xl bg-slate-100 p-1 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setBudgetTab('eat')}
                  className={`inline-flex items-center gap-1 rounded-lg px-3 py-1 transition ${
                    budgetTab === 'eat'
                      ? 'bg-white text-emerald-800 shadow-2xs'
                      : 'text-slate-600'
                  }`}
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Pode Comer
                </button>
                <button
                  type="button"
                  onClick={() => setBudgetTab('avoid')}
                  className={`inline-flex items-center gap-1 rounded-lg px-3 py-1 transition ${
                    budgetTab === 'avoid' ? 'bg-white text-rose-700 shadow-2xs' : 'text-slate-600'
                  }`}
                >
                  <ShieldAlert className="h-3.5 w-3.5" />
                  Evitar ({dailyGuidance.avoidNow.length})
                </button>
              </div>
            </div>

            {budgetTab === 'eat' ? (
              <div className="mt-4 space-y-2.5">
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                  {visibleRecs.map((rec) => (
                    <div
                      key={rec.id}
                      className="flex flex-col justify-between rounded-2xl border border-emerald-200/70 bg-emerald-50/40 p-3.5"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-xs font-extrabold text-slate-900">{rec.name}</p>
                          <span className="shrink-0 rounded-lg bg-white px-2 py-0.5 text-[11px] font-extrabold text-emerald-800 shadow-2xs">
                            {rec.calories} kcal
                          </span>
                        </div>
                        <p className="mt-0.5 text-[11px] text-slate-600">
                          {rec.portionLabel} · P {Math.round(rec.proteinG)}g
                        </p>
                        {rec.fromUserHabit && (
                          <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                            <Star className="h-2.5 w-2.5 fill-amber-500" /> Do seu hábito
                          </span>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => onQuickLogRecommendation(rec)}
                        className="mt-3 flex w-full items-center justify-center gap-1 rounded-xl bg-emerald-600 py-1.5 text-[11px] font-bold text-white transition hover:bg-emerald-700"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Somar ao Diário
                      </button>
                    </div>
                  ))}
                </div>

                {dailyGuidance.canEatNow.length > 3 && (
                  <button
                    type="button"
                    onClick={() => setShowAllRecs((v) => !v)}
                    className="w-full pt-1 text-center text-xs font-bold text-emerald-700 hover:underline"
                  >
                    {showAllRecs
                      ? 'Mostrar menos sugestões'
                      : `Ver mais ${dailyGuidance.canEatNow.length - 3} sugestões TACO`}
                  </button>
                )}
              </div>
            ) : (
              <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {dailyGuidance.avoidNow.map((alert) => (
                  <div
                    key={alert.id}
                    className={`rounded-2xl border p-3.5 ${
                      alert.severity === 'block'
                        ? 'border-rose-200 bg-rose-50/70'
                        : 'border-amber-200 bg-amber-50/60'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs font-extrabold text-slate-900">{alert.title}</p>
                      <span className="shrink-0 rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-slate-700">
                        {alert.basis}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] leading-relaxed text-slate-600">{alert.reason}</p>
                  </div>
                ))}
              </div>
            )}
          </section>
        );
      }

      case 'favorites':
        if (favorites.length === 0) return null;
        return (
          <section
            key={widgetId}
            className="rounded-3xl border border-amber-200/80 bg-gradient-to-r from-amber-50/80 to-white p-4 shadow-2xs sm:p-5"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Star className="h-4 w-4 fill-amber-400 text-amber-500" />
                <h2 className="text-xs font-extrabold uppercase tracking-wide text-slate-800">
                  Comer Novamente (1 toque)
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('scanner')}
                className="text-xs font-bold text-amber-800 hover:underline"
              >
                Ver todos ({favorites.length})
              </button>
            </div>
            <div className="mt-2.5 flex gap-2.5 overflow-x-auto pb-1">
              {favorites.slice(0, 6).map((fav) => (
                <button
                  key={fav.id}
                  type="button"
                  onClick={() => onLogFavorite(fav)}
                  className="flex shrink-0 items-center gap-2.5 rounded-2xl border border-amber-200 bg-white px-3 py-2 text-left shadow-2xs transition hover:border-amber-400"
                >
                  <div>
                    <p className="text-xs font-bold text-slate-900">{fav.title}</p>
                    <p className="text-[10px] font-semibold text-amber-700">
                      {fav.totalCalories} kcal · P {Math.round(fav.totalProteinG)}g
                    </p>
                  </div>
                  <Plus className="h-4 w-4 text-emerald-600" />
                </button>
              ))}
            </div>
          </section>
        );

      case 'hydration':
        return (
          <section
            key={widgetId}
            className="rounded-3xl border border-slate-200/80 bg-white p-4 shadow-sm sm:p-5"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-100 text-sky-600">
                  <Droplets className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Hidratação</h3>
                  <p className="text-xs text-slate-500">
                    {waterLitersConsumed}L de {dietPlan.waterLiters}L ({waterCupsToday}/
                    {targetWaterCups} copos)
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => onUpdateWater(-1)}
                  className="flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 text-slate-600 transition hover:bg-slate-100"
                  aria-label="Remover 1 copo de água"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <button
                  onClick={() => onUpdateWater(1)}
                  className="flex h-8 w-8 items-center justify-center rounded-xl bg-sky-500 text-white shadow-xs transition hover:bg-sky-600"
                  aria-label="Adicionar 1 copo de água"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>
            <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-sky-100">
              <div
                className="h-full rounded-full bg-sky-500 transition-all duration-300"
                style={{
                  width: `${Math.min(100, Math.round((waterCupsToday / targetWaterCups) * 100))}%`,
                }}
              />
            </div>
          </section>
        );

      case 'weight_meta':
        return (
          <section key={widgetId} className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="flex items-center justify-between rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-sky-100 text-sky-600">
                  <Scale className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-500">Peso Atual</p>
                  <p className="text-lg font-extrabold text-slate-900">{profile.weightKg} kg</p>
                  <p className="text-[11px] text-slate-500">
                    TMB {dietPlan.bmr} · GET {dietPlan.tdee} kcal
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('progress')}
                className="rounded-xl bg-sky-50 px-3 py-2 text-xs font-bold text-sky-700 hover:bg-sky-100"
              >
                Tendência →
              </button>
            </div>

            <div className="flex items-center justify-between rounded-3xl border border-amber-200/70 bg-amber-50/40 p-5 shadow-sm">
              <div>
                <p className="text-xs font-bold text-amber-800">{goalInfo.shortLabel}</p>
                <p className="mt-0.5 text-lg font-extrabold text-slate-900">
                  {dietPlan.targetCalories} kcal/dia
                </p>
                <p className="text-[11px] text-slate-600">{dietPlan.weeklyPaceLabel}</p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('diet')}
                className="rounded-xl bg-amber-500 px-3 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400"
              >
                Dieta
              </button>
            </div>
          </section>
        );

      case 'training_rec':
        return (
          <section
            key={widgetId}
            className="rounded-3xl border border-indigo-200/80 bg-white p-5 shadow-sm"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-100 text-indigo-700">
                  <Dumbbell className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-slate-900">Treino Ideal Recomendado</h2>
                  <p className="text-xs text-slate-500">
                    {trainingPlan.styleName} ({profile.trainingDaysPerWeek}x/sem)
                  </p>
                </div>
              </div>
              <button
                onClick={() => onNavigate('training')}
                className="inline-flex items-center gap-1 rounded-xl bg-indigo-50 px-3 py-1.5 text-xs font-bold text-indigo-700 hover:bg-indigo-100"
              >
                Detalhes <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
            <p className="mt-3 flex items-start gap-2 rounded-2xl bg-indigo-50/50 p-3 text-xs leading-relaxed text-indigo-950">
              <Zap className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
              <span>{trainingPlan.nutritionSynergy}</span>
            </p>
          </section>
        );

      default:
        return null;
    }
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Compact Top Bar: Date Switcher + Customize Modular Home */}
      <div className="flex items-center justify-between gap-2 rounded-2xl border border-slate-200/80 bg-white px-3 py-2 shadow-2xs sm:px-4">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onSelectDateKey(shiftDateKey(selectedDateKey, -1))}
            className="flex h-8 w-8 items-center justify-center rounded-xl text-slate-600 transition hover:bg-slate-100"
            aria-label="Dia anterior"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          <label className="relative flex cursor-pointer items-center gap-1.5 rounded-xl bg-slate-50 px-2.5 py-1.5">
            <Calendar className="h-3.5 w-3.5 text-emerald-600" />
            <span className="text-xs font-extrabold text-slate-900">
              {formatDateFriendly(selectedDateKey)}
            </span>
            <input
              type="date"
              value={selectedDateKey}
              max={todayKey}
              onChange={(e) => e.target.value && onSelectDateKey(e.target.value)}
              className="w-5 cursor-pointer opacity-0"
              aria-label="Escolher data"
            />
          </label>

          <button
            type="button"
            disabled={isToday}
            onClick={() => onSelectDateKey(shiftDateKey(selectedDateKey, 1))}
            className="flex h-8 w-8 items-center justify-center rounded-xl text-slate-600 transition hover:bg-slate-100 disabled:opacity-30"
            aria-label="Próximo dia"
          >
            <ChevronRight className="h-4 w-4" />
          </button>

          {!isToday && (
            <button
              type="button"
              onClick={() => onSelectDateKey(todayKey)}
              className="rounded-lg bg-emerald-50 px-2 py-1 text-[11px] font-bold text-emerald-700"
            >
              Hoje
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() => setIsEditingLayout((v) => !v)}
          className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
            isEditingLayout
              ? 'bg-emerald-600 text-white'
              : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`}
        >
          <LayoutGrid className="h-3.5 w-3.5" />
          <span>{isEditingLayout ? 'Pronto' : 'Módulos'}</span>
        </button>
      </div>

      {/* Modular Home Editor Panel */}
      {isEditingLayout && (
        <section className="rounded-3xl border-2 border-emerald-300 bg-emerald-50/40 p-4 shadow-sm sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-extrabold text-slate-900">
                Tela Inicial Modular — Ative ou Reordene
              </h3>
              <p className="text-xs text-slate-600">
                Deixe na tela apenas os cartões que você realmente usa no dia a dia.
              </p>
            </div>
            <button
              type="button"
              onClick={onResetHomeLayout}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Layout enxuto padrão
            </button>
          </div>

          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {homeLayout.map((widget, idx) => {
              const meta = WIDGET_META[widget.id];
              return (
                <div
                  key={widget.id}
                  className={`flex items-center justify-between gap-2 rounded-2xl border px-3 py-2 ${
                    widget.visible
                      ? 'border-emerald-200 bg-white'
                      : 'border-slate-200 bg-slate-100/80 opacity-70'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-slate-900">{meta.label}</p>
                    <p className="truncate text-[10px] text-slate-500">{meta.desc}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => onMoveHomeWidget(widget.id, -1)}
                      className="rounded-lg border border-slate-200 p-1 text-slate-600 hover:bg-slate-100 disabled:opacity-30"
                      aria-label={`Mover ${meta.label} para cima`}
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === homeLayout.length - 1}
                      onClick={() => onMoveHomeWidget(widget.id, 1)}
                      className="rounded-lg border border-slate-200 p-1 text-slate-600 hover:bg-slate-100 disabled:opacity-30"
                      aria-label={`Mover ${meta.label} para baixo`}
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleHomeWidget(widget.id)}
                      className={`rounded-lg p-1.5 transition ${
                        widget.visible
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-slate-200 text-slate-500'
                      }`}
                      aria-label={widget.visible ? `Ocultar ${meta.label}` : `Mostrar ${meta.label}`}
                    >
                      {widget.visible ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Dynamic Modular Home Widgets */}
      <div className="space-y-4 sm:space-y-5">
        {homeLayout.filter((w) => w.visible).map((w) => renderWidget(w.id))}
      </div>

      {homeLayout.every((w) => !w.visible) && (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-8 text-center">
          <p className="text-sm font-bold text-slate-700">Todos os cartões estão ocultos.</p>
          <button
            type="button"
            onClick={onResetHomeLayout}
            className="mt-3 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white"
          >
            Restaurar layout enxuto
          </button>
        </div>
      )}
    </div>
  );
};
