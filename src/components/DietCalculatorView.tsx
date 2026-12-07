import React from 'react';
import {
  Utensils,
  Droplets,
  Wheat,
  Check,
  Clock,
  Zap,
  ShieldCheck,
  Leaf,
} from 'lucide-react';
import { ActivityLevel, DietPlan, GoalType, UserProfile } from '../types';
import { ACTIVITY_META, GOAL_META } from '../engine/nutritionEngine';

interface DietCalculatorViewProps {
  profile: UserProfile;
  onUpdateProfile: (patch: Partial<UserProfile>) => void;
  dietPlan: DietPlan;
  onNavigateToScanner: () => void;
}

export const DietCalculatorView: React.FC<DietCalculatorViewProps> = ({
  profile,
  onUpdateProfile,
  dietPlan,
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

  const maxSugarG = Math.round((dietPlan.targetCalories * 0.1) / 4);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/25 bg-emerald-500/12 px-3 py-1 text-xs font-bold text-emerald-700 dark:text-emerald-300">
            <Utensils className="h-3.5 w-3.5" />
            Metas & Plano Nutricional
          </span>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-950 dark:text-slate-50">
            Sua Dieta Calculada por Objetivo
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Ajuste seus dados corporais e objetivo abaixo — calorias, macros, fibras e o cálculo do Nutrition Score atualizam em tempo real.
          </p>
        </div>
      </div>

      {/* Goal Selector Cards */}
      <section className="bevel-card rounded-3xl p-5">
        <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
          1. Escolha seu Objetivo Principal
        </h2>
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
                    ? 'border-emerald-500 bg-emerald-500/15 text-slate-950 shadow-sm dark:text-white'
                    : 'border-slate-200 bg-slate-50/70 text-slate-800 hover:border-slate-300 dark:border-white/8 dark:bg-white/4 dark:text-slate-200 dark:hover:bg-white/8'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold">{meta.shortLabel}</span>
                  {selected && (
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500 text-slate-950">
                      <Check className="h-3 w-3 stroke-[3]" />
                    </span>
                  )}
                </div>
                <p className="mt-2 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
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
        <div className="bevel-card space-y-5 rounded-3xl p-6 lg:col-span-5">
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
            2. Perfil Corporal & Rotina
          </h2>

          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Seu Nome
              </label>
              <input
                type="text"
                value={profile.name}
                onChange={(e) => onUpdateProfile({ name: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm font-medium text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none dark:border-white/10 dark:bg-[#0B0D10] dark:text-slate-100"
              />
            </div>

            <div className="col-span-2">
              <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Sexo Biológico (para TMB)
              </label>
              <div className="grid grid-cols-2 gap-2">
                {(['male', 'female'] as const).map((sex) => (
                  <button
                    key={sex}
                    type="button"
                    onClick={() => onUpdateProfile({ sex })}
                    className={`rounded-xl py-2.5 text-xs font-bold transition ${
                      profile.sex === sex
                        ? 'bg-emerald-500 text-slate-950 shadow-xs'
                        : 'border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-white/10 dark:bg-white/4 dark:text-slate-300 dark:hover:bg-white/8'
                    }`}
                  >
                    {sex === 'male' ? 'Masculino' : 'Feminino'}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Idade (anos)
              </label>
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
                  const clamped = Math.max(
                    14,
                    Math.min(95, Math.round(Number(ageDraft) || profile.age))
                  );
                  setAgeDraft(String(clamped));
                  onUpdateProfile({ age: clamped });
                }}
                className="metric-num w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm font-bold text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none dark:border-white/10 dark:bg-[#0B0D10] dark:text-slate-100"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Peso (kg)
              </label>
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
                    Math.max(
                      30,
                      Math.min(250, Number(weightDraft.replace(',', '.')) || profile.weightKg)
                    ).toFixed(1)
                  );
                  setWeightDraft(String(clamped));
                  onUpdateProfile({ weightKg: clamped });
                }}
                className="metric-num w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm font-bold text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none dark:border-white/10 dark:bg-[#0B0D10] dark:text-slate-100"
              />
            </div>

            <div className="col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Altura (cm)
              </label>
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
                className="metric-num w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm font-bold text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none dark:border-white/10 dark:bg-[#0B0D10] dark:text-slate-100"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">
              Nível de Atividade Diária (para GET)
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
                        ? 'border-emerald-500/45 bg-emerald-500/12 text-slate-900 dark:text-slate-50'
                        : 'border-slate-200 bg-slate-50/50 text-slate-600 hover:bg-slate-100/70 dark:border-white/8 dark:bg-white/4 dark:text-slate-300 dark:hover:bg-white/8'
                    }`}
                  >
                    <div>
                      <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                        {info.label}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">{info.desc}</p>
                    </div>
                    {active && <Check className="h-4 w-4 shrink-0 text-emerald-500" />}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Metabolic & Macro Blueprint */}
        <div className="space-y-5 lg:col-span-7">
          {/* Strategy Hero Card */}
          <div className="bevel-card rounded-3xl p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <span className="inline-block rounded-full border border-emerald-500/30 bg-emerald-500/12 px-3 py-0.5 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                  {goalInfo.shortLabel} · {dietPlan.weeklyPaceLabel}
                </span>
                <h2 className="mt-2 text-xl font-extrabold text-slate-950 dark:text-slate-50">
                  {dietPlan.strategyTitle}
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  {dietPlan.strategyDescription}
                </p>
              </div>
            </div>

            {/* Energy Metrics Grid */}
            <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="bevel-card-elevated rounded-2xl p-3.5">
                <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  TMB (Basal)
                </p>
                <p className="metric-num mt-1 text-lg font-extrabold text-slate-900 dark:text-slate-50">
                  {dietPlan.bmr}
                </p>
                <p className="text-[11px] text-slate-400">kcal/dia</p>
              </div>
              <div className="bevel-card-elevated rounded-2xl p-3.5">
                <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  Gasto Total (GET)
                </p>
                <p className="metric-num mt-1 text-lg font-extrabold text-slate-900 dark:text-slate-50">
                  {dietPlan.tdee}
                </p>
                <p className="text-[11px] text-slate-400">kcal/dia</p>
              </div>
              <div className="rounded-2xl border border-emerald-500/35 bg-emerald-500/15 p-3.5">
                <p className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                  Meta Diária
                </p>
                <p className="metric-num mt-1 text-lg font-extrabold text-slate-950 dark:text-white">
                  {dietPlan.targetCalories}
                </p>
                <p className="metric-num text-[11px] text-emerald-700/80 dark:text-emerald-300/80">
                  {dietPlan.calorieDelta >= 0 ? `+${dietPlan.calorieDelta}` : dietPlan.calorieDelta}{' '}
                  kcal vs GET
                </p>
              </div>
              <div className="rounded-2xl border border-sky-500/25 bg-sky-500/10 p-3.5">
                <p className="flex items-center gap-1 text-[11px] font-semibold text-sky-700 dark:text-sky-300">
                  <Droplets className="h-3.5 w-3.5" /> Água & Fibras
                </p>
                <p className="metric-num mt-1 text-lg font-extrabold text-slate-900 dark:text-slate-50">
                  {dietPlan.waterLiters}L
                </p>
                <p className="metric-num text-[11px] text-sky-700/80 dark:text-sky-300/80">
                  {dietPlan.fiberG}g fibras/dia
                </p>
              </div>
            </div>

            {/* Quality Benchmarks for Nutrition Score */}
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="bevel-card-elevated flex items-center justify-between rounded-2xl px-4 py-3">
                <div className="flex items-center gap-2.5">
                  <Leaf className="h-5 w-5 text-emerald-500" />
                  <div>
                    <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                      Qualidade TACO / NOVA
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Meta para nota máxima no Score
                    </p>
                  </div>
                </div>
                <span className="metric-num text-sm font-extrabold text-emerald-600 dark:text-emerald-400">
                  ≥ 80% natural
                </span>
              </div>

              <div className="bevel-card-elevated flex items-center justify-between rounded-2xl px-4 py-3">
                <div className="flex items-center gap-2.5">
                  <ShieldCheck className="h-5 w-5 text-sky-500" />
                  <div>
                    <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                      Limites OMS
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Sódio & açúcares livres
                    </p>
                  </div>
                </div>
                <span className="metric-num text-xs font-extrabold text-slate-700 dark:text-slate-200">
                  &lt;2g Na · &lt;{maxSugarG}g aç.
                </span>
              </div>
            </div>

            {/* Macro Distribution Visual Bar */}
            <div className="mt-6">
              <div className="flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-200">
                <span>Distribuição Diária de Macronutrientes</span>
                <span className="metric-num text-slate-500 dark:text-slate-400">
                  P {dietPlan.macroSplitPct.protein}% · C {dietPlan.macroSplitPct.carbs}% · G{' '}
                  {dietPlan.macroSplitPct.fat}%
                </span>
              </div>
              <div className="mt-2 flex h-3 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-white/10">
                <div
                  className="bg-emerald-500 transition-all duration-500"
                  style={{ width: `${dietPlan.macroSplitPct.protein}%` }}
                />
                <div
                  className="bg-amber-400 transition-all duration-500"
                  style={{ width: `${dietPlan.macroSplitPct.carbs}%` }}
                />
                <div
                  className="bg-sky-500 transition-all duration-500"
                  style={{ width: `${dietPlan.macroSplitPct.fat}%` }}
                />
              </div>

              <div className="mt-4 grid grid-cols-3 gap-3">
                <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/10 p-3.5">
                  <p className="text-xs font-bold text-emerald-700 dark:text-emerald-300">
                    Proteínas
                  </p>
                  <p className="metric-num mt-1 text-2xl font-extrabold text-slate-950 dark:text-white">
                    {dietPlan.proteinG}g
                  </p>
                  <p className="metric-num text-[11px] text-emerald-700/80 dark:text-emerald-300/80">
                    {dietPlan.proteinPerKg} g/kg corporal
                  </p>
                </div>
                <div className="rounded-2xl border border-amber-500/20 bg-amber-500/10 p-3.5">
                  <p className="text-xs font-bold text-amber-700 dark:text-amber-300">
                    Carboidratos
                  </p>
                  <p className="metric-num mt-1 text-2xl font-extrabold text-slate-950 dark:text-white">
                    {dietPlan.carbsG}g
                  </p>
                  <p className="text-[11px] text-amber-700/80 dark:text-amber-300/80">
                    Energia do dia
                  </p>
                </div>
                <div className="rounded-2xl border border-sky-500/20 bg-sky-500/10 p-3.5">
                  <p className="text-xs font-bold text-sky-700 dark:text-sky-300">Gorduras Boas</p>
                  <p className="metric-num mt-1 text-2xl font-extrabold text-slate-950 dark:text-white">
                    {dietPlan.fatG}g
                  </p>
                  <p className="text-[11px] text-sky-700/80 dark:text-sky-300/80">
                    Saúde hormonal
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Suggested Meal Blueprint */}
          <div className="bevel-card rounded-3xl p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-slate-100">
                  <Wheat className="h-4 w-4 text-amber-500" />
                  Modelo de Distribuição de Refeições
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Use como guia e escaneie seus pratos reais para acompanhar automaticamente.
                </p>
              </div>
              <button
                type="button"
                onClick={onNavigateToScanner}
                className="text-xs font-bold text-emerald-600 hover:underline dark:text-emerald-400"
              >
                Abrir Nutrição →
              </button>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {dietPlan.meals.map((meal) => (
                <div
                  key={meal.id}
                  className="bevel-card-elevated flex flex-col justify-between rounded-2xl p-4"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
                        {meal.label}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                        <Clock className="h-3 w-3" />
                        {meal.timeHint}
                      </span>
                    </div>
                    <p className="metric-num mt-1 text-xs font-extrabold text-emerald-600 dark:text-emerald-400">
                      ~{meal.calories} kcal{' '}
                      <span className="font-medium text-slate-500 dark:text-slate-400">
                        (P {meal.proteinG}g · C {meal.carbsG}g · G {meal.fatG}g)
                      </span>
                    </p>
                    <ul className="mt-2.5 space-y-1 text-xs text-slate-600 dark:text-slate-300">
                      {meal.exampleFoods.map((food) => (
                        <li key={food} className="flex items-start gap-1.5">
                          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
                          <span>{food}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <p className="mt-3 flex items-start gap-1.5 border-t border-slate-200/70 pt-2.5 text-[11px] text-slate-500 dark:border-white/8 dark:text-slate-400">
                    <Zap className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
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
