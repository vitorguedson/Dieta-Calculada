import React, { useState } from 'react';
import {
  Camera,
  Flame,
  Dumbbell,
  Droplets,
  Plus,
  Minus,
  Trash2,
  ArrowRight,
  Sparkles,
  Utensils,
  Zap,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Star,
  TrendingUp,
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
    label: 'Calorias, Macros & Micronutrientes',
    desc: 'Anel calórico, P/C/G e limites OMS (fibras, sódio, açúcar)',
  },
  smart_budget: {
    label: 'Contador: O que Comer & Evitar',
    desc: 'Recomendações baseadas no seu saldo e no que você já come',
  },
  diary: {
    label: 'Diário Alimentar por Categoria',
    desc: 'Café, Almoço, Pré/Pós-Treino, Lanches e Jantar somados',
  },
  favorites: {
    label: 'Pratos Favoritos (1 clique)',
    desc: 'Atalho rápido para repetir refeições frequentes',
  },
  weight_meta: {
    label: 'Peso & Metas da Dieta',
    desc: 'Resumo de peso atual, TMB, GET e link para regressão linear',
  },
  hydration: {
    label: 'Hidratação Diária',
    desc: 'Controle de copos e litros de água',
  },
  training_rec: {
    label: 'Treino Ideal Recomendado',
    desc: 'Estilo de treino compatível com o tipo da dieta',
  },
};

const DIARY_CATEGORIES: { id: MealType; label: string; timeHint: string }[] = [
  { id: 'breakfast', label: 'Café da Manhã', timeHint: 'Manhã' },
  { id: 'lunch', label: 'Almoço', timeHint: 'Meio-dia' },
  { id: 'post_workout', label: 'Pré / Pós-Treino', timeHint: 'Ao redor do treino' },
  { id: 'snack', label: 'Lanches', timeHint: 'Entre refeições' },
  { id: 'dinner', label: 'Jantar', timeHint: 'Noite' },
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

  const goalInfo = GOAL_META[profile.goal];
  const kcalPct = Math.min(100, Math.round((todayTotals.calories / activeDailyCalorieTarget) * 100));
  const remainingKcal = activeDailyCalorieTarget - todayTotals.calories;
  const isToday = selectedDateKey === todayKey;

  const radius = 66;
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

  const renderWidget = (widgetId: HomeWidgetId) => {
    switch (widgetId) {
      case 'calories_macros':
        return (
          <section
            key={widgetId}
            className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Contador Calórico, Macros & Micronutrientes — {formatDateFriendly(selectedDateKey)}
                </h2>
                <p className="text-xs text-slate-500">
                  Consumido: <strong>{todayTotals.calories} kcal</strong> · Meta ({isTrainingDay ? 'Dia de Treino' : 'Descanso'}): <strong>{activeDailyCalorieTarget} kcal</strong>
                </p>
              </div>
              <button
                onClick={() => onNavigate('diet')}
                className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700 transition hover:bg-amber-100"
              >
                Ajustar dieta <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="mt-6 flex flex-col items-center gap-6 md:flex-row">
              {/* Circular Calorie Ring */}
              <div className="relative flex h-44 w-44 shrink-0 items-center justify-center">
                <svg className="h-full w-full -rotate-90" viewBox="0 0 160 160">
                  <circle cx="80" cy="80" r={radius} fill="none" stroke="#f1f5f9" strokeWidth="14" />
                  <circle
                    cx="80"
                    cy="80"
                    r={radius}
                    fill="none"
                    stroke={remainingKcal < -150 ? '#f43f5e' : '#10b981'}
                    strokeWidth="14"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={strokeDashoffset}
                    className="transition-all duration-700 ease-out"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    {remainingKcal >= 0 ? 'Restam' : 'Excedeu'}
                  </span>
                  <span
                    className={`text-3xl font-extrabold tracking-tight ${
                      remainingKcal < -150 ? 'text-rose-600' : 'text-slate-900'
                    }`}
                  >
                    {Math.abs(remainingKcal)}
                  </span>
                  <span className="text-xs font-medium text-slate-500">
                    de {activeDailyCalorieTarget} kcal
                  </span>
                </div>
              </div>

              {/* Macros */}
              <div className="w-full flex-1 space-y-4">
                {macroBars.map((macro) => {
                  const pct = Math.min(100, Math.round((macro.current / macro.target) * 100));
                  const left = Math.max(0, Math.round(macro.target - macro.current));
                  return (
                    <div key={macro.label} className="space-y-1.5">
                      <div className="flex items-baseline justify-between text-xs">
                        <span className="font-semibold text-slate-700">{macro.label}</span>
                        <span className="font-medium text-slate-500">
                          <strong className={macro.text}>{Math.round(macro.current)}g</strong> /{' '}
                          {macro.target}g <span className="text-slate-400">({left}g rest.)</span>
                        </span>
                      </div>
                      <div className={`h-2.5 w-full overflow-hidden rounded-full ${macro.track}`}>
                        <div
                          className={`h-full rounded-full ${macro.color} transition-all duration-500`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}

                {/* Micronutrients & Health Quality Strip (OMS / DRI / NOVA) */}
                <div className="grid grid-cols-2 gap-2.5 pt-1 sm:grid-cols-4">
                  <div className="rounded-2xl bg-slate-50 p-3">
                    <p className="text-[10px] font-bold uppercase text-slate-400">Fibras (DRI)</p>
                    <p className="mt-0.5 text-sm font-extrabold text-slate-900">
                      {dailyGuidance.consumedFiberG}g{' '}
                      <span className="text-[11px] font-medium text-slate-400">
                        / {dailyGuidance.targetFiberG}g
                      </span>
                    </p>
                  </div>
                  <div className="rounded-2xl bg-slate-50 p-3">
                    <p className="text-[10px] font-bold uppercase text-slate-400">Sódio (OMS)</p>
                    <p
                      className={`mt-0.5 text-sm font-extrabold ${
                        dailyGuidance.consumedSodiumMg > dailyGuidance.maxSodiumMg
                          ? 'text-rose-600'
                          : 'text-slate-900'
                      }`}
                    >
                      {dailyGuidance.consumedSodiumMg}
                      <span className="text-[11px] font-medium text-slate-400"> / 2000mg</span>
                    </p>
                  </div>
                  <div className="rounded-2xl bg-slate-50 p-3">
                    <p className="text-[10px] font-bold uppercase text-slate-400">Açúcar (OMS)</p>
                    <p
                      className={`mt-0.5 text-sm font-extrabold ${
                        dailyGuidance.consumedSugarG > dailyGuidance.maxSugarG
                          ? 'text-rose-600'
                          : 'text-slate-900'
                      }`}
                    >
                      {dailyGuidance.consumedSugarG}g{' '}
                      <span className="text-[11px] font-medium text-slate-400">
                        / {dailyGuidance.maxSugarG}g
                      </span>
                    </p>
                  </div>
                  <div className="rounded-2xl bg-emerald-50/70 p-3">
                    <p className="flex items-center gap-1 text-[10px] font-bold uppercase text-emerald-700">
                      <Leaf className="h-3 w-3" /> In Natura
                    </p>
                    <p className="mt-0.5 text-sm font-extrabold text-emerald-900">
                      {dailyGuidance.inNaturaPct}%{' '}
                      <span className="text-[10px] font-semibold text-emerald-700">NOVA 1-2</span>
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </section>
        );

      case 'smart_budget':
        return (
          <section
            key={widgetId}
            className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded-full px-3 py-0.5 text-[11px] font-extrabold ${
                      dailyGuidance.budgetStatus === 'confortavel'
                        ? 'bg-emerald-100 text-emerald-800'
                        : dailyGuidance.budgetStatus === 'atencao'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-rose-100 text-rose-800'
                    }`}
                  >
                    Já consumiu {dailyGuidance.consumedCalories} kcal ·{' '}
                    {dailyGuidance.remainingCalories >= 0
                      ? `Restam ${dailyGuidance.remainingCalories} kcal`
                      : `Excedeu ${Math.abs(dailyGuidance.remainingCalories)} kcal`}
                  </span>
                  <span className="text-[11px] font-semibold text-slate-400">
                    Base: TACO · ISSN · OMS · NOVA
                  </span>
                </div>
                <h2 className="mt-2 text-base font-extrabold text-slate-900">
                  O que Posso Comer Agora vs. O que Evitar
                </h2>
                <p className="text-xs text-slate-500">{dailyGuidance.statusHeadline}</p>
              </div>

              <button
                type="button"
                onClick={onOpenAssistant}
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-slate-800"
              >
                <Bot className="h-3.5 w-3.5 text-emerald-400" />
                Perguntar à IA
              </button>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-12">
              {/* CAN EAT NOW */}
              <div className="space-y-2.5 lg:col-span-7">
                <h3 className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wide text-emerald-700">
                  <CheckCircle2 className="h-4 w-4" />
                  Pode Comer Agora (encaixa no seu saldo & hábito)
                </h3>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {dailyGuidance.canEatNow.map((rec) => (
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
                        <p className="mt-0.5 text-[11px] font-medium text-slate-600">
                          {rec.portionLabel} · P {Math.round(rec.proteinG)}g · C{' '}
                          {Math.round(rec.carbsG)}g
                        </p>
                        {rec.fromUserHabit && (
                          <span className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                            <Star className="h-2.5 w-2.5 fill-amber-500" /> Você costuma comer
                          </span>
                        )}
                        <p className="mt-1.5 text-[11px] leading-snug text-slate-500">
                          {rec.reason}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => onQuickLogRecommendation(rec)}
                        className="mt-3 flex w-full items-center justify-center gap-1 rounded-xl bg-emerald-600 py-1.5 text-[11px] font-bold text-white transition hover:bg-emerald-700"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Registrar no Diário
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* AVOID NOW */}
              <div className="space-y-2.5 lg:col-span-5">
                <h3 className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wide text-rose-700">
                  <ShieldAlert className="h-4 w-4" />
                  Evitar Agora (Proteger Meta & Saúde)
                </h3>
                <div className="space-y-2.5">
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
                        <span
                          className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            alert.severity === 'block'
                              ? 'bg-rose-100 text-rose-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {alert.basis}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] leading-relaxed text-slate-600">
                        {alert.reason}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>
        );

      case 'diary':
        return (
          <section
            key={widgetId}
            className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Calendar className="h-5 w-5 text-emerald-600" />
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Diário Alimentar por Categoria — {formatDateFriendly(selectedDateKey)}
                  </h2>
                  <p className="text-xs text-slate-500">
                    {todayMeals.length} refeição(ões) · <strong>{todayTotals.calories} kcal</strong> · P{' '}
                    {Math.round(todayTotals.proteinG)}g · C {Math.round(todayTotals.carbsG)}g · G{' '}
                    {Math.round(todayTotals.fatG)}g · Fibras {dailyGuidance.consumedFiberG}g
                  </p>
                </div>
              </div>

              <button
                onClick={() => onNavigate('scanner')}
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white transition hover:bg-slate-800"
              >
                <Camera className="h-3.5 w-3.5" />
                Novo registro
              </button>
            </div>

            <div className="mt-5 space-y-4">
              {DIARY_CATEGORIES.map((cat) => {
                const catMeals = todayMeals.filter((m) => m.mealType === cat.id);
                const catKcal = catMeals.reduce((acc, m) => acc + m.totalCalories, 0);
                const catP = Math.round(catMeals.reduce((acc, m) => acc + m.totalProteinG, 0));
                const catC = Math.round(catMeals.reduce((acc, m) => acc + m.totalCarbsG, 0));
                const catF = Math.round(catMeals.reduce((acc, m) => acc + m.totalFatG, 0));

                return (
                  <div
                    key={cat.id}
                    className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-extrabold text-slate-900">
                          {cat.label}{' '}
                          <span className="text-[11px] font-medium text-slate-400">
                            · {cat.timeHint}
                          </span>
                        </h3>
                        <p className="text-[11px] font-semibold text-slate-500">
                          {catMeals.length > 0
                            ? `${catKcal} kcal · P ${catP}g · C ${catC}g · G ${catF}g`
                            : 'Nenhuma refeição lançada nesta categoria'}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => onOpenScannerForMealType(cat.id)}
                        className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 shadow-2xs transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Adicionar
                      </button>
                    </div>

                    {catMeals.length > 0 && (
                      <div className="mt-3 space-y-2.5">
                        {catMeals.map((meal) => {
                          const isFavorited = favorites.some(
                            (f) =>
                              f.title.toLowerCase() === meal.dishTitle.toLowerCase() &&
                              f.totalCalories === meal.totalCalories
                          );
                          return (
                            <div
                              key={meal.id}
                              className="flex flex-col gap-3 rounded-xl border border-slate-200/80 bg-white p-3 sm:flex-row sm:items-center sm:justify-between"
                            >
                              <div className="flex items-center gap-3">
                                {meal.imageUrl ? (
                                  <img
                                    src={meal.imageUrl}
                                    alt={meal.dishTitle}
                                    className="h-12 w-12 shrink-0 rounded-lg object-cover"
                                  />
                                ) : (
                                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700">
                                    <Utensils className="h-5 w-5" />
                                  </div>
                                )}
                                <div className="min-w-0">
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <span className="text-xs font-bold text-slate-900">
                                      {meal.dishTitle}
                                    </span>
                                    <span className="text-[10px] font-medium text-slate-400">
                                      {meal.timestamp}
                                    </span>
                                  </div>
                                  <p className="truncate text-[11px] text-slate-500">
                                    {meal.items.map((i) => i.name).join(' · ')}
                                  </p>
                                </div>
                              </div>

                              <div className="flex items-center justify-between gap-2.5 sm:justify-end">
                                <div className="text-right">
                                  <p className="text-sm font-extrabold text-slate-900">
                                    {meal.totalCalories} kcal
                                  </p>
                                  <p className="text-[10px] font-medium text-slate-500">
                                    P {Math.round(meal.totalProteinG)}g · C{' '}
                                    {Math.round(meal.totalCarbsG)}g · G {Math.round(meal.totalFatG)}g
                                  </p>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => onFavoriteFromMeal(meal)}
                                  className={`rounded-lg p-1.5 transition ${
                                    isFavorited
                                      ? 'bg-amber-100 text-amber-600'
                                      : 'text-slate-400 hover:bg-amber-50 hover:text-amber-600'
                                  }`}
                                  title="Favoritar"
                                  aria-label="Salvar nos favoritos"
                                >
                                  <Star className={`h-4 w-4 ${isFavorited ? 'fill-amber-500' : ''}`} />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onRemoveMeal(meal.id)}
                                  className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                                  title="Excluir"
                                  aria-label="Remover refeição"
                                >
                                  <Trash2 className="h-4 w-4" />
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

      case 'favorites':
        if (favorites.length === 0) return null;
        return (
          <section
            key={widgetId}
            className="rounded-3xl border border-amber-200/80 bg-gradient-to-r from-amber-50/80 to-white p-5 shadow-2xs"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Star className="h-4 w-4 fill-amber-400 text-amber-500" />
                <h2 className="text-sm font-extrabold text-slate-900">
                  Comer Novamente — Pratos Favoritos (1 clique)
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('scanner')}
                className="text-xs font-bold text-amber-800 hover:underline"
              >
                Gerenciar ({favorites.length})
              </button>
            </div>
            <div className="mt-3 flex gap-3 overflow-x-auto pb-1">
              {favorites.slice(0, 6).map((fav) => (
                <button
                  key={fav.id}
                  type="button"
                  onClick={() => onLogFavorite(fav)}
                  className="flex shrink-0 items-center gap-3 rounded-2xl border border-amber-200 bg-white px-3.5 py-2.5 text-left shadow-2xs transition hover:border-amber-400 hover:bg-amber-50/40"
                >
                  <div>
                    <p className="text-xs font-bold text-slate-900">{fav.title}</p>
                    <p className="text-[11px] font-semibold text-amber-700">
                      {fav.totalCalories} kcal · P {Math.round(fav.totalProteinG)}g
                    </p>
                  </div>
                  <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-slate-900 text-white">
                    <Plus className="h-3.5 w-3.5" />
                  </span>
                </button>
              ))}
            </div>
          </section>
        );

      case 'weight_meta':
        return (
          <section
            key={widgetId}
            className="grid grid-cols-1 gap-4 md:grid-cols-2"
          >
            <div className="flex items-center justify-between rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-sky-100 text-sky-600">
                  <Scale className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-500">Peso Corporal Atual</p>
                  <p className="text-xl font-extrabold text-slate-900">{profile.weightKg} kg</p>
                  <p className="text-[11px] text-slate-500">
                    TMB {dietPlan.bmr} kcal · GET {dietPlan.tdee} kcal
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('progress')}
                className="rounded-xl bg-sky-50 px-3.5 py-2 text-xs font-bold text-sky-700 hover:bg-sky-100"
              >
                Regressão Linear →
              </button>
            </div>

            <div className="flex items-center justify-between rounded-3xl border border-amber-200/70 bg-gradient-to-br from-amber-50 to-white p-5 shadow-sm">
              <div>
                <p className="text-xs font-bold text-amber-800">Meta de {goalInfo.shortLabel}</p>
                <p className="mt-0.5 text-lg font-extrabold text-slate-900">
                  {dietPlan.targetCalories} kcal/dia
                </p>
                <p className="text-[11px] text-slate-600">{dietPlan.weeklyPaceLabel}</p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('diet')}
                className="rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400"
              >
                Ver Dieta
              </button>
            </div>
          </section>
        );

      case 'hydration':
        return (
          <section
            key={widgetId}
            className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-100 text-sky-600">
                  <Droplets className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Hidratação Diária</h3>
                  <p className="text-xs text-slate-500">
                    {waterLitersConsumed}L / {dietPlan.waterLiters}L ({waterCupsToday}/{targetWaterCups} copos de 250 ml)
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
            <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-sky-100">
              <div
                className="h-full rounded-full bg-sky-500 transition-all duration-300"
                style={{
                  width: `${Math.min(100, Math.round((waterCupsToday / targetWaterCups) * 100))}%`,
                }}
              />
            </div>
          </section>
        );

      case 'training_rec':
        return (
          <section
            key={widgetId}
            className="rounded-3xl border border-indigo-200/80 bg-white p-6 shadow-sm"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-100 text-indigo-700">
                  <Dumbbell className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-slate-900">
                    Treino Ideal Recomendado para esta Dieta
                  </h2>
                  <p className="text-xs text-slate-500">
                    {trainingPlan.styleName} · {trainingPlan.splitName} ({profile.trainingDaysPerWeek}x/sem)
                  </p>
                </div>
              </div>
              <button
                onClick={() => onNavigate('training')}
                className="inline-flex items-center gap-1 rounded-xl bg-indigo-50 px-3 py-1.5 text-xs font-bold text-indigo-700 hover:bg-indigo-100"
              >
                Ver recomendações <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
            <p className="mt-3 flex items-start gap-2 rounded-2xl bg-indigo-50/50 p-3.5 text-xs leading-relaxed text-indigo-950">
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
    <div className="space-y-6">
      {/* Top Bar: Calendar Navigator + Modular Home Customizer + AI Chat */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white px-4 py-2.5 shadow-2xs">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onSelectDateKey(shiftDateKey(selectedDateKey, -1))}
            className="flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 text-slate-600 transition hover:bg-slate-100"
            aria-label="Dia anterior"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          <div className="flex items-center gap-2 rounded-xl bg-slate-50 px-3 py-1.5">
            <Calendar className="h-4 w-4 text-emerald-600" />
            <span className="text-xs font-extrabold text-slate-900">
              {formatDateFriendly(selectedDateKey)}
            </span>
            <input
              type="date"
              value={selectedDateKey}
              max={todayKey}
              onChange={(e) => e.target.value && onSelectDateKey(e.target.value)}
              className="cursor-pointer bg-transparent text-xs font-medium text-slate-500 focus:outline-none"
              aria-label="Selecionar data"
            />
          </div>

          <button
            type="button"
            disabled={isToday}
            onClick={() => onSelectDateKey(shiftDateKey(selectedDateKey, 1))}
            className="flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 text-slate-600 transition hover:bg-slate-100 disabled:opacity-35"
            aria-label="Próximo dia"
          >
            <ChevronRight className="h-4 w-4" />
          </button>

          {!isToday && (
            <button
              type="button"
              onClick={() => onSelectDateKey(todayKey)}
              className="rounded-xl bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700 hover:bg-emerald-100"
            >
              Hoje
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setIsEditingLayout((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
              isEditingLayout
                ? 'border-emerald-500 bg-emerald-50 text-emerald-800'
                : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            {isEditingLayout ? 'Concluir Personalização' : 'Personalizar Tela'}
          </button>

          <button
            type="button"
            onClick={onOpenAssistant}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-1.5 text-xs font-bold text-white transition hover:bg-slate-800"
          >
            <Bot className="h-3.5 w-3.5 text-emerald-400" />
            Assistente IA
          </button>
        </div>
      </div>

      {/* Modular Home Editor Panel */}
      {isEditingLayout && (
        <section className="rounded-3xl border-2 border-emerald-300 bg-emerald-50/40 p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-extrabold text-slate-900">
                Tela Inicial Modular — Escolha e Reorganize seus Cartões
              </h3>
              <p className="text-xs text-slate-600">
                Ative/oculte qualquer cartão ou use as setas para mudar a ordem conforme seu hábito.
              </p>
            </div>
            <button
              type="button"
              onClick={onResetHomeLayout}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Restaurar padrão
            </button>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {homeLayout.map((widget, idx) => {
              const meta = WIDGET_META[widget.id];
              return (
                <div
                  key={widget.id}
                  className={`flex items-center justify-between gap-2 rounded-2xl border px-3.5 py-2.5 ${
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
                      title="Mover para cima"
                      aria-label={`Mover ${meta.label} para cima`}
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === homeLayout.length - 1}
                      onClick={() => onMoveHomeWidget(widget.id, 1)}
                      className="rounded-lg border border-slate-200 p-1 text-slate-600 hover:bg-slate-100 disabled:opacity-30"
                      title="Mover para baixo"
                      aria-label={`Mover ${meta.label} para baixo`}
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleHomeWidget(widget.id)}
                      className={`rounded-lg p-1.5 transition ${
                        widget.visible
                          ? 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200'
                          : 'bg-slate-200 text-slate-500 hover:bg-slate-300'
                      }`}
                      title={widget.visible ? 'Ocultar cartão' : 'Mostrar cartão'}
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

      {/* Top Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl bg-slate-900 p-6 text-white shadow-xl sm:p-7">
        <div className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-emerald-500/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-1/3 h-64 w-64 rounded-full bg-amber-500/15 blur-3xl" />

        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-xl space-y-2.5">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold text-emerald-300">
              <Sparkles className="h-3.5 w-3.5" />
              Dieta Calculada · TACO + ISSN + OMS + NOVA
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
              Olá, {profile.name}! Hoje você consumiu{' '}
              <span className="text-emerald-400">{todayTotals.calories} kcal</span>.
            </h1>
            <p className="text-sm leading-relaxed text-slate-300">
              Plano ativo: <strong className="text-white">{goalInfo.shortLabel}</strong> ·{' '}
              {remainingKcal >= 0
                ? `ainda cabem ${remainingKcal} kcal e ${dailyGuidance.remainingProteinG}g de proteína.`
                : `você ultrapassou ${Math.abs(remainingKcal)} kcal da meta de hoje.`}
            </p>

            {/* Quick Goal Switcher */}
            <div className="flex flex-wrap gap-2 pt-1">
              {(Object.keys(GOAL_META) as GoalType[]).map((g) => {
                const active = profile.goal === g;
                return (
                  <button
                    key={g}
                    onClick={() => onUpdateGoal(g)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                      active
                        ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/30'
                        : 'border border-white/15 bg-white/5 text-slate-300 hover:bg-white/15 hover:text-white'
                    }`}
                  >
                    {GOAL_META[g].shortLabel}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row lg:flex-col">
            <button
              onClick={() => onNavigate('scanner')}
              className="group inline-flex items-center justify-center gap-2.5 rounded-2xl bg-emerald-500 px-6 py-3.5 text-sm font-bold text-slate-950 shadow-lg shadow-emerald-500/25 transition hover:bg-emerald-400"
            >
              <Camera className="h-5 w-5" />
              Registrar Refeição (Foto / Texto)
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </button>

            <div className="flex items-center justify-between gap-2 rounded-2xl border border-white/10 bg-white/5 p-1.5">
              <button
                onClick={() => onToggleTrainingDay(true)}
                className={`flex-1 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                  isTrainingDay
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Dia de Treino ({dietPlan.trainingDayCalories} kcal)
              </button>
              <button
                onClick={() => onToggleTrainingDay(false)}
                className={`flex-1 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                  !isTrainingDay
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Descanso ({dietPlan.restDayCalories} kcal)
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Dynamic Modular Home Widgets */}
      <div className="space-y-5">
        {homeLayout.filter((w) => w.visible).map((w) => renderWidget(w.id))}
      </div>

      {/* Empty Modular State Guard */}
      {homeLayout.every((w) => !w.visible) && (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="text-sm font-bold text-slate-700">Todos os cartões da tela inicial estão ocultos.</p>
          <button
            type="button"
            onClick={onResetHomeLayout}
            className="mt-3 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white"
          >
            Restaurar cartões padrão
          </button>
        </div>
      )}
    </div>
  );
};
