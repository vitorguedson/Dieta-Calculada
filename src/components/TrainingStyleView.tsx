import React, { useState } from 'react';
import {
  Dumbbell,
  Flame,
  Clock,
  HeartPulse,
  CheckCircle2,
  Zap,
  Sparkles,
  Home,
  Building2,
  Layers,
  Info,
} from 'lucide-react';
import {
  DietPlan,
  ExperienceLevel,
  GoalType,
  TrainingPlan,
  UserProfile,
  WorkoutLocation,
} from '../types';
import { GOAL_META } from '../engine/nutritionEngine';

interface TrainingStyleViewProps {
  profile: UserProfile;
  onUpdateProfile: (patch: Partial<UserProfile>) => void;
  dietPlan: DietPlan;
  trainingPlan: TrainingPlan;
  completedWorkouts: string[];
  onToggleWorkout: (dayId: string) => void;
}

const EXPERIENCE_OPTIONS: { value: ExperienceLevel; label: string }[] = [
  { value: 'beginner', label: 'Iniciante' },
  { value: 'intermediate', label: 'Intermediário' },
  { value: 'advanced', label: 'Avançado' },
];

const LOCATION_OPTIONS: { value: WorkoutLocation; label: string; icon: React.ReactNode }[] = [
  { value: 'gym', label: 'Academia', icon: <Building2 className="h-3.5 w-3.5" /> },
  { value: 'home', label: 'Em Casa', icon: <Home className="h-3.5 w-3.5" /> },
  { value: 'hybrid', label: 'Híbrido', icon: <Layers className="h-3.5 w-3.5" /> },
];

export const TrainingStyleView: React.FC<TrainingStyleViewProps> = ({
  profile,
  onUpdateProfile,
  dietPlan,
  trainingPlan,
  completedWorkouts,
  onToggleWorkout,
}) => {
  const [selectedDayIdx, setSelectedDayIdx] = useState<number>(0);
  const activeDay = trainingPlan.days[selectedDayIdx] || trainingPlan.days[0];
  const isSelectedDone = completedWorkouts.includes(activeDay.id);

  const completedCount = trainingPlan.days.filter(
    (d) => d.type !== 'rest' && completedWorkouts.includes(d.id)
  ).length;
  const totalActiveSessions = trainingPlan.days.filter((d) => d.type !== 'rest').length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-100 px-3 py-1 text-xs font-bold text-indigo-800">
            <Dumbbell className="h-3.5 w-3.5" />
            Vertente 3 · Prescrição de Treino
          </span>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900">
            Estilo de Treino Alinhado ao Objetivo
          </h1>
          <p className="text-sm text-slate-500">
            Divisão semanal, faixa de repetições, descanso e protocolo de cardio calibrados para trabalhar em conjunto com seus{' '}
            <strong className="text-slate-700">{dietPlan.targetCalories} kcal/dia</strong>.
          </p>
        </div>

        <div className="flex items-center gap-3 self-start rounded-2xl border border-indigo-200 bg-indigo-50 px-4 py-2.5">
          <CheckCircle2 className="h-5 w-5 text-indigo-600" />
          <div>
            <p className="text-[11px] font-semibold text-indigo-700">Progresso da Semana</p>
            <p className="text-sm font-extrabold text-slate-900">
              {completedCount} de {totalActiveSessions} sessões feitas
            </p>
          </div>
        </div>
      </div>

      {/* Controls Strip: Goal, Frequency, Level, Location */}
      <section className="grid grid-cols-1 gap-4 rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm lg:grid-cols-12">
        <div className="lg:col-span-5">
          <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-slate-500">
            Objetivo (sincronizado com a dieta)
          </label>
          <div className="flex flex-wrap gap-1.5">
            {(Object.keys(GOAL_META) as GoalType[]).map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => onUpdateProfile({ goal: g })}
                className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                  profile.goal === g
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {GOAL_META[g].shortLabel}
              </button>
            ))}
          </div>
        </div>

        <div className="lg:col-span-2">
          <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-slate-500">
            Dias / Semana
          </label>
          <div className="grid grid-cols-4 gap-1.5">
            {[3, 4, 5, 6].map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => onUpdateProfile({ trainingDaysPerWeek: d })}
                className={`rounded-xl py-1.5 text-xs font-extrabold transition ${
                  profile.trainingDaysPerWeek === d
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {d}x
              </button>
            ))}
          </div>
        </div>

        <div className="lg:col-span-3">
          <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-slate-500">
            Nível
          </label>
          <div className="grid grid-cols-3 gap-1.5">
            {EXPERIENCE_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => onUpdateProfile({ experienceLevel: opt.value })}
                className={`rounded-xl px-2 py-1.5 text-xs font-bold transition ${
                  profile.experienceLevel === opt.value
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="lg:col-span-2">
          <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-slate-500">
            Local
          </label>
          <div className="grid grid-cols-3 gap-1">
            {LOCATION_OPTIONS.map((loc) => (
              <button
                key={loc.value}
                type="button"
                onClick={() => onUpdateProfile({ workoutLocation: loc.value })}
                title={loc.label}
                className={`flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[10px] font-bold transition ${
                  profile.workoutLocation === loc.value
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {loc.icon}
                <span>{loc.label}</span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Training Style Hero + Nutrition Synergy */}
      <section className="rounded-3xl bg-gradient-to-br from-indigo-950 via-slate-900 to-slate-900 p-6 text-white shadow-lg">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
          <div className="max-w-2xl space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-indigo-500/30 px-3 py-0.5 text-xs font-bold text-indigo-200">
                {trainingPlan.badge}
              </span>
              <span className="rounded-full bg-white/10 px-3 py-0.5 text-xs font-semibold text-slate-300">
                Divisão: {trainingPlan.splitName}
              </span>
            </div>
            <h2 className="text-2xl font-extrabold tracking-tight">{trainingPlan.styleName}</h2>
            <p className="text-sm leading-relaxed text-slate-300">{trainingPlan.summary}</p>
          </div>

          <div className="flex shrink-0 items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-5 py-3.5">
            <Flame className="h-7 w-7 text-amber-400" />
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                Gasto Semanal Estimado
              </p>
              <p className="text-2xl font-extrabold text-white">
                ~{trainingPlan.weeklyBurnEstimate}{' '}
                <span className="text-xs font-semibold text-amber-400">kcal</span>
              </p>
            </div>
          </div>
        </div>

        {/* Technical Training Parameters */}
        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-white/10 bg-white/5 p-3.5">
            <p className="text-[11px] font-semibold text-indigo-300">Faixa de Repetições</p>
            <p className="mt-1 text-xs font-bold text-white">{trainingPlan.repRange}</p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/5 p-3.5">
            <p className="text-[11px] font-semibold text-indigo-300">Intervalo de Descanso</p>
            <p className="mt-1 text-xs font-bold text-white">{trainingPlan.restInterval}</p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/5 p-3.5">
            <p className="text-[11px] font-semibold text-indigo-300">Intensidade Alvo</p>
            <p className="mt-1 text-xs font-bold text-white">{trainingPlan.intensityTarget}</p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/5 p-3.5">
            <p className="flex items-center gap-1 text-[11px] font-semibold text-pink-300">
              <HeartPulse className="h-3.5 w-3.5" /> Protocolo de Cardio
            </p>
            <p className="mt-1 text-xs font-bold text-white">{trainingPlan.cardioProtocol}</p>
          </div>
        </div>

        {/* Nutrition × Training Synergy Box */}
        <div className="mt-5 flex items-start gap-3 rounded-2xl border border-emerald-400/30 bg-emerald-500/10 p-4">
          <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
          <div className="text-xs leading-relaxed text-emerald-100">
            <p className="font-bold text-emerald-300">Sinergia Dieta × Treino</p>
            <p className="mt-0.5">{trainingPlan.nutritionSynergy}</p>
          </div>
        </div>
      </section>

      {/* Interactive 7-Day Schedule */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Day Selector List */}
        <div className="space-y-2 lg:col-span-4">
          {trainingPlan.days.map((day, idx) => {
            const isSelected = idx === selectedDayIdx;
            const isDone = completedWorkouts.includes(day.id);
            return (
              <button
                key={day.id}
                type="button"
                onClick={() => setSelectedDayIdx(idx)}
                className={`flex w-full items-center justify-between rounded-2xl border p-3.5 text-left transition ${
                  isSelected
                    ? 'border-indigo-600 bg-indigo-50/70 shadow-xs'
                    : 'border-slate-200/80 bg-white hover:border-slate-300'
                }`}
              >
                <div className="min-w-0 pr-2">
                  <div className="flex items-center gap-2">
                    <span
                      className={`text-[11px] font-extrabold uppercase ${
                        isSelected ? 'text-indigo-700' : 'text-slate-400'
                      }`}
                    >
                      {day.dayLabel}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        day.type === 'rest'
                          ? 'bg-slate-100 text-slate-500'
                          : day.type === 'cardio'
                            ? 'bg-pink-100 text-pink-700'
                            : day.type === 'hybrid'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-indigo-100 text-indigo-700'
                      }`}
                    >
                      {day.type === 'rest'
                        ? 'Descanso'
                        : day.type === 'cardio'
                          ? 'Cardio'
                          : day.type === 'hybrid'
                            ? 'Híbrido'
                            : 'Força'}
                    </span>
                  </div>
                  <p className="mt-1 truncate text-sm font-bold text-slate-900">{day.title}</p>
                </div>

                {day.type !== 'rest' && (
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
                      isDone ? 'bg-emerald-100 text-emerald-600' : 'bg-slate-100 text-slate-400'
                    }`}
                  >
                    <CheckCircle2 className="h-4 w-4" />
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Right: Active Day Workout Detail */}
        <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm lg:col-span-8">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
            <div>
              <span className="text-xs font-extrabold uppercase tracking-wider text-indigo-600">
                {activeDay.dayLabel}
              </span>
              <h3 className="mt-1 text-xl font-extrabold text-slate-900">{activeDay.title}</h3>
              <p className="text-xs text-slate-500">{activeDay.focus}</p>
            </div>

            {activeDay.type !== 'rest' && (
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-700">
                  <Clock className="h-3.5 w-3.5 text-slate-500" />
                  {activeDay.durationMin} min
                </span>
                <span className="inline-flex items-center gap-1 rounded-xl bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-800">
                  <Flame className="h-3.5 w-3.5 text-amber-500" />
                  ~{activeDay.estimatedKcalBurn} kcal
                </span>
              </div>
            )}
          </div>

          {/* Day Nutrition Synergy Callout */}
          <div className="mt-4 flex items-start gap-2.5 rounded-2xl bg-emerald-50/70 p-3.5 text-xs text-emerald-900">
            <Zap className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
            <div>
              <span className="font-bold">Estratégia Nutricional para {activeDay.dayLabel}: </span>
              <span>{activeDay.nutritionWindowTip}</span>
            </div>
          </div>

          {activeDay.type === 'rest' ? (
            <div className="mt-6 flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50/60 px-6 py-12 text-center">
              <HeartPulse className="h-10 w-10 text-emerald-500" />
              <h4 className="mt-3 text-base font-bold text-slate-900">
                Dia de Recuperação & Supercompensação
              </h4>
              <p className="mt-1 max-w-md text-xs leading-relaxed text-slate-600">
                É no descanso que o músculo se reconstrói. Mantenha suas{' '}
                <strong>{dietPlan.proteinG}g de proteína</strong>, bata sua meta de{' '}
                <strong>{dietPlan.waterLiters}L de água</strong> e aproveite para caminhar leve (7k–10k passos).
              </p>
            </div>
          ) : (
            <>
              <div className="mt-5 space-y-3">
                {activeDay.exercises.map((ex, index) => (
                  <div
                    key={`${activeDay.id}-${ex.name}-${index}`}
                    className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4 transition hover:border-indigo-200 hover:bg-white"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="flex items-start gap-3">
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-indigo-100 text-xs font-extrabold text-indigo-700">
                          {index + 1}
                        </span>
                        <div>
                          <h4 className="text-sm font-bold text-slate-900">{ex.name}</h4>
                          <span className="text-[11px] font-semibold text-indigo-600">
                            {ex.muscleGroup}
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 text-xs font-bold">
                        <span className="rounded-lg bg-slate-900 px-2.5 py-1 text-white">
                          {ex.sets} × {ex.reps}
                        </span>
                        <span className="rounded-lg bg-slate-200/80 px-2.5 py-1 text-slate-700">
                          Descanso: {ex.rest}
                        </span>
                      </div>
                    </div>

                    <p className="mt-2.5 flex items-start gap-1.5 text-xs text-slate-500">
                      <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                      <span>{ex.tip}</span>
                    </p>
                  </div>
                ))}
              </div>

              <div className="mt-6 flex justify-end border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => onToggleWorkout(activeDay.id)}
                  className={`inline-flex items-center gap-2 rounded-2xl px-6 py-3 text-sm font-bold shadow-sm transition ${
                    isSelectedDone
                      ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                      : 'bg-indigo-600 text-white hover:bg-indigo-700'
                  }`}
                >
                  <CheckCircle2 className="h-5 w-5" />
                  {isSelectedDone ? 'Treino Marcado como Concluído' : 'Concluir Treino deste Dia'}
                </button>
              </div>
            </>
          )}
        </div>
      </section>
    </div>
  );
};
