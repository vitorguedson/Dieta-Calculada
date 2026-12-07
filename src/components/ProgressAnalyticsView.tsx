import React, { useEffect, useMemo, useState } from 'react';
import {
  TrendingUp,
  Scale,
  Flame,
  Calendar,
  Plus,
  Trash2,
  Utensils,
  CheckCircle2,
  ArrowRight,
  Activity,
  Award,
  Sparkles,
  Droplets,
} from 'lucide-react';
import { DietPlan, HabitsMap, MealLog, UserProfile, WeightEntry } from '../types';
import { shiftDateKey } from '../hooks/useAppState';
import { calculateWeightLinearRegression } from '../engine/statisticsEngine';
import { calculateNutritionScore } from '../engine/dietRecommendationEngine';
import { DAILY_HABITS_CATALOG } from '../data/habitsCatalog';

interface ProgressAnalyticsViewProps {
  profile: UserProfile;
  dietPlan: DietPlan;
  todayKey: string;
  meals: MealLog[];
  weightHistory: WeightEntry[];
  waterMap: Record<string, number>;
  habitsMap: HabitsMap;
  onLogWeight: (weightKg: number, note?: string, dateKey?: string) => void;
  onRemoveWeight: (dateKey: string) => void;
  onOpenDateInOverview: (dateKey: string) => void;
}

export const ProgressAnalyticsView: React.FC<ProgressAnalyticsViewProps> = ({
  profile,
  dietPlan,
  todayKey,
  meals,
  weightHistory,
  waterMap,
  habitsMap,
  onLogWeight,
  onRemoveWeight,
  onOpenDateInOverview,
}) => {
  const [rangeDays, setRangeDays] = useState<7 | 30>(7);
  const [weightInput, setWeightInput] = useState<string>(String(profile.weightKg));
  const [weightDate, setWeightDate] = useState<string>(todayKey);
  const [weightNote, setWeightNote] = useState<string>('');
  const [weightSavedMsg, setWeightSavedMsg] = useState(false);

  useEffect(() => {
    setWeightInput(String(profile.weightKg));
  }, [profile.weightKg]);

  const dailySeries = useMemo(() => {
    const byDate = new Map<string, MealLog[]>();
    for (const meal of meals) {
      const list = byDate.get(meal.dateKey) || [];
      list.push(meal);
      byDate.set(meal.dateKey, list);
    }

    const list: {
      dateKey: string;
      shortLabel: string;
      calories: number;
      proteinG: number;
      carbsG: number;
      fatG: number;
      mealCount: number;
      nutritionScore: number;
      onTarget: boolean;
      waterCups: number;
      habitsCompleted: number;
    }[] = [];

    for (let i = rangeDays - 1; i >= 0; i--) {
      const dk = shiftDateKey(todayKey, -i);
      const dayMeals = byDate.get(dk) || [];
      const calories = dayMeals.reduce((acc, m) => acc + m.totalCalories, 0);
      const proteinG = dayMeals.reduce((acc, m) => acc + m.totalProteinG, 0);
      const carbsG = dayMeals.reduce((acc, m) => acc + m.totalCarbsG, 0);
      const fatG = dayMeals.reduce((acc, m) => acc + m.totalFatG, 0);

      const scoreRes = calculateNutritionScore({
        meals: dayMeals,
        targetCalories: dietPlan.targetCalories,
        targetProteinG: dietPlan.proteinG,
        targetFiberG: dietPlan.fiberG,
      });

      const [, m, d] = dk.split('-');
      const withinTolerance =
        calories > 0 &&
        calories >= dietPlan.targetCalories * 0.78 &&
        calories <= dietPlan.targetCalories * 1.12;

      const dayHabits = habitsMap[dk] || {};
      const habitsCompleted = DAILY_HABITS_CATALOG.filter((h) => Boolean(dayHabits[h.id])).length;

      list.push({
        dateKey: dk,
        shortLabel: `${d}/${m}`,
        calories: Math.round(calories),
        proteinG: Math.round(proteinG),
        carbsG: Math.round(carbsG),
        fatG: Math.round(fatG),
        mealCount: dayMeals.length,
        nutritionScore: scoreRes.score,
        onTarget: withinTolerance,
        waterCups: waterMap[dk] || 0,
        habitsCompleted,
      });
    }
    return list;
  }, [meals, rangeDays, todayKey, dietPlan, waterMap, habitsMap]);

  const loggedDays = dailySeries.filter((d) => d.calories > 0);
  const avgCalories =
    loggedDays.length > 0
      ? Math.round(loggedDays.reduce((acc, d) => acc + d.calories, 0) / loggedDays.length)
      : 0;
  const avgScore =
    loggedDays.length > 0
      ? Math.round(loggedDays.reduce((acc, d) => acc + d.nutritionScore, 0) / loggedDays.length)
      : 0;
  const avgProtein =
    loggedDays.length > 0
      ? Math.round(loggedDays.reduce((acc, d) => acc + d.proteinG, 0) / loggedDays.length)
      : 0;
  const avgCarbs =
    loggedDays.length > 0
      ? Math.round(loggedDays.reduce((acc, d) => acc + d.carbsG, 0) / loggedDays.length)
      : 0;
  const avgFat =
    loggedDays.length > 0
      ? Math.round(loggedDays.reduce((acc, d) => acc + d.fatG, 0) / loggedDays.length)
      : 0;

  const targetWaterCups = Math.max(6, Math.round((dietPlan.waterLiters * 1000) / 250));
  const waterDaysMet = dailySeries.filter((d) => d.waterCups >= targetWaterCups).length;
  const totalHabitChecks = dailySeries.reduce((acc, d) => acc + d.habitsCompleted, 0);

  const onTargetCount = dailySeries.filter((d) => d.onTarget).length;
  const adherencePct =
    loggedDays.length > 0 ? Math.round((onTargetCount / loggedDays.length) * 100) : 0;

  const streakDays = useMemo(() => {
    const datesWithMeals = new Set(meals.map((m) => m.dateKey));
    let streak = 0;
    let cursor = datesWithMeals.has(todayKey) ? todayKey : shiftDateKey(todayKey, -1);
    while (datesWithMeals.has(cursor)) {
      streak++;
      cursor = shiftDateKey(cursor, -1);
    }
    return streak;
  }, [meals, todayKey]);

  const sortedWeights = useMemo(
    () => [...weightHistory].sort((a, b) => a.dateKey.localeCompare(b.dateKey)),
    [weightHistory]
  );

  const regression = useMemo(
    () => calculateWeightLinearRegression(sortedWeights, profile.goal),
    [sortedWeights, profile.goal]
  );

  const handleWeightSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = Number(weightInput.replace(',', '.'));
    if (!Number.isFinite(numeric) || numeric < 30 || numeric > 250) return;
    onLogWeight(numeric, weightNote, weightDate);
    setWeightNote('');
    setWeightSavedMsg(true);
    setTimeout(() => setWeightSavedMsg(false), 3000);
  };

  const maxCalChart = Math.max(
    dietPlan.targetCalories * 1.25,
    ...dailySeries.map((d) => d.calories),
    1500
  );
  const targetLinePct = Math.min(95, Math.round((dietPlan.targetCalories / maxCalChart) * 100));

  const weightChartData = useMemo(() => {
    if (regression.trendPoints.length === 0) return null;
    const allValues = regression.trendPoints.flatMap((p) => [p.actualKg, p.trendKg]);
    const minW = Math.min(...allValues) - 1.2;
    const maxW = Math.max(...allValues) + 1.2;
    const span = Math.max(2, maxW - minW);
    const width = 520;
    const height = 175;
    const padX = 32;
    const padY = 22;

    const maxDayOffset = Math.max(
      1,
      regression.trendPoints[regression.trendPoints.length - 1]?.dayOffset || 1
    );

    const points = regression.trendPoints.map((entry, idx) => {
      const x =
        regression.trendPoints.length === 1
          ? width / 2
          : maxDayOffset > 0
            ? padX + (entry.dayOffset / maxDayOffset) * (width - padX * 2)
            : padX + (idx / (regression.trendPoints.length - 1)) * (width - padX * 2);
      const yActual = height - padY - ((entry.actualKg - minW) / span) * (height - padY * 2);
      const yTrend = height - padY - ((entry.trendKg - minW) / span) * (height - padY * 2);
      return { ...entry, x, yActual, yTrend };
    });

    const actualPolyline = points.map((p) => `${p.x},${p.yActual}`).join(' ');
    const first = points[0];
    const last = points[points.length - 1];
    return { points, actualPolyline, first, last, width, height };
  }, [regression]);

  const macroAvgCards = [
    {
      label: 'Proteína média',
      avg: avgProtein,
      target: dietPlan.proteinG,
      bar: 'bg-emerald-500',
      track: 'bg-emerald-500/15',
      text: 'text-emerald-600 dark:text-emerald-400',
    },
    {
      label: 'Carboidrato médio',
      avg: avgCarbs,
      target: dietPlan.carbsG,
      bar: 'bg-amber-500',
      track: 'bg-amber-500/15',
      text: 'text-amber-600 dark:text-amber-400',
    },
    {
      label: 'Gordura média',
      avg: avgFat,
      target: dietPlan.fatG,
      bar: 'bg-sky-500',
      track: 'bg-sky-500/15',
      text: 'text-sky-600 dark:text-sky-400',
    },
  ];

  const avgScoreColor =
    loggedDays.length === 0
      ? 'text-slate-400'
      : avgScore >= 75
        ? 'text-emerald-600 dark:text-emerald-400'
        : avgScore >= 52
          ? 'text-amber-600 dark:text-amber-400'
          : 'text-rose-500';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-500/25 bg-sky-500/12 px-3 py-1 text-xs font-bold text-sky-700 dark:text-sky-300">
            <TrendingUp className="h-3.5 w-3.5" />
            Tendências · Nutrition Score & Regressão Linear
          </span>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-950 dark:text-slate-50">
            Evolução da Dieta, Score & Peso Real
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Acompanhe seu Nutrition Score médio, constância de hábitos e tendência real de peso em kg/semana.
          </p>
        </div>

        <div className="bevel-card inline-flex self-start rounded-2xl p-1">
          {([7, 30] as const).map((days) => (
            <button
              key={days}
              type="button"
              onClick={() => setRangeDays(days)}
              className={`rounded-xl px-4 py-1.5 text-xs font-bold transition ${
                rangeDays === days
                  ? 'bg-emerald-500 text-slate-950 shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-white/8'
              }`}
            >
              Últimos {days} dias
            </button>
          ))}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-5">
        <div className="bevel-card rounded-3xl p-4 sm:p-5">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
            <Award className="h-4 w-4 text-emerald-500" /> Score Médio
          </p>
          <p className={`metric-num mt-2 text-2xl font-extrabold ${avgScoreColor}`}>
            {loggedDays.length > 0 ? avgScore : '—'}
            <span className="text-xs font-semibold text-slate-400">/100</span>
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
            Qualidade + precisão
          </p>
        </div>

        <div className="bevel-card rounded-3xl p-4 sm:p-5">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
            <Flame className="h-4 w-4 text-amber-500" /> Média ({rangeDays}d)
          </p>
          <p className="metric-num mt-2 text-2xl font-extrabold text-slate-950 dark:text-slate-50">
            {avgCalories} <span className="text-xs font-semibold text-slate-400">kcal</span>
          </p>
          <p className="metric-num mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
            Meta: {dietPlan.targetCalories} kcal
          </p>
        </div>

        <div className="bevel-card rounded-3xl p-4 sm:p-5">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
            <CheckCircle2 className="h-4 w-4 text-emerald-500" /> Aderência
          </p>
          <p className="metric-num mt-2 text-2xl font-extrabold text-emerald-600 dark:text-emerald-400">
            {adherencePct}%
          </p>
          <p className="metric-num mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
            {onTargetCount} de {loggedDays.length} dia(s)
          </p>
        </div>

        <div className="bevel-card rounded-3xl p-4 sm:p-5">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
            <Calendar className="h-4 w-4 text-indigo-400" /> Sequência
          </p>
          <p className="metric-num mt-2 text-2xl font-extrabold text-slate-950 dark:text-slate-50">
            {streakDays} <span className="text-xs font-semibold text-slate-400">dia(s)</span>
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
            Constância ativa
          </p>
        </div>

        <div className="bevel-card col-span-2 rounded-3xl p-4 sm:p-5 lg:col-span-1">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
            <Activity className="h-4 w-4 text-sky-500" /> Ritmo Real
          </p>
          <p className="metric-num mt-2 text-2xl font-extrabold text-slate-950 dark:text-slate-50">
            {regression.hasEnoughData
              ? `${regression.weeklyRateKg > 0 ? '+' : ''}${regression.weeklyRateKg}`
              : '—'}{' '}
            <span className="text-xs font-semibold text-slate-400">kg/sem</span>
          </p>
          <p className="metric-num mt-0.5 text-[11px] font-semibold text-sky-600 dark:text-sky-400">
            {regression.hasEnoughData
              ? `30d: ${regression.projected30dKg} kg`
              : 'Adicione 2+ pesagens'}
          </p>
        </div>
      </div>

      {/* Calories Consumed vs Target Chart */}
      <section className="bevel-card rounded-3xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Calorias & Score por Dia ({rangeDays} dias)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Clique em qualquer barra para abrir o diário alimentar daquele dia.
            </p>
          </div>
          <div className="flex items-center gap-3 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" /> Na meta
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-full bg-amber-400" /> Abaixo
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-full bg-rose-500" /> Acima
            </span>
          </div>
        </div>

        <div className="relative mt-6 h-56 w-full pt-4">
          <div
            className="pointer-events-none absolute inset-x-0 z-10 border-t-2 border-dashed border-slate-400/50 dark:border-white/25"
            style={{ bottom: `${targetLinePct}%` }}
          >
            <span className="metric-num absolute -top-5 right-0 rounded-md bg-slate-900 px-2 py-0.5 text-[10px] font-bold text-white dark:bg-white/15">
              Meta {dietPlan.targetCalories} kcal
            </span>
          </div>

          <div className="flex h-full items-end gap-1.5 sm:gap-2">
            {dailySeries.map((day) => {
              const heightPct =
                day.calories > 0
                  ? Math.max(6, Math.min(100, Math.round((day.calories / maxCalChart) * 100)))
                  : 3;
              const barColor =
                day.calories === 0
                  ? 'bg-slate-200/70 dark:bg-white/8'
                  : day.calories > dietPlan.targetCalories * 1.12
                    ? 'bg-rose-500 hover:bg-rose-400'
                    : day.onTarget
                      ? 'bg-emerald-500 hover:bg-emerald-400'
                      : 'bg-amber-400 hover:bg-amber-300';

              return (
                <button
                  key={day.dateKey}
                  type="button"
                  onClick={() => onOpenDateInOverview(day.dateKey)}
                  title={`${day.shortLabel}: ${day.calories} kcal · Score ${day.nutritionScore}/100 (${day.mealCount} refeições)`}
                  className="group flex h-full flex-1 flex-col items-center justify-end gap-1.5"
                >
                  <div className="relative flex w-full flex-1 items-end justify-center">
                    <div
                      className={`w-full max-w-[36px] rounded-t-xl transition-all duration-300 ${barColor}`}
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>
                  <span className="metric-num text-[10px] font-semibold text-slate-400 group-hover:text-slate-900 dark:group-hover:text-white">
                    {rangeDays === 7 || Number(day.shortLabel.slice(0, 2)) % 5 === 0
                      ? day.shortLabel
                      : ''}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Weight Evolution + Linear Regression Trend Line + Macro Averages & Habits */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="bevel-card rounded-3xl p-6 lg:col-span-7">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-slate-100">
                <Scale className="h-5 w-5 text-sky-500" />
                Peso Corporal & Linha de Regressão Linear
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Ao atualizar seu peso, TMB, GET e macros são recalculados automaticamente.
              </p>
            </div>
            <div className="flex items-center gap-3 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-sky-500" /> Pesagem
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-0.5 w-4 border-t-2 border-dashed border-emerald-500" /> Tendência
              </span>
            </div>
          </div>

          <div
            className={`mt-4 rounded-2xl border p-3.5 text-xs ${
              regression.goalVerdict === 'no_caminho'
                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-900 dark:text-emerald-200'
                : regression.goalVerdict === 'atencao'
                  ? 'border-amber-500/30 bg-amber-500/10 text-amber-900 dark:text-amber-200'
                  : 'border-slate-200 bg-slate-50 text-slate-700 dark:border-white/10 dark:bg-white/5 dark:text-slate-300'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-extrabold">{regression.verdictTitle}</p>
              {regression.hasEnoughData && (
                <span className="metric-num rounded-full bg-white/80 px-2.5 py-0.5 text-[10px] font-bold text-slate-800 dark:bg-black/30 dark:text-slate-200">
                  R² = {regression.rSquared} · 30d: {regression.projected30dKg} kg
                </span>
              )}
            </div>
            <p className="mt-1 leading-relaxed opacity-90">{regression.verdictDescription}</p>
          </div>

          <form onSubmit={handleWeightSubmit} className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-12">
            <div className="sm:col-span-3">
              <label className="mb-1 block text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                Peso (kg)
              </label>
              <input
                type="number"
                step={0.1}
                min={30}
                max={250}
                required
                value={weightInput}
                onChange={(e) => setWeightInput(e.target.value)}
                className="metric-num w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-bold text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none dark:border-white/10 dark:bg-[#0B0D10] dark:text-slate-100"
              />
            </div>
            <div className="sm:col-span-4">
              <label className="mb-1 block text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                Data
              </label>
              <input
                type="date"
                value={weightDate}
                max={todayKey}
                onChange={(e) => setWeightDate(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none dark:border-white/10 dark:bg-[#0B0D10] dark:text-slate-100"
              />
            </div>
            <div className="col-span-2 sm:col-span-3">
              <label className="mb-1 block text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                Nota
              </label>
              <input
                type="text"
                value={weightNote}
                onChange={(e) => setWeightNote(e.target.value)}
                placeholder="Ex: jejum"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none dark:border-white/10 dark:bg-[#0B0D10] dark:text-slate-100"
              />
            </div>
            <div className="col-span-2 flex items-end sm:col-span-2">
              <button
                type="submit"
                className="flex w-full items-center justify-center gap-1 rounded-xl bg-emerald-500 px-3 py-2 text-xs font-extrabold text-slate-950 shadow-xs transition hover:bg-emerald-400"
              >
                <Plus className="h-4 w-4" />
                Salvar
              </button>
            </div>
          </form>

          {weightSavedMsg && (
            <p className="mt-2 text-xs font-bold text-emerald-600 dark:text-emerald-400">
              Peso registrado, regressão atualizada e dieta recalculada!
            </p>
          )}

          {weightChartData && (
            <div className="bevel-card-elevated mt-5 rounded-2xl p-4">
              <svg
                viewBox={`0 0 ${weightChartData.width} ${weightChartData.height}`}
                className="h-44 w-full overflow-visible"
              >
                {regression.hasEnoughData && weightChartData.first && weightChartData.last && (
                  <line
                    x1={weightChartData.first.x}
                    y1={weightChartData.first.yTrend}
                    x2={weightChartData.last.x}
                    y2={weightChartData.last.yTrend}
                    stroke="#10b981"
                    strokeWidth="2.8"
                    strokeDasharray="6 5"
                  />
                )}

                {weightChartData.points.length >= 2 && (
                  <polyline
                    fill="none"
                    stroke="#38bdf8"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points={weightChartData.actualPolyline}
                  />
                )}

                {weightChartData.points.map((pt) => (
                  <g key={pt.dateKey}>
                    <circle
                      cx={pt.x}
                      cy={pt.yActual}
                      r="5.5"
                      fill="#0ea5e9"
                      stroke="var(--bevel-card)"
                      strokeWidth="2"
                    />
                    <text
                      x={pt.x}
                      y={pt.yActual - 11}
                      textAnchor="middle"
                      className="fill-slate-800 text-[11px] font-bold dark:fill-slate-100"
                    >
                      {pt.actualKg}kg
                    </text>
                    <text
                      x={pt.x}
                      y={weightChartData.height - 2}
                      textAnchor="middle"
                      className="fill-slate-400 text-[10px]"
                    >
                      {pt.dateKey.slice(8, 10)}/{pt.dateKey.slice(5, 7)}
                    </text>
                  </g>
                ))}
              </svg>
            </div>
          )}

          <div className="mt-4 max-h-44 space-y-1.5 overflow-y-auto pr-1">
            {[...sortedWeights].reverse().map((w) => (
              <div
                key={w.dateKey}
                className="bevel-card-elevated flex items-center justify-between rounded-xl px-3 py-2 text-xs"
              >
                <div className="flex items-center gap-3">
                  <span className="metric-num font-bold text-slate-900 dark:text-slate-100">
                    {w.weightKg} kg
                  </span>
                  <span className="metric-num text-slate-500 dark:text-slate-400">{w.dateKey}</span>
                  {w.note && (
                    <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-medium text-slate-500 dark:bg-white/8 dark:text-slate-300">
                      {w.note}
                    </span>
                  )}
                </div>
                {sortedWeights.length > 1 && (
                  <button
                    type="button"
                    onClick={() => onRemoveWeight(w.dateKey)}
                    className="rounded-lg p-1 text-slate-400 hover:bg-rose-500/15 hover:text-rose-500"
                    aria-label="Remover pesagem"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* Macro Averages, Habits Consistency & Recent Diary History */}
        <section className="bevel-card flex flex-col justify-between space-y-6 rounded-3xl p-6 lg:col-span-5">
          <div>
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-slate-100">
              <Utensils className="h-5 w-5 text-amber-500" />
              Média de Macros ({rangeDays} dias)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Comparação da sua média diária consumida contra as metas da dieta.
            </p>

            <div className="mt-5 space-y-4">
              {macroAvgCards.map((m) => {
                const pct = m.target > 0 ? Math.min(100, Math.round((m.avg / m.target) * 100)) : 0;
                return (
                  <div key={m.label} className="space-y-1.5">
                    <div className="flex items-baseline justify-between text-xs">
                      <span className="font-bold text-slate-700 dark:text-slate-200">{m.label}</span>
                      <span className="metric-num text-slate-500 dark:text-slate-400">
                        <strong className={m.text}>{m.avg}g</strong> / {m.target}g ({pct}%)
                      </span>
                    </div>
                    <div className={`h-2.5 w-full overflow-hidden rounded-full ${m.track}`}>
                      <div
                        className={`h-full rounded-full ${m.bar} transition-all duration-500`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Habits & Hydration Summary */}
          <div className="bevel-card-elevated rounded-2xl p-4">
            <h3 className="flex items-center gap-1.5 text-xs font-extrabold text-slate-900 dark:text-slate-100">
              <Sparkles className="h-3.5 w-3.5 text-emerald-500" />
              Consistência de Hábitos ({rangeDays}d)
            </h3>
            <div className="mt-3 grid grid-cols-2 gap-2.5">
              <div className="rounded-xl bg-white/80 p-2.5 dark:bg-white/5">
                <p className="flex items-center gap-1 text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                  <Droplets className="h-3 w-3 text-sky-500" /> Meta de água
                </p>
                <p className="metric-num mt-1 text-base font-extrabold text-slate-900 dark:text-slate-50">
                  {waterDaysMet}/{rangeDays} <span className="text-[10px] font-medium text-slate-400">dias</span>
                </p>
              </div>
              <div className="rounded-xl bg-white/80 p-2.5 dark:bg-white/5">
                <p className="flex items-center gap-1 text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                  <CheckCircle2 className="h-3 w-3 text-emerald-500" /> Check-ins
                </p>
                <p className="metric-num mt-1 text-base font-extrabold text-slate-900 dark:text-slate-50">
                  {totalHabitChecks}{' '}
                  <span className="text-[10px] font-medium text-slate-400">concluídos</span>
                </p>
              </div>
            </div>
          </div>

          <div className="border-t border-slate-200/70 pt-4 dark:border-white/8">
            <p className="text-xs font-bold text-slate-700 dark:text-slate-200">
              Dias recentes com diário
            </p>
            {loggedDays.length === 0 ? (
              <p className="mt-2 text-xs text-slate-400">
                Registre refeições para ver o histórico de dias aqui.
              </p>
            ) : (
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {[...loggedDays]
                  .reverse()
                  .slice(0, 8)
                  .map((d) => (
                    <button
                      key={d.dateKey}
                      type="button"
                      onClick={() => onOpenDateInOverview(d.dateKey)}
                      className="bevel-card-elevated metric-num inline-flex items-center gap-1 rounded-xl px-2.5 py-1 text-[11px] font-semibold text-slate-700 transition hover:border-emerald-500/40 hover:text-emerald-600 dark:text-slate-200 dark:hover:text-emerald-400"
                    >
                      {d.shortLabel} · {d.nutritionScore}pts ({d.calories} kcal)
                      <ArrowRight className="h-3 w-3" />
                    </button>
                  ))}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
