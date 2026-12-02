import React, { useMemo, useState } from 'react';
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
} from 'lucide-react';
import { DietPlan, MealLog, UserProfile, WeightEntry } from '../types';
import { shiftDateKey } from '../hooks/useAppState';
import { calculateWeightLinearRegression } from '../engine/statisticsEngine';

interface ProgressAnalyticsViewProps {
  profile: UserProfile;
  dietPlan: DietPlan;
  todayKey: string;
  meals: MealLog[];
  weightHistory: WeightEntry[];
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
  onLogWeight,
  onRemoveWeight,
  onOpenDateInOverview,
}) => {
  const [rangeDays, setRangeDays] = useState<7 | 30>(7);
  const [weightInput, setWeightInput] = useState<string>(String(profile.weightKg));
  const [weightDate, setWeightDate] = useState<string>(todayKey);
  const [weightNote, setWeightNote] = useState<string>('');
  const [weightSavedMsg, setWeightSavedMsg] = useState(false);

  const dailySeries = useMemo(() => {
    const byDate = new Map<
      string,
      { calories: number; proteinG: number; carbsG: number; fatG: number; count: number }
    >();
    for (const meal of meals) {
      const curr = byDate.get(meal.dateKey) || {
        calories: 0,
        proteinG: 0,
        carbsG: 0,
        fatG: 0,
        count: 0,
      };
      byDate.set(meal.dateKey, {
        calories: curr.calories + meal.totalCalories,
        proteinG: curr.proteinG + meal.totalProteinG,
        carbsG: curr.carbsG + meal.totalCarbsG,
        fatG: curr.fatG + meal.totalFatG,
        count: curr.count + 1,
      });
    }

    const list: {
      dateKey: string;
      shortLabel: string;
      calories: number;
      proteinG: number;
      carbsG: number;
      fatG: number;
      mealCount: number;
      onTarget: boolean;
    }[] = [];

    for (let i = rangeDays - 1; i >= 0; i--) {
      const dk = shiftDateKey(todayKey, -i);
      const stats = byDate.get(dk) || {
        calories: 0,
        proteinG: 0,
        carbsG: 0,
        fatG: 0,
        count: 0,
      };
      const [, m, d] = dk.split('-');
      const withinTolerance =
        stats.calories > 0 &&
        stats.calories >= dietPlan.targetCalories * 0.78 &&
        stats.calories <= dietPlan.targetCalories * 1.12;
      list.push({
        dateKey: dk,
        shortLabel: `${d}/${m}`,
        calories: Math.round(stats.calories),
        proteinG: Math.round(stats.proteinG),
        carbsG: Math.round(stats.carbsG),
        fatG: Math.round(stats.fatG),
        mealCount: stats.count,
        onTarget: withinTolerance,
      });
    }
    return list;
  }, [meals, rangeDays, todayKey, dietPlan.targetCalories]);

  const loggedDays = dailySeries.filter((d) => d.calories > 0);
  const avgCalories =
    loggedDays.length > 0
      ? Math.round(loggedDays.reduce((acc, d) => acc + d.calories, 0) / loggedDays.length)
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

  // Real OLS Linear Regression over Weight History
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

  // Combined SVG Data for Actual Weight + Linear Regression Trend Line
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
      track: 'bg-emerald-100',
      text: 'text-emerald-700',
    },
    {
      label: 'Carboidrato médio',
      avg: avgCarbs,
      target: dietPlan.carbsG,
      bar: 'bg-amber-500',
      track: 'bg-amber-100',
      text: 'text-amber-700',
    },
    {
      label: 'Gordura média',
      avg: avgFat,
      target: dietPlan.fatG,
      bar: 'bg-violet-500',
      track: 'bg-violet-100',
      text: 'text-violet-700',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-100 px-3 py-1 text-xs font-bold text-sky-800">
            <TrendingUp className="h-3.5 w-3.5" />
            Estatísticas com Regressão Linear & Histórico
          </span>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900">
            Evolução da Dieta, Peso & Tendência Real
          </h1>
          <p className="text-sm text-slate-500">
            A linha de <strong>regressão linear</strong> ignora oscilações de retenção hídrica de um único dia e mostra seu ritmo real em kg/semana.
          </p>
        </div>

        <div className="inline-flex self-start rounded-2xl border border-slate-200 bg-white p-1 shadow-2xs">
          {([7, 30] as const).map((days) => (
            <button
              key={days}
              type="button"
              onClick={() => setRangeDays(days)}
              className={`rounded-xl px-4 py-1.5 text-xs font-bold transition ${
                rangeDays === days
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              Últimos {days} dias
            </button>
          ))}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
            <Flame className="h-4 w-4 text-amber-500" /> Média ({rangeDays}d)
          </p>
          <p className="mt-2 text-2xl font-extrabold text-slate-900">
            {avgCalories} <span className="text-xs font-semibold text-slate-400">kcal</span>
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500">
            Meta média: {dietPlan.targetCalories} kcal
          </p>
        </div>

        <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
            <CheckCircle2 className="h-4 w-4 text-emerald-500" /> Aderência
          </p>
          <p className="mt-2 text-2xl font-extrabold text-emerald-700">{adherencePct}%</p>
          <p className="mt-0.5 text-[11px] text-slate-500">
            {onTargetCount} de {loggedDays.length} dia(s) na meta
          </p>
        </div>

        <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
            <Calendar className="h-4 w-4 text-indigo-500" /> Sequência Ativa
          </p>
          <p className="mt-2 text-2xl font-extrabold text-slate-900">
            {streakDays} <span className="text-xs font-semibold text-slate-400">dia(s)</span>
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500">Constância no diário</p>
        </div>

        <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
            <Activity className="h-4 w-4 text-sky-500" /> Ritmo Real (Tendência)
          </p>
          <p className="mt-2 text-2xl font-extrabold text-slate-900">
            {regression.hasEnoughData
              ? `${regression.weeklyRateKg > 0 ? '+' : ''}${regression.weeklyRateKg}`
              : '—'}{' '}
            <span className="text-xs font-semibold text-slate-400">kg/sem</span>
          </p>
          <p className="mt-0.5 text-[11px] font-semibold text-sky-700">
            {regression.hasEnoughData
              ? `Projeção 30d: ${regression.projected30dKg} kg`
              : 'Adicione 2+ pesagens'}
          </p>
        </div>
      </div>

      {/* Calories Consumed vs Target Chart */}
      <section className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Calorias Consumidas vs. Meta ({rangeDays} dias)
            </h2>
            <p className="text-xs text-slate-500">
              Clique em qualquer barra para abrir o diário alimentar daquele dia.
            </p>
          </div>
          <div className="flex items-center gap-3 text-[11px] font-semibold text-slate-500">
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
            className="pointer-events-none absolute inset-x-0 z-10 border-t-2 border-dashed border-slate-400/70"
            style={{ bottom: `${targetLinePct}%` }}
          >
            <span className="absolute -top-5 right-0 rounded-md bg-slate-900 px-2 py-0.5 text-[10px] font-bold text-white">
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
                  ? 'bg-slate-100'
                  : day.calories > dietPlan.targetCalories * 1.12
                    ? 'bg-rose-500 hover:bg-rose-600'
                    : day.onTarget
                      ? 'bg-emerald-500 hover:bg-emerald-600'
                      : 'bg-amber-400 hover:bg-amber-500';

              return (
                <button
                  key={day.dateKey}
                  type="button"
                  onClick={() => onOpenDateInOverview(day.dateKey)}
                  title={`${day.shortLabel}: ${day.calories} kcal (${day.mealCount} refeições)`}
                  className="group flex h-full flex-1 flex-col items-center justify-end gap-1.5"
                >
                  <div className="relative flex w-full flex-1 items-end justify-center">
                    <div
                      className={`w-full max-w-[36px] rounded-t-xl transition-all duration-300 ${barColor}`}
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>
                  <span className="text-[10px] font-semibold text-slate-400 group-hover:text-slate-900">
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

      {/* Weight Evolution + Linear Regression Trend Line + Macro Averages */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm lg:col-span-7">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
                <Scale className="h-5 w-5 text-sky-600" />
                Peso Corporal & Linha de Regressão Linear
              </h2>
              <p className="text-xs text-slate-500">
                Ao atualizar seu peso de hoje, TMB, GET e macros são recalculados automaticamente.
              </p>
            </div>
            <div className="flex items-center gap-3 text-[11px] font-semibold text-slate-500">
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-sky-600" /> Pesagem
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-0.5 w-4 border-t-2 border-dashed border-emerald-500" /> Tendência
              </span>
            </div>
          </div>

          {/* Statistical Verdict Banner */}
          <div
            className={`mt-4 rounded-2xl border p-3.5 text-xs ${
              regression.goalVerdict === 'no_caminho'
                ? 'border-emerald-200 bg-emerald-50/70 text-emerald-950'
                : regression.goalVerdict === 'atencao'
                  ? 'border-amber-200 bg-amber-50/70 text-amber-950'
                  : 'border-slate-200 bg-slate-50 text-slate-700'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-extrabold">{regression.verdictTitle}</p>
              {regression.hasEnoughData && (
                <span className="rounded-full bg-white px-2.5 py-0.5 text-[10px] font-bold text-slate-700 shadow-2xs">
                  R² = {regression.rSquared} · 30d: {regression.projected30dKg} kg
                </span>
              )}
            </div>
            <p className="mt-1 leading-relaxed opacity-90">{regression.verdictDescription}</p>
          </div>

          <form onSubmit={handleWeightSubmit} className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-12">
            <div className="sm:col-span-3">
              <label className="mb-1 block text-[11px] font-semibold text-slate-500">Peso (kg)</label>
              <input
                type="number"
                step={0.1}
                min={30}
                max={250}
                required
                value={weightInput}
                onChange={(e) => setWeightInput(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-bold text-slate-900 focus:border-sky-500 focus:bg-white focus:outline-none"
              />
            </div>
            <div className="sm:col-span-4">
              <label className="mb-1 block text-[11px] font-semibold text-slate-500">Data</label>
              <input
                type="date"
                value={weightDate}
                max={todayKey}
                onChange={(e) => setWeightDate(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-900 focus:border-sky-500 focus:bg-white focus:outline-none"
              />
            </div>
            <div className="col-span-2 sm:col-span-3">
              <label className="mb-1 block text-[11px] font-semibold text-slate-500">Nota</label>
              <input
                type="text"
                value={weightNote}
                onChange={(e) => setWeightNote(e.target.value)}
                placeholder="Ex: jejum"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-sky-500 focus:bg-white focus:outline-none"
              />
            </div>
            <div className="col-span-2 flex items-end sm:col-span-2">
              <button
                type="submit"
                className="flex w-full items-center justify-center gap-1 rounded-xl bg-sky-600 px-3 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-sky-700"
              >
                <Plus className="h-4 w-4" />
                Salvar
              </button>
            </div>
          </form>

          {weightSavedMsg && (
            <p className="mt-2 text-xs font-bold text-emerald-700">
              Peso registrado, regressão atualizada e dieta recalculada!
            </p>
          )}

          {weightChartData && (
            <div className="mt-5 rounded-2xl border border-slate-100 bg-slate-50/70 p-4">
              <svg
                viewBox={`0 0 ${weightChartData.width} ${weightChartData.height}`}
                className="h-44 w-full overflow-visible"
              >
                {/* Linear Regression Trend Line */}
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

                {/* Actual Weight Polyline */}
                {weightChartData.points.length >= 2 && (
                  <polyline
                    fill="none"
                    stroke="#0284c7"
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
                      fill="#0284c7"
                      stroke="#fff"
                      strokeWidth="2"
                    />
                    <text
                      x={pt.x}
                      y={pt.yActual - 11}
                      textAnchor="middle"
                      className="fill-slate-800 text-[11px] font-bold"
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
                className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/60 px-3 py-2 text-xs"
              >
                <div className="flex items-center gap-3">
                  <span className="font-bold text-slate-900">{w.weightKg} kg</span>
                  <span className="text-slate-500">{w.dateKey}</span>
                  {w.note && (
                    <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-medium text-slate-500">
                      {w.note}
                    </span>
                  )}
                </div>
                {sortedWeights.length > 1 && (
                  <button
                    type="button"
                    onClick={() => onRemoveWeight(w.dateKey)}
                    className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    aria-label="Remover pesagem"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* Macro Averages & Recent Diary History */}
        <section className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm lg:col-span-5">
          <div>
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
              <Utensils className="h-5 w-5 text-amber-500" />
              Média de Macros ({rangeDays} dias)
            </h2>
            <p className="text-xs text-slate-500">
              Comparação da sua média diária consumida contra as metas da dieta.
            </p>
          </div>

          <div className="mt-5 space-y-4">
            {macroAvgCards.map((m) => {
              const pct = m.target > 0 ? Math.min(100, Math.round((m.avg / m.target) * 100)) : 0;
              return (
                <div key={m.label} className="space-y-1.5">
                  <div className="flex items-baseline justify-between text-xs">
                    <span className="font-bold text-slate-700">{m.label}</span>
                    <span className="text-slate-500">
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

          <div className="mt-6 border-t border-slate-100 pt-4">
            <p className="text-xs font-bold text-slate-700">Dias recentes com diário</p>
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
                      className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:border-emerald-400 hover:bg-emerald-50"
                    >
                      {d.shortLabel} ({d.calories} kcal)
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
