import React from 'react';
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
  CheckCircle2,
  Utensils,
  Zap,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Star,
  TrendingUp,
} from 'lucide-react';
import {
  ActiveTab,
  DietPlan,
  FavoriteMeal,
  GoalType,
  MealLog,
  TrainingPlan,
  UserProfile,
} from '../types';
import { GOAL_META } from '../engine/nutritionEngine';
import { formatDateFriendly, shiftDateKey } from '../hooks/useAppState';

interface OverviewHubProps {
  profile: UserProfile;
  onUpdateGoal: (goal: GoalType) => void;
  dietPlan: DietPlan;
  trainingPlan: TrainingPlan;
  todayKey: string;
  selectedDateKey: string;
  onSelectDateKey: (dateKey: string) => void;
  todayMeals: MealLog[];
  todayTotals: { calories: number; proteinG: number; carbsG: number; fatG: number };
  favorites: FavoriteMeal[];
  onLogFavorite: (fav: FavoriteMeal) => void;
  onFavoriteFromMeal: (meal: MealLog) => void;
  activeDailyCalorieTarget: number;
  isTrainingDay: boolean;
  onToggleTrainingDay: (val: boolean) => void;
  waterCupsToday: number;
  onUpdateWater: (delta: number) => void;
  completedWorkouts: string[];
  onToggleWorkout: (id: string) => void;
  onRemoveMeal: (id: string) => void;
  onNavigate: (tab: ActiveTab) => void;
}

const MEAL_TYPE_LABELS: Record<MealLog['mealType'], string> = {
  breakfast: 'Café da Manhã',
  lunch: 'Almoço',
  snack: 'Lanche',
  post_workout: 'Pré / Pós-Treino',
  dinner: 'Jantar',
};

export const OverviewHub: React.FC<OverviewHubProps> = ({
  profile,
  onUpdateGoal,
  dietPlan,
  trainingPlan,
  todayKey,
  selectedDateKey,
  onSelectDateKey,
  todayMeals,
  todayTotals,
  favorites,
  onLogFavorite,
  onFavoriteFromMeal,
  activeDailyCalorieTarget,
  isTrainingDay,
  onToggleTrainingDay,
  waterCupsToday,
  onUpdateWater,
  completedWorkouts,
  onToggleWorkout,
  onRemoveMeal,
  onNavigate,
}) => {
  const goalInfo = GOAL_META[profile.goal];
  const kcalPct = Math.min(100, Math.round((todayTotals.calories / activeDailyCalorieTarget) * 100));
  const remainingKcal = activeDailyCalorieTarget - todayTotals.calories;
  const isToday = selectedDateKey === todayKey;

  // Determine selected day's weekday index (0 = Mon .. 6 = Sun)
  const [y, m, d] = selectedDateKey.split('-').map(Number);
  const selectedJsDay = new Date(y, (m || 1) - 1, d || 1).getDay();
  const dayIdx = selectedJsDay === 0 ? 6 : selectedJsDay - 1;
  const todaysWorkout = trainingPlan.days[dayIdx] || trainingPlan.days[0];
  const isTodayWorkoutDone = completedWorkouts.includes(todaysWorkout.id);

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

  return (
    <div className="space-y-6">
      {/* Calendar Date Navigator Bar */}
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
              Voltar para Hoje
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() => onNavigate('progress')}
          className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-1.5 text-xs font-bold text-white transition hover:bg-slate-800"
        >
          <TrendingUp className="h-3.5 w-3.5 text-emerald-400" />
          Gráficos & Peso ({profile.weightKg} kg)
        </button>
      </div>

      {/* Top Hero Banner connecting the 3 pillars */}
      <section className="relative overflow-hidden rounded-3xl bg-slate-900 p-6 text-white shadow-xl sm:p-8">
        <div className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-emerald-500/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-1/3 h-64 w-64 rounded-full bg-indigo-500/20 blur-3xl" />

        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-xl space-y-3">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold text-emerald-300">
              <Sparkles className="h-3.5 w-3.5" />
              3 Vertentes Integradas · Foto + Dieta + Treino
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
              Olá, {profile.name}! Seu plano de{' '}
              <span className="text-emerald-400">{goalInfo.shortLabel}</span> está sincronizado.
            </h1>
            <p className="text-sm leading-relaxed text-slate-300">
              {goalInfo.tagline} Fotografe pratos, digite em texto natural ou leia códigos de barras para alinhar sua energia ao treino de{' '}
              <strong className="text-white">{trainingPlan.splitName}</strong>.
            </p>

            {/* Quick Goal Switcher */}
            <div className="flex flex-wrap gap-2 pt-2">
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

          {/* Primary CTA Card */}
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

      {/* 1-Click Favorites Shelf ("Comer Novamente") */}
      {favorites.length > 0 && (
        <section className="rounded-3xl border border-amber-200/80 bg-gradient-to-r from-amber-50/80 to-white p-5 shadow-2xs">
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
      )}

      {/* Main 3-Column Bento Grid: Calories Ring + Macros + Hydration & Workout */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Daily Calorie Ring + Macros */}
        <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Saldo Calórico — {formatDateFriendly(selectedDateKey)}
              </h2>
              <p className="text-xs text-slate-500">
                Meta ativa: <strong>{isTrainingDay ? 'Dia de Treino' : 'Dia de Descanso'}</strong>
              </p>
            </div>
            <button
              onClick={() => onNavigate('diet')}
              className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700 transition hover:bg-amber-100"
            >
              Ajustar dieta <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="mt-6 flex flex-col items-center gap-6 sm:flex-row">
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
                        {macro.target}g{' '}
                        <span className="text-slate-400">({left}g rest.)</span>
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

              <div className="flex items-center justify-between rounded-2xl bg-slate-50 px-4 py-2.5 text-xs">
                <span className="text-slate-500">Consumido ({formatDateFriendly(selectedDateKey)})</span>
                <span className="font-bold text-slate-900">
                  {todayTotals.calories} kcal ({kcalPct}%)
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Workout Card + Hydration */}
        <div className="flex flex-col gap-5 lg:col-span-5">
          <div className="flex-1 rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-100 text-indigo-700">
                  <Dumbbell className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-slate-900">
                    Treino ({todaysWorkout.dayLabel})
                  </h2>
                  <p className="text-xs text-slate-500">{trainingPlan.styleName}</p>
                </div>
              </div>
              <button
                onClick={() => onNavigate('training')}
                className="text-xs font-semibold text-indigo-600 hover:underline"
              >
                Anotar cargas →
              </button>
            </div>

            <div className="mt-4 rounded-2xl border border-indigo-100 bg-indigo-50/50 p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-bold text-slate-900">{todaysWorkout.title}</p>
                  <p className="mt-0.5 text-xs text-slate-600">{todaysWorkout.focus}</p>
                </div>
                {todaysWorkout.estimatedKcalBurn > 0 && (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white px-2.5 py-1 text-xs font-bold text-indigo-700 shadow-xs">
                    <Flame className="h-3.5 w-3.5 text-amber-500" />
                    ~{todaysWorkout.estimatedKcalBurn} kcal
                  </span>
                )}
              </div>

              <p className="mt-3 flex items-start gap-1.5 text-xs text-indigo-900/80">
                <Zap className="mt-0.5 h-3.5 w-3.5 shrink-0 text-indigo-600" />
                <span>{todaysWorkout.nutritionWindowTip}</span>
              </p>

              {todaysWorkout.type !== 'rest' && (
                <button
                  onClick={() => onToggleWorkout(todaysWorkout.id)}
                  className={`mt-4 flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition ${
                    isTodayWorkoutDone
                      ? 'bg-emerald-600 text-white shadow-sm'
                      : 'bg-indigo-600 text-white hover:bg-indigo-700'
                  }`}
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {isTodayWorkoutDone ? 'Treino Concluído!' : 'Marcar Treino como Concluído'}
                </button>
              )}
            </div>
          </div>

          <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-100 text-sky-600">
                  <Droplets className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Hidratação Diária</h3>
                  <p className="text-xs text-slate-500">
                    {waterLitersConsumed}L / {dietPlan.waterLiters}L ({waterCupsToday}/{targetWaterCups} copos)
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
                style={{ width: `${Math.min(100, Math.round((waterCupsToday / targetWaterCups) * 100))}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* 3 Pillars Connection Strip */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <button
          onClick={() => onNavigate('scanner')}
          className="group flex flex-col justify-between rounded-3xl border border-emerald-200/70 bg-gradient-to-br from-emerald-50 to-white p-5 text-left transition hover:-translate-y-0.5 hover:shadow-md"
        >
          <div className="flex items-center justify-between">
            <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-emerald-800">
              Vertente 1
            </span>
            <Camera className="h-5 w-5 text-emerald-600" />
          </div>
          <div className="mt-4">
            <h3 className="text-base font-bold text-slate-900">Foto, Texto, TACO & Barras</h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              4 formas rápidas de registrar qualquer refeição e salvar seus pratos favoritos.
            </p>
          </div>
          <span className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-emerald-700 transition-all group-hover:gap-2">
            Registrar refeição <ArrowRight className="h-3.5 w-3.5" />
          </span>
        </button>

        <button
          onClick={() => onNavigate('diet')}
          className="group flex flex-col justify-between rounded-3xl border border-amber-200/70 bg-gradient-to-br from-amber-50 to-white p-5 text-left transition hover:-translate-y-0.5 hover:shadow-md"
        >
          <div className="flex items-center justify-between">
            <span className="rounded-full bg-amber-100 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-amber-800">
              Vertente 2
            </span>
            <Utensils className="h-5 w-5 text-amber-600" />
          </div>
          <div className="mt-4">
            <h3 className="text-base font-bold text-slate-900">Dieta Calculada</h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              TMB {dietPlan.bmr} kcal · Meta {dietPlan.targetCalories} kcal · {dietPlan.proteinG}g Prot · {dietPlan.carbsG}g Carb · {dietPlan.fatG}g Gord.
            </p>
          </div>
          <span className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-amber-700 transition-all group-hover:gap-2">
            Personalizar cálculos <ArrowRight className="h-3.5 w-3.5" />
          </span>
        </button>

        <button
          onClick={() => onNavigate('training')}
          className="group flex flex-col justify-between rounded-3xl border border-indigo-200/70 bg-gradient-to-br from-indigo-50 to-white p-5 text-left transition hover:-translate-y-0.5 hover:shadow-md"
        >
          <div className="flex items-center justify-between">
            <span className="rounded-full bg-indigo-100 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-indigo-800">
              Vertente 3
            </span>
            <Dumbbell className="h-5 w-5 text-indigo-600" />
          </div>
          <div className="mt-4">
            <h3 className="text-base font-bold text-slate-900">Treino & Progressão de Carga</h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              {trainingPlan.splitName} ({profile.trainingDaysPerWeek}x/sem) com registro de séries e kg.
            </p>
          </div>
          <span className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-indigo-700 transition-all group-hover:gap-2">
            Abrir ficha e cargas <ArrowRight className="h-3.5 w-3.5" />
          </span>
        </button>
      </section>

      {/* Logged Meals Timeline */}
      <section className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Calendar className="h-5 w-5 text-slate-400" />
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Refeições — {formatDateFriendly(selectedDateKey)}
              </h2>
              <p className="text-xs text-slate-500">
                {todayMeals.length === 0
                  ? 'Nenhuma refeição registrada nesta data ainda'
                  : `${todayMeals.length} refeição(ões) registradas · ${todayTotals.calories} kcal no total`}
              </p>
            </div>
          </div>

          <button
            onClick={() => onNavigate('scanner')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white transition hover:bg-slate-800"
          >
            <Camera className="h-3.5 w-3.5" />
            Adicionar refeição
          </button>
        </div>

        {todayMeals.length === 0 ? (
          <div className="mt-5 flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 px-6 py-10 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
              <Camera className="h-6 w-6" />
            </div>
            <h3 className="mt-3 text-sm font-bold text-slate-800">
              Nenhuma refeição registrada em {formatDateFriendly(selectedDateKey)}
            </h3>
            <p className="mt-1 max-w-md text-xs text-slate-500">
              Use foto por IA, texto natural, busca na Tabela TACO ou leitor de código de barras na aba de registro.
            </p>
            <button
              onClick={() => onNavigate('scanner')}
              className="mt-4 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-700"
            >
              Registrar primeira refeição
            </button>
          </div>
        ) : (
          <div className="mt-5 space-y-3">
            {todayMeals.map((meal) => {
              const isFavorited = favorites.some(
                (f) => f.title.toLowerCase() === meal.dishTitle.toLowerCase() && f.totalCalories === meal.totalCalories
              );
              return (
                <div
                  key={meal.id}
                  className="flex flex-col gap-4 rounded-2xl border border-slate-200/80 bg-slate-50/60 p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-center gap-4">
                    {meal.imageUrl ? (
                      <img
                        src={meal.imageUrl}
                        alt={meal.dishTitle}
                        className="h-16 w-16 shrink-0 rounded-xl object-cover shadow-xs"
                      />
                    ) : (
                      <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                        <Utensils className="h-6 w-6" />
                      </div>
                    )}
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-slate-600 shadow-2xs">
                          {MEAL_TYPE_LABELS[meal.mealType]} · {meal.timestamp}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                            meal.goalAlignment === 'ideal'
                              ? 'bg-emerald-100 text-emerald-700'
                              : meal.goalAlignment === 'atencao'
                                ? 'bg-amber-100 text-amber-700'
                                : 'bg-rose-100 text-rose-700'
                          }`}
                        >
                          {meal.goalAlignment === 'ideal'
                            ? 'Encaixe ideal'
                            : meal.goalAlignment === 'atencao'
                              ? 'Atenção macros'
                              : 'Acima da meta'}
                        </span>
                      </div>
                      <h4 className="mt-1 text-sm font-bold text-slate-900">{meal.dishTitle}</h4>
                      <p className="text-xs text-slate-500">
                        {meal.items.map((i) => i.name).join(' · ')}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-3 sm:justify-end">
                    <div className="text-right">
                      <p className="text-base font-extrabold text-slate-900">
                        {meal.totalCalories}{' '}
                        <span className="text-xs font-medium text-slate-500">kcal</span>
                      </p>
                      <p className="text-[11px] font-medium text-slate-500">
                        P {Math.round(meal.totalProteinG)}g · C {Math.round(meal.totalCarbsG)}g · G{' '}
                        {Math.round(meal.totalFatG)}g
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => onFavoriteFromMeal(meal)}
                      className={`rounded-xl p-2 transition ${
                        isFavorited
                          ? 'bg-amber-100 text-amber-600'
                          : 'text-slate-400 hover:bg-amber-50 hover:text-amber-600'
                      }`}
                      title={isFavorited ? 'Nos seus favoritos' : 'Salvar nos favoritos'}
                      aria-label="Salvar nos favoritos"
                    >
                      <Star className={`h-4 w-4 ${isFavorited ? 'fill-amber-500' : ''}`} />
                    </button>

                    <button
                      onClick={() => onRemoveMeal(meal.id)}
                      className="rounded-xl p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                      title="Remover refeição"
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
      </section>
    </div>
  );
};
