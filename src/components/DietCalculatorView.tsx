import React from 'react';
import {
  Utensils,
  Flame,
  Droplets,
  Wheat,
  Activity,
  Dumbbell,
  ArrowRight,
  Check,
  Clock,
  Zap,
} from 'lucide-react';
import { ActivityLevel, DietPlan, GoalType, UserProfile } from '../types';
import { ACTIVITY_META, GOAL_META } from '../engine/nutritionEngine';

interface DietCalculatorViewProps {
  profile: UserProfile;
  onUpdateProfile: (patch: Partial<UserProfile>) => void;
  dietPlan: DietPlan;
  onNavigateToTraining: () => void;
  onNavigateToScanner: () => void;
}

export const DietCalculatorView: React.FC<DietCalculatorViewProps> = ({
  profile,
  onUpdateProfile,
  dietPlan,
  onNavigateToTraining,
  onNavigateToScanner,
}) => {
  const goalInfo = GOAL_META[profile.goal];
  const [ageDraft, setAgeDraft] = React.useState(String(profile.age));
  const [weightDraft, setWeightDraft] = React.useState(String(profile.weightKg));
  const [heightDraft, setHeightDraft] = React.useState(String(profile.heightCm));

  React.useEffect(() => {
    setAgeDraft(String(profile.age));
  }, [profile.age]);

  React.useEffect(() => {
    setWeightDraft(String(profile.weightKg));
  }, [profile.weightKg]);

  React.useEffect(() => {
    setHeightDraft(String(profile.heightCm));
  }, [profile.heightCm]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800">
            <Utensils className="h-3.5 w-3.5" />
            Vertente 2 · Cálculo Nutricional
          </span>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900">
            Sua Dieta Calculada por Objetivo
          </h1>
          <p className="text-sm text-slate-500">
            Ajuste seus dados corporais e objetivo abaixo — os macros, calorias de treino/descanso e seu plano de treino atualizam juntos em tempo real.
          </p>
        </div>

        <button
          onClick={onNavigateToTraining}
          className="inline-flex items-center gap-2 self-start rounded-2xl border border-indigo-200 bg-indigo-50 px-4 py-2.5 text-xs font-bold text-indigo-800 transition hover:bg-indigo-100"
        >
          <Dumbbell className="h-4 w-4" />
          Ver Treino Sincronizado
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Goal Selector Cards */}
      <section className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm">
        <h2 className="text-sm font-bold text-slate-900">1. Escolha seu Objetivo Principal</h2>
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {(Object.keys(GOAL_META) as GoalType[]).map((goalKey) => {
            const meta = GOAL_META[goalKey];
            const selected = profile.goal === goalKey;
            return (
              <button
                key={goalKey}
                type="button"
                onClick={() => onUpdateProfile({ goal: goalKey })}
                className={`relative flex flex-col justify-between rounded-2xl border p-4 text-left transition ${
                  selected
                    ? 'border-slate-900 bg-slate-900 text-white shadow-md'
                    : 'border-slate-200 bg-slate-50/70 text-slate-800 hover:border-slate-300 hover:bg-white'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold">{meta.shortLabel}</span>
                  {selected && (
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-400 text-slate-950">
                      <Check className="h-3 w-3 stroke-[3]" />
                    </span>
                  )}
                </div>
                <p
                  className={`mt-2 text-[11px] leading-relaxed ${
                    selected ? 'text-slate-300' : 'text-slate-500'
                  }`}
                >
                  {meta.tagline}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Main Split: Biometrics Form (Left) + Metabolic Results (Right) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Biometrics Form */}
        <div className="space-y-5 rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm lg:col-span-5">
          <h2 className="text-base font-bold text-slate-900">2. Perfil Corporal & Rotina</h2>

          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-600">Seu Nome</label>
              <input
                type="text"
                value={profile.name}
                onChange={(e) => onUpdateProfile({ name: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm font-medium text-slate-900 focus:border-amber-500 focus:bg-white focus:outline-none"
              />
            </div>

            <div className="col-span-2">
              <label className="mb-1.5 block text-xs font-semibold text-slate-600">Sexo Biológico (para TMB)</label>
              <div className="grid grid-cols-2 gap-2">
                {(['male', 'female'] as const).map((sex) => (
                  <button
                    key={sex}
                    type="button"
                    onClick={() => onUpdateProfile({ sex })}
                    className={`rounded-xl py-2.5 text-xs font-bold transition ${
                      profile.sex === sex
                        ? 'bg-slate-900 text-white shadow-xs'
                        : 'border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    {sex === 'male' ? 'Masculino' : 'Feminino'}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Idade (anos)</label>
              <input
                type="number"
                inputMode="numeric"
                min={14}
                max={95}
                value={ageDraft}
                onChange={(e) => {
                  const val = e.target.value;
                  setAgeDraft(val);
                  const n = Number(val);
                  if (Number.isFinite(n) && n >= 14 && n <= 95) {
                    onUpdateProfile({ age: Math.round(n) });
                  }
                }}
                onBlur={() => {
                  const clamped = Math.max(14, Math.min(95, Math.round(Number(ageDraft) || profile.age)));
                  setAgeDraft(String(clamped));
                  onUpdateProfile({ age: clamped });
                }}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm font-bold text-slate-900 focus:border-amber-500 focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Peso (kg)</label>
              <input
                type="number"
                inputMode="decimal"
                min={30}
                max={250}
                step={0.1}
                value={weightDraft}
                onChange={(e) => {
                  const val = e.target.value;
                  setWeightDraft(val);
                  const n = Number(val.replace(',', '.'));
                  if (Number.isFinite(n) && n >= 30 && n <= 250) {
                    onUpdateProfile({ weightKg: Number(n.toFixed(1)) });
                  }
                }}
                onBlur={() => {
                  const clamped = Number(
                    Math.max(30, Math.min(250, Number(weightDraft.replace(',', '.')) || profile.weightKg)).toFixed(1)
                  );
                  setWeightDraft(String(clamped));
                  onUpdateProfile({ weightKg: clamped });
                }}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm font-bold text-slate-900 focus:border-amber-500 focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Altura (cm)</label>
              <input
                type="number"
                inputMode="numeric"
                min={120}
                max={230}
                value={heightDraft}
                onChange={(e) => {
                  const val = e.target.value;
                  setHeightDraft(val);
                  const n = Number(val);
                  if (Number.isFinite(n) && n >= 120 && n <= 230) {
                    onUpdateProfile({ heightCm: Math.round(n) });
                  }
                }}
                onBlur={() => {
                  const clamped = Math.max(
                    120,
                    Math.min(230, Math.round(Number(heightDraft) || profile.heightCm))
                  );
                  setHeightDraft(String(clamped));
                  onUpdateProfile({ heightCm: clamped });
                }}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm font-bold text-slate-900 focus:border-amber-500 focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Treinos / semana
              </label>
              <select
                value={profile.trainingDaysPerWeek}
                onChange={(e) => onUpdateProfile({ trainingDaysPerWeek: Number(e.target.value) })}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-bold text-slate-900 focus:border-amber-500 focus:bg-white focus:outline-none"
              >
                {[3, 4, 5, 6].map((d) => (
                  <option key={d} value={d}>
                    {d}x por semana
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-600">
              Nível de Atividade Diária
            </label>
            <div className="space-y-2">
              {(Object.keys(ACTIVITY_META) as ActivityLevel[]).map((level) => {
                const info = ACTIVITY_META[level];
                const active = profile.activityLevel === level;
                return (
                  <button
                    key={level}
                    type="button"
                    onClick={() => onUpdateProfile({ activityLevel: level })}
                    className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left transition ${
                      active
                        ? 'border-amber-400 bg-amber-50/70 text-slate-900'
                        : 'border-slate-200 bg-slate-50/50 text-slate-600 hover:bg-slate-100/70'
                    }`}
                  >
                    <div>
                      <p className="text-xs font-bold text-slate-900">{info.label}</p>
                      <p className="text-[11px] text-slate-500">{info.desc}</p>
                    </div>
                    {active && <Check className="h-4 w-4 shrink-0 text-amber-600" />}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Metabolic & Macro Blueprint */}
        <div className="space-y-5 lg:col-span-7">
          {/* Strategy Hero Card */}
          <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <span className={`inline-block rounded-full border px-3 py-0.5 text-xs font-bold ${goalInfo.badgeClass}`}>
                  {dietPlan.weeklyPaceLabel}
                </span>
                <h2 className="mt-2 text-xl font-extrabold text-slate-900">
                  {dietPlan.strategyTitle}
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  {dietPlan.strategyDescription}
                </p>
              </div>
            </div>

            {/* Energy Metrics Grid */}
            <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-2xl bg-slate-50 p-3.5">
                <p className="text-[11px] font-semibold text-slate-500">TMB (Basal)</p>
                <p className="mt-1 text-lg font-extrabold text-slate-900">{dietPlan.bmr}</p>
                <p className="text-[11px] text-slate-400">kcal/dia</p>
              </div>
              <div className="rounded-2xl bg-slate-50 p-3.5">
                <p className="text-[11px] font-semibold text-slate-500">Gasto Total (GET)</p>
                <p className="mt-1 text-lg font-extrabold text-slate-900">{dietPlan.tdee}</p>
                <p className="text-[11px] text-slate-400">kcal/dia</p>
              </div>
              <div className="rounded-2xl bg-slate-900 p-3.5 text-white">
                <p className="text-[11px] font-semibold text-emerald-400">Meta Média Diária</p>
                <p className="mt-1 text-lg font-extrabold">{dietPlan.targetCalories}</p>
                <p className="text-[11px] text-slate-400">
                  {dietPlan.calorieDelta >= 0 ? `+${dietPlan.calorieDelta}` : dietPlan.calorieDelta} kcal vs GET
                </p>
              </div>
              <div className="rounded-2xl bg-sky-50 p-3.5">
                <p className="flex items-center gap-1 text-[11px] font-semibold text-sky-700">
                  <Droplets className="h-3.5 w-3.5" /> Água & Fibras
                </p>
                <p className="mt-1 text-lg font-extrabold text-slate-900">
                  {dietPlan.waterLiters}L
                </p>
                <p className="text-[11px] text-sky-700/80">{dietPlan.fiberG}g fibras/dia</p>
              </div>
            </div>

            {/* Cycling Strip (Connecting Diet to Workout Days) */}
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="flex items-center justify-between rounded-2xl border border-emerald-200 bg-emerald-50/60 px-4 py-3">
                <div className="flex items-center gap-2.5">
                  <Flame className="h-5 w-5 text-emerald-600" />
                  <div>
                    <p className="text-xs font-bold text-slate-900">Dias de Treino</p>
                    <p className="text-[11px] text-slate-600">Mais energia ao redor do treino</p>
                  </div>
                </div>
                <span className="text-base font-extrabold text-emerald-800">
                  {dietPlan.trainingDayCalories} kcal
                </span>
              </div>

              <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
                <div className="flex items-center gap-2.5">
                  <Activity className="h-5 w-5 text-slate-500" />
                  <div>
                    <p className="text-xs font-bold text-slate-900">Dias de Descanso</p>
                    <p className="text-[11px] text-slate-500">Carbo reduzido, proteína mantida</p>
                  </div>
                </div>
                <span className="text-base font-extrabold text-slate-800">
                  {dietPlan.restDayCalories} kcal
                </span>
              </div>
            </div>

            {/* Macro Distribution Visual Bar */}
            <div className="mt-6">
              <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                <span>Distribuição Diária de Macronutrientes</span>
                <span className="text-slate-400">
                  P {dietPlan.macroSplitPct.protein}% · C {dietPlan.macroSplitPct.carbs}% · G{' '}
                  {dietPlan.macroSplitPct.fat}%
                </span>
              </div>
              <div className="mt-2 flex h-3.5 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="bg-emerald-500 transition-all duration-500"
                  style={{ width: `${dietPlan.macroSplitPct.protein}%` }}
                />
                <div
                  className="bg-amber-400 transition-all duration-500"
                  style={{ width: `${dietPlan.macroSplitPct.carbs}%` }}
                />
                <div
                  className="bg-violet-500 transition-all duration-500"
                  style={{ width: `${dietPlan.macroSplitPct.fat}%` }}
                />
              </div>

              <div className="mt-4 grid grid-cols-3 gap-3">
                <div className="rounded-2xl border border-emerald-100 bg-emerald-50/50 p-3.5">
                  <p className="text-xs font-bold text-emerald-800">Proteínas</p>
                  <p className="mt-1 text-2xl font-extrabold text-slate-900">
                    {dietPlan.proteinG}g
                  </p>
                  <p className="text-[11px] text-emerald-700">{dietPlan.proteinPerKg} g/kg corporal</p>
                </div>
                <div className="rounded-2xl border border-amber-100 bg-amber-50/50 p-3.5">
                  <p className="text-xs font-bold text-amber-800">Carboidratos</p>
                  <p className="mt-1 text-2xl font-extrabold text-slate-900">
                    {dietPlan.carbsG}g
                  </p>
                  <p className="text-[11px] text-amber-700">Combustível do treino</p>
                </div>
                <div className="rounded-2xl border border-violet-100 bg-violet-50/50 p-3.5">
                  <p className="text-xs font-bold text-violet-800">Gorduras Boas</p>
                  <p className="mt-1 text-2xl font-extrabold text-slate-900">{dietPlan.fatG}g</p>
                  <p className="text-[11px] text-violet-700">Saúde hormonal</p>
                </div>
              </div>
            </div>
          </div>

          {/* Suggested Meal Blueprint */}
          <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="flex items-center gap-2 text-base font-bold text-slate-900">
                  <Wheat className="h-4 w-4 text-amber-500" />
                  Modelo de Distribuição de Refeições
                </h3>
                <p className="text-xs text-slate-500">
                  Use como guia e escaneie seus pratos reais para acompanhar automaticamente.
                </p>
              </div>
              <button
                onClick={onNavigateToScanner}
                className="text-xs font-bold text-emerald-700 hover:underline"
              >
                Escanear um prato →
              </button>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {dietPlan.meals.map((meal) => (
                <div
                  key={meal.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-slate-50/60 p-4"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold text-slate-900">{meal.label}</span>
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500">
                        <Clock className="h-3 w-3" />
                        {meal.timeHint}
                      </span>
                    </div>
                    <p className="mt-1 text-xs font-extrabold text-amber-700">
                      ~{meal.calories} kcal{' '}
                      <span className="font-medium text-slate-500">
                        (P {meal.proteinG}g · C {meal.carbsG}g · G {meal.fatG}g)
                      </span>
                    </p>
                    <ul className="mt-2.5 space-y-1 text-xs text-slate-600">
                      {meal.exampleFoods.map((food) => (
                        <li key={food} className="flex items-start gap-1.5">
                          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-400" />
                          <span>{food}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <p className="mt-3 flex items-start gap-1.5 border-t border-slate-200/70 pt-2.5 text-[11px] text-slate-500">
                    <Zap className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                    <span>{meal.synergyNote}</span>
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
