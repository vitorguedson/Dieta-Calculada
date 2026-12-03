import React, { useMemo, useState } from 'react';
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
  Wheat,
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
  onOpenQuickAdd: () => void;
}

const WIDGET_META: Record<HomeWidgetId, { label: string; desc: string }> = {
  calories_macros: {
    label: 'Calorias & 3 Anéis de Macros (Cal AI)',
    desc: 'Saldo principal de calorias restantes + anéis de Proteína, Carbo e Gordura',
  },
  diary: {
    label: 'Registrado Hoje (Feed de Refeições)',
    desc: 'Lista visual minimalista das refeições do dia e atalhos por horário',
  },
  smart_budget: {
    label: 'Guia Inteligente: Comer vs. Evitar',
    desc: 'Sugestões TACO que cabem nas calorias restantes',
  },
  favorites: {
    label: 'Repetir Favoritos (1 toque)',
    desc: 'Atalho rápido para pratos salvos',
  },
  hydration: {
    label: 'Água do Dia',
    desc: 'Contador minimalista de hidratação',
  },
  weight_meta: {
    label: 'Peso & Meta',
    desc: 'Resumo de peso corporal e tendência',
  },
  training_rec: {
    label: 'Treino Recomendado',
    desc: 'Estilo de treino alinhado à sua dieta',
  },
};

const MEAL_TYPE_BADGES: Record<MealType, string> = {
  breakfast: 'Café',
  lunch: 'Almoço',
  post_workout: 'Pós-Treino',
  snack: 'Lanche',
  dinner: 'Jantar',
};

const WEEKDAY_SHORT = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];

// Signature Cal AI Mini Macro Ring Component
const MiniMacroRing: React.FC<{
  valueLeft: number;
  consumed: number;
  target: number;
  label: string;
  strokeColor: string;
  badgeBg: string;
  icon: React.ReactNode;
}> = ({ valueLeft, consumed, target, label, strokeColor, badgeBg, icon }) => {
  const pct = Math.min(100, Math.round((consumed / Math.max(1, target)) * 100));
  const r = 24;
  const c = 2 * Math.PI * r;
  const offset = c - (pct / 100) * c;

  return (
    <div className="flex flex-col justify-between rounded-[24px] border border-slate-200/70 bg-white p-3.5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] sm:p-4">
      <div>
        <p className="text-lg font-extrabold tracking-tight text-slate-950 sm:text-xl">
          {valueLeft}g
        </p>
        <p className="text-[11px] font-medium text-slate-400">{label} rest.</p>
      </div>

      <div className="mt-3 flex items-center justify-center">
        <div className="relative flex h-14 w-14 items-center justify-center">
          <svg className="h-full w-full -rotate-90" viewBox="0 0 60 60">
            <circle cx="30" cy="30" r={r} fill="none" stroke="#f1f5f9" strokeWidth="5.5" />
            <circle
              cx="30"
              cy="30"
              r={r}
              fill="none"
              stroke={strokeColor}
              strokeWidth="5.5"
              strokeLinecap="round"
              strokeDasharray={c}
              strokeDashoffset={offset}
              className="transition-all duration-700 ease-out"
            />
          </svg>
          <div
            className={`absolute flex h-7 w-7 items-center justify-center rounded-full ${badgeBg}`}
          >
            {icon}
          </div>
        </div>
      </div>
    </div>
  );
};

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
  onOpenQuickAdd,
}) => {
  const [isEditingLayout, setIsEditingLayout] = useState(false);
  const [showMicros, setShowMicros] = useState(false);
  const [budgetTab, setBudgetTab] = useState<'eat' | 'avoid'>('eat');
  const [showCategoryShortcuts, setShowCategoryShortcuts] = useState(false);

  const goalInfo = GOAL_META[profile.goal];
  const kcalPct = Math.min(100, Math.round((todayTotals.calories / activeDailyCalorieTarget) * 100));
  const remainingKcal = activeDailyCalorieTarget - todayTotals.calories;

  // Build 7-day strip centered/ending on today (6 days back -> today, or around selectedDateKey)
  const weekDays = useMemo(() => {
    const anchor = selectedDateKey < shiftDateKey(todayKey, -6) ? selectedDateKey : todayKey;
    const days: { dateKey: string; dayNum: string; weekLetter: string; isSelected: boolean; isToday: boolean }[] = [];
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

  const mainRadius = 46;
  const mainCircumference = 2 * Math.PI * mainRadius;
  const mainOffset = mainCircumference - (kcalPct / 100) * mainCircumference;

  const targetWaterCups = Math.max(6, Math.round((dietPlan.waterLiters * 1000) / 250));
  const waterLitersConsumed = ((waterCupsToday * 250) / 1000).toFixed(2);

  const proteinLeft = Math.max(0, Math.round(dietPlan.proteinG - todayTotals.proteinG));
  const carbsLeft = Math.max(0, Math.round(dietPlan.carbsG - todayTotals.carbsG));
  const fatLeft = Math.max(0, Math.round(dietPlan.fatG - todayTotals.fatG));

  const renderWidget = (widgetId: HomeWidgetId) => {
    switch (widgetId) {
      case 'calories_macros':
        return (
          <section key={widgetId} className="space-y-3">
            {/* Subtle Goal + Day Type Strip */}
            <div className="flex items-center justify-between px-1">
              <div className="flex items-center gap-2">
                <select
                  value={profile.goal}
                  onChange={(e) => onUpdateGoal(e.target.value as GoalType)}
                  aria-label="Objetivo ativo"
                  className="cursor-pointer rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-bold text-slate-800 shadow-2xs focus:outline-none"
                >
                  {(Object.keys(GOAL_META) as GoalType[]).map((g) => (
                    <option key={g} value={g}>
                      {GOAL_META[g].shortLabel}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={() => onToggleTrainingDay(!isTrainingDay)}
                  className="rounded-full border border-slate-200 bg-white px-3 py-1 text-[11px] font-semibold text-slate-600 shadow-2xs transition hover:bg-slate-50"
                >
                  {isTrainingDay
                    ? `Dia de Treino · ${dietPlan.trainingDayCalories} kcal`
                    : `Descanso · ${dietPlan.restDayCalories} kcal`}
                </button>
              </div>

              <button
                type="button"
                onClick={() => setIsEditingLayout((v) => !v)}
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold transition ${
                  isEditingLayout
                    ? 'bg-slate-950 text-white'
                    : 'text-slate-400 hover:bg-slate-200/60 hover:text-slate-700'
                }`}
              >
                <LayoutGrid className="h-3 w-3" />
                {isEditingLayout ? 'Pronto' : 'Módulos'}
              </button>
            </div>

            {/* Signature Cal AI Hero Card: Giant Calories Left + Black Ring */}
            <div className="flex items-center justify-between rounded-[28px] border border-slate-200/70 bg-white px-6 py-6 shadow-[0_4px_20px_rgba(15,23,42,0.04)] sm:px-8">
              <div>
                <p
                  className={`text-4xl font-extrabold tracking-tight sm:text-5xl ${
                    remainingKcal < -150 ? 'text-rose-600' : 'text-slate-950'
                  }`}
                >
                  {Math.abs(remainingKcal)}
                </p>
                <p className="mt-1 text-xs font-semibold text-slate-400 sm:text-sm">
                  {remainingKcal >= 0 ? 'Calorias restantes' : 'Calorias acima da meta'}
                </p>
                <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
                  Consumido: <strong className="text-slate-900">{todayTotals.calories}</strong> /{' '}
                  {activeDailyCalorieTarget} kcal
                </p>
              </div>

              <div className="relative flex h-28 w-28 shrink-0 items-center justify-center sm:h-32 sm:w-32">
                <svg className="h-full w-full -rotate-90" viewBox="0 0 112 112">
                  <circle cx="56" cy="56" r={mainRadius} fill="none" stroke="#f1f5f9" strokeWidth="9" />
                  <circle
                    cx="56"
                    cy="56"
                    r={mainRadius}
                    fill="none"
                    stroke={remainingKcal < -150 ? '#e11d48' : '#0f172a'}
                    strokeWidth="9"
                    strokeLinecap="round"
                    strokeDasharray={mainCircumference}
                    strokeDashoffset={mainOffset}
                    className="transition-all duration-700 ease-out"
                  />
                </svg>
                <div className="absolute flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-slate-900">
                  <Flame className="h-5 w-5 fill-slate-900" />
                </div>
              </div>
            </div>

            {/* Signature Cal AI 3 Mini Macro Rings */}
            <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
              <MiniMacroRing
                valueLeft={proteinLeft}
                consumed={todayTotals.proteinG}
                target={dietPlan.proteinG}
                label="Proteína"
                strokeColor="#ef4444"
                badgeBg="bg-rose-50 text-rose-500"
                icon={<Flame className="h-3.5 w-3.5" />}
              />
              <MiniMacroRing
                valueLeft={carbsLeft}
                consumed={todayTotals.carbsG}
                target={dietPlan.carbsG}
                label="Carboidratos"
                strokeColor="#f59e0b"
                badgeBg="bg-amber-50 text-amber-600"
                icon={<Wheat className="h-3.5 w-3.5" />}
              />
              <MiniMacroRing
                valueLeft={fatLeft}
                consumed={todayTotals.fatG}
                target={dietPlan.fatG}
                label="Gorduras"
                strokeColor="#3b82f6"
                badgeBg="bg-sky-50 text-sky-600"
                icon={<Droplets className="h-3.5 w-3.5" />}
              />
            </div>

            {/* Optional Subtle Health / Micronutrients Pill */}
            <div className="rounded-2xl border border-slate-200/60 bg-white px-4 py-2.5">
              <button
                type="button"
                onClick={() => setShowMicros((v) => !v)}
                className="flex w-full items-center justify-between text-xs font-semibold text-slate-500 hover:text-slate-800"
              >
                <span className="inline-flex items-center gap-1.5">
                  <Leaf className="h-3.5 w-3.5 text-emerald-600" />
                  Saúde OMS & TACO · {dailyGuidance.inNaturaPct}% in natura
                </span>
                {showMicros ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
              </button>

              {showMicros && (
                <div className="mt-3 grid grid-cols-3 gap-2 border-t border-slate-100 pt-3 text-center">
                  <div className="rounded-xl bg-slate-50 p-2">
                    <p className="text-[10px] font-semibold text-slate-400">Fibras</p>
                    <p className="text-xs font-extrabold text-slate-900">
                      {dailyGuidance.consumedFiberG}/{dailyGuidance.targetFiberG}g
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-2">
                    <p className="text-[10px] font-semibold text-slate-400">Sódio</p>
                    <p className="text-xs font-extrabold text-slate-900">
                      {dailyGuidance.consumedSodiumMg}/2000mg
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-2">
                    <p className="text-[10px] font-semibold text-slate-400">Açúcar</p>
                    <p className="text-xs font-extrabold text-slate-900">
                      {dailyGuidance.consumedSugarG}/{dailyGuidance.maxSugarG}g
                    </p>
                  </div>
                </div>
              )}
            </div>
          </section>
        );

      case 'diary':
        return (
          <section key={widgetId} className="space-y-3 pt-1">
            <div className="flex items-center justify-between px-1">
              <h2 className="text-base font-extrabold tracking-tight text-slate-950">
                Registrado {formatDateFriendly(selectedDateKey).toLowerCase()}
              </h2>
              <button
                type="button"
                onClick={() => setShowCategoryShortcuts((v) => !v)}
                className="text-xs font-bold text-slate-500 hover:text-slate-900"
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
                    className="inline-flex shrink-0 items-center gap-1 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 shadow-2xs hover:bg-slate-950 hover:text-white"
                  >
                    <Plus className="h-3 w-3" />
                    {MEAL_TYPE_BADGES[mt]}
                  </button>
                ))}
              </div>
            )}

            {/* Signature Cal AI Clean Meal Feed */}
            {todayMeals.length === 0 ? (
              <button
                type="button"
                onClick={onOpenQuickAdd}
                className="flex w-full flex-col items-center justify-center rounded-[28px] border border-dashed border-slate-300 bg-white/80 px-6 py-9 text-center transition hover:border-slate-900 hover:bg-white"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-950 text-white shadow-md">
                  <Camera className="h-5 w-5" />
                </div>
                <p className="mt-3 text-sm font-extrabold text-slate-900">
                  Você ainda não registrou nenhuma refeição
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  Toque aqui ou no botão <strong>+</strong> para tirar uma foto, abrir a galeria ou buscar na TACO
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
                  return (
                    <div
                      key={meal.id}
                      className="flex items-center gap-3.5 rounded-[24px] border border-slate-200/70 bg-white p-3 shadow-[0_2px_10px_rgba(15,23,42,0.03)]"
                    >
                      {meal.imageUrl ? (
                        <img
                          src={meal.imageUrl}
                          alt={meal.dishTitle}
                          className="h-16 w-16 shrink-0 rounded-2xl object-cover"
                        />
                      ) : (
                        <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-slate-100 text-slate-600">
                          <Utensils className="h-6 w-6" />
                        </div>
                      )}

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="truncate text-sm font-extrabold text-slate-950">
                            {meal.dishTitle}
                          </p>
                          <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-500">
                            {MEAL_TYPE_BADGES[meal.mealType]} · {meal.timestamp}
                          </span>
                        </div>

                        <p className="mt-1 flex items-center gap-1 text-sm font-extrabold text-slate-950">
                          <Flame className="h-3.5 w-3.5 fill-slate-950 text-slate-950" />
                          {meal.totalCalories} kcal
                        </p>

                        <div className="mt-1 flex items-center justify-between">
                          <div className="flex items-center gap-2.5 text-[11px] font-semibold text-slate-500">
                            <span className="text-rose-600">P {Math.round(meal.totalProteinG)}g</span>
                            <span className="text-amber-600">C {Math.round(meal.totalCarbsG)}g</span>
                            <span className="text-sky-600">G {Math.round(meal.totalFatG)}g</span>
                          </div>

                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => onFavoriteFromMeal(meal)}
                              className={`rounded-lg p-1 transition ${
                                isFavorited
                                  ? 'text-amber-500'
                                  : 'text-slate-300 hover:text-amber-500'
                              }`}
                              aria-label="Salvar nos favoritos"
                            >
                              <Star className={`h-3.5 w-3.5 ${isFavorited ? 'fill-amber-500' : ''}`} />
                            </button>
                            <button
                              type="button"
                              onClick={() => onRemoveMeal(meal.id)}
                              className="rounded-lg p-1 text-slate-300 transition hover:text-rose-600"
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
          <section
            key={widgetId}
            className="rounded-[26px] border border-slate-200/70 bg-white p-4 shadow-[0_2px_10px_rgba(15,23,42,0.03)] sm:p-5"
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-extrabold text-slate-950">Sugestões para o Saldo</h2>
                <p className="text-[11px] text-slate-400">Baseado na TACO e no que você já come</p>
              </div>

              <div className="inline-flex rounded-full bg-slate-100 p-0.5 text-[11px] font-bold">
                <button
                  type="button"
                  onClick={() => setBudgetTab('eat')}
                  className={`rounded-full px-3 py-1 transition ${
                    budgetTab === 'eat' ? 'bg-slate-950 text-white' : 'text-slate-500'
                  }`}
                >
                  Pode Comer
                </button>
                <button
                  type="button"
                  onClick={() => setBudgetTab('avoid')}
                  className={`rounded-full px-3 py-1 transition ${
                    budgetTab === 'avoid' ? 'bg-rose-600 text-white' : 'text-slate-500'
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
                    className="flex items-center justify-between gap-2 rounded-2xl border border-slate-100 bg-slate-50/70 p-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-slate-900">{rec.name}</p>
                      <p className="text-[11px] font-semibold text-slate-500">
                        {rec.calories} kcal · P {Math.round(rec.proteinG)}g
                        {rec.fromUserHabit ? ' · ★ hábito' : ''}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onQuickLogRecommendation(rec)}
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-950 text-white transition hover:bg-slate-800"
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
                    className="flex items-start gap-2.5 rounded-2xl border border-rose-100 bg-rose-50/50 p-3"
                  >
                    <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                    <div>
                      <p className="text-xs font-bold text-slate-900">{alert.title}</p>
                      <p className="text-[11px] text-slate-500">{alert.reason}</p>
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
          <section
            key={widgetId}
            className="rounded-[26px] border border-slate-200/70 bg-white p-4 shadow-[0_2px_10px_rgba(15,23,42,0.03)]"
          >
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs font-extrabold text-slate-900">
                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
                Repetir Favorito
              </span>
              <button
                type="button"
                onClick={() => onNavigate('scanner')}
                className="text-[11px] font-bold text-slate-400 hover:text-slate-900"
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
                  className="flex shrink-0 items-center gap-2.5 rounded-2xl border border-slate-200/80 bg-slate-50 px-3 py-2 text-left transition hover:border-slate-900 hover:bg-white"
                >
                  <div>
                    <p className="text-xs font-bold text-slate-900">{fav.title}</p>
                    <p className="text-[10px] font-semibold text-slate-500">
                      {fav.totalCalories} kcal · P {Math.round(fav.totalProteinG)}g
                    </p>
                  </div>
                  <Plus className="h-3.5 w-3.5 text-slate-900" />
                </button>
              ))}
            </div>
          </section>
        );

      case 'hydration':
        return (
          <section
            key={widgetId}
            className="flex items-center justify-between rounded-[26px] border border-slate-200/70 bg-white px-5 py-4 shadow-[0_2px_10px_rgba(15,23,42,0.03)]"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-sky-50 text-sky-600">
                <Droplets className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-extrabold text-slate-950">Água</h3>
                <p className="text-xs text-slate-400">
                  {waterLitersConsumed}L / {dietPlan.waterLiters}L ({waterCupsToday}/
                  {targetWaterCups} copos)
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                onClick={() => onUpdateWater(-1)}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 text-slate-600 transition hover:bg-slate-100"
                aria-label="Remover 1 copo de água"
              >
                <Minus className="h-4 w-4" />
              </button>
              <button
                onClick={() => onUpdateWater(1)}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-950 text-white transition hover:bg-slate-800"
                aria-label="Adicionar 1 copo de água"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          </section>
        );

      case 'weight_meta':
        return (
          <section key={widgetId} className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => onNavigate('progress')}
              className="flex items-center justify-between rounded-[24px] border border-slate-200/70 bg-white p-4 text-left"
            >
              <div>
                <p className="text-[11px] font-semibold text-slate-400">Peso Atual</p>
                <p className="mt-0.5 text-lg font-extrabold text-slate-950">
                  {profile.weightKg} kg
                </p>
              </div>
              <Scale className="h-5 w-5 text-slate-400" />
            </button>

            <button
              type="button"
              onClick={() => onNavigate('diet')}
              className="flex items-center justify-between rounded-[24px] border border-slate-200/70 bg-white p-4 text-left"
            >
              <div>
                <p className="text-[11px] font-semibold text-slate-400">{goalInfo.shortLabel}</p>
                <p className="mt-0.5 text-lg font-extrabold text-slate-950">
                  {dietPlan.targetCalories} kcal
                </p>
              </div>
              <ArrowRight className="h-5 w-5 text-slate-400" />
            </button>
          </section>
        );

      case 'training_rec':
        return (
          <section
            key={widgetId}
            className="rounded-[26px] border border-slate-200/70 bg-white p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)]"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <Dumbbell className="h-4 w-4 text-slate-900" />
                <div>
                  <h2 className="text-sm font-extrabold text-slate-950">{trainingPlan.styleName}</h2>
                  <p className="text-[11px] text-slate-400">
                    Recomendado para sua dieta ({profile.trainingDaysPerWeek}x/sem)
                  </p>
                </div>
              </div>
              <button
                onClick={() => onNavigate('training')}
                className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-800 hover:bg-slate-200"
              >
                Ver guia
              </button>
            </div>
            <p className="mt-3 flex items-start gap-2 rounded-2xl bg-slate-50 p-3 text-xs text-slate-600">
              <Zap className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500" />
              <span>{trainingPlan.nutritionSynergy}</span>
            </p>
          </section>
        );

      default:
        return null;
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      {/* Signature Cal AI 7-Day Horizontal Week Strip */}
      <div className="flex items-center justify-between gap-1 rounded-[24px] border border-slate-200/70 bg-white px-2.5 py-2.5 shadow-[0_2px_10px_rgba(15,23,42,0.02)] sm:px-4">
        {weekDays.map((d) => (
          <button
            key={d.dateKey}
            type="button"
            onClick={() => onSelectDateKey(d.dateKey)}
            className={`flex flex-1 flex-col items-center justify-center rounded-2xl py-2 transition ${
              d.isSelected
                ? 'bg-slate-950 text-white shadow-sm'
                : 'text-slate-500 hover:bg-slate-100'
            }`}
          >
            <span
              className={`text-[10px] font-bold ${
                d.isSelected ? 'text-slate-300' : 'text-slate-400'
              }`}
            >
              {d.weekLetter}
            </span>
            <span className="mt-0.5 text-xs font-extrabold sm:text-sm">{d.dayNum}</span>
            {d.isToday && !d.isSelected && (
              <span className="mt-0.5 h-1 w-1 rounded-full bg-slate-900" />
            )}
          </button>
        ))}
      </div>

      {/* Modular Home Editor Drawer */}
      {isEditingLayout && (
        <section className="rounded-[26px] border-2 border-slate-900 bg-white p-4 shadow-md">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-extrabold text-slate-950">Personalizar Tela Inicial</h3>
              <p className="text-[11px] text-slate-500">Mostre, oculte ou mude a ordem dos blocos.</p>
            </div>
            <button
              type="button"
              onClick={onResetHomeLayout}
              className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-200"
            >
              <RotateCcw className="h-3 w-3" />
              Padrão Cal AI
            </button>
          </div>

          <div className="mt-3 space-y-1.5">
            {homeLayout.map((widget, idx) => {
              const meta = WIDGET_META[widget.id];
              return (
                <div
                  key={widget.id}
                  className={`flex items-center justify-between gap-2 rounded-2xl border px-3 py-2 ${
                    widget.visible
                      ? 'border-slate-200 bg-slate-50/70'
                      : 'border-slate-100 bg-slate-50/30 opacity-55'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-slate-900">{meta.label}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => onMoveHomeWidget(widget.id, -1)}
                      className="rounded-lg border border-slate-200 bg-white p-1 text-slate-600 disabled:opacity-30"
                      aria-label="Subir"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === homeLayout.length - 1}
                      onClick={() => onMoveHomeWidget(widget.id, 1)}
                      className="rounded-lg border border-slate-200 bg-white p-1 text-slate-600 disabled:opacity-30"
                      aria-label="Descer"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleHomeWidget(widget.id)}
                      className={`rounded-lg p-1.5 transition ${
                        widget.visible
                          ? 'bg-slate-950 text-white'
                          : 'bg-slate-200 text-slate-500'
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
        <div className="rounded-[28px] border border-dashed border-slate-300 bg-white p-8 text-center">
          <CheckCircle2 className="mx-auto h-6 w-6 text-slate-400" />
          <p className="mt-2 text-sm font-bold text-slate-700">Todos os módulos estão ocultos.</p>
          <button
            type="button"
            onClick={onResetHomeLayout}
            className="mt-3 rounded-full bg-slate-950 px-5 py-2 text-xs font-bold text-white"
          >
            Restaurar padrão
          </button>
        </div>
      )}
    </div>
  );
};
