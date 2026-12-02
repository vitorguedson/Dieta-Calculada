import React, { useState } from 'react';
import {
  Dumbbell,
  Flame,
  HeartPulse,
  Zap,
  Sparkles,
  Utensils,
  Copy,
  Check,
  Link2,
  ArrowRight,
  Clock,
} from 'lucide-react';
import {
  DietPlan,
  ExperienceLevel,
  GoalType,
  TrainingPlan,
  UserProfile,
} from '../types';
import { GOAL_META } from '../engine/nutritionEngine';

interface TrainingStyleViewProps {
  profile: UserProfile;
  onUpdateProfile: (patch: Partial<UserProfile>) => void;
  dietPlan: DietPlan;
  trainingPlan: TrainingPlan;
  onNavigateToDiet: () => void;
}

const EXPERIENCE_OPTIONS: { value: ExperienceLevel; label: string }[] = [
  { value: 'beginner', label: 'Iniciante' },
  { value: 'intermediate', label: 'Intermediário' },
  { value: 'advanced', label: 'Avançado' },
];

const DIET_TRAINING_PAIRINGS: Record<
  GoalType,
  {
    whyItMatches: string;
    preWorkoutFocus: string;
    postWorkoutFocus: string;
    avoidTip: string;
  }
> = {
  cut: {
    whyItMatches:
      'Em déficit calórico, o músculo precisa de estímulo mecânico firme (força) para não ser catabolizado, aliado a cardio moderado (Zona 2) para ampliar o gasto sem disparar a fome.',
    preWorkoutFocus: 'Carboidrato leve (banana, aveia ou pão) 60 min antes para sustentar força mesmo em déficit.',
    postWorkoutFocus: '35–45g de proteína magra logo após o treino para proteger massa muscular.',
    avoidTip: 'Evite volume exagerado de HIIT todos os dias em déficit — isso aumenta fadiga e compulsão alimentar.',
  },
  recomp: {
    whyItMatches:
      'Na recomposição, a dieta cicla calorias perto da manutenção; combinar musculação progressiva com cardio estratégico direciona energia para síntese proteica nos dias ativos e queima de gordura nos dias off.',
    preWorkoutFocus: 'Refeição balanceada com carbo complexo + proteína 90 min antes da sessão de força.',
    postWorkoutFocus: 'Concentre ~35% dos carboidratos do dia no pré e pós-treino.',
    avoidTip: 'Evite treinar sempre no mesmo peso sem progressão — a dieta de recomposição precisa de estímulo crescente.',
  },
  bulk: {
    whyItMatches:
      'O superávit limpo da sua dieta fornece glicogênio extra para suportar treinos de hipertrofia com descansos completos e aumento gradual de cargas, minimizando ganho de gordura.',
    preWorkoutFocus: 'Carboidrato generoso + boa hidratação para extrair máximo rendimento nas séries pesadas.',
    postWorkoutFocus: 'Refeição completa com proteína (35–45g) + carboidrato para acelerar recuperação.',
    avoidTip: 'Não exagere no cardio de longa duração; mantenha apenas 2x/sem leve para saúde cardíaca e apetite.',
  },
  maintain: {
    whyItMatches:
      'Com dieta normocalórica, o objetivo é sustentabilidade: força funcional consistente mantém taxa metabólica alta e composição corporal estável sem estresse excessivo.',
    preWorkoutFocus: 'Qualquer refeição leve com carboidrato e proteína 1–2h antes.',
    postWorkoutFocus: 'Mantenha a regularidade proteica distribuída nas 4 refeições do dia.',
    avoidTip: 'Evite picos extremos de volume sem ajustar calorias para cima.',
  },
  endurance: {
    whyItMatches:
      'Sua dieta prioriza carboidratos para estoque de glicogênio; o estilo híbrido combina base aeróbica (Zona 2 + intervalados) com musculação funcional de prevenção de lesões.',
    preWorkoutFocus: 'Carboidrato de fácil digestão 45–60 min antes + eletrólitos em treinos acima de 60 min.',
    postWorkoutFocus: 'Reposição rápida de carboidrato + 25–35g de proteína + água.',
    avoidTip: 'Não faça treinos longos em jejum frequente se seu foco for performance e ritmo.',
  },
};

export const TrainingStyleView: React.FC<TrainingStyleViewProps> = ({
  profile,
  onUpdateProfile,
  dietPlan,
  trainingPlan,
  onNavigateToDiet,
}) => {
  const [copiedJson, setCopiedJson] = useState(false);
  const pairing = DIET_TRAINING_PAIRINGS[profile.goal];
  const goalInfo = GOAL_META[profile.goal];

  const integrationPayload = {
    source: 'dieta-calculada',
    goal: profile.goal,
    goalLabel: goalInfo.label,
    recommendedStyle: trainingPlan.styleName,
    recommendedSplit: trainingPlan.splitName,
    weeklyFrequency: profile.trainingDaysPerWeek,
    experienceLevel: profile.experienceLevel,
    repRange: trainingPlan.repRange,
    restInterval: trainingPlan.restInterval,
    cardioProtocol: trainingPlan.cardioProtocol,
    estimatedWeeklyBurnKcal: trainingPlan.weeklyBurnEstimate,
    dietSync: {
      targetCalories: dietPlan.targetCalories,
      trainingDayCalories: dietPlan.trainingDayCalories,
      restDayCalories: dietPlan.restDayCalories,
      proteinG: dietPlan.proteinG,
      carbsG: dietPlan.carbsG,
      fatG: dietPlan.fatG,
      waterLiters: dietPlan.waterLiters,
    },
  };

  const handleCopyPayload = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(integrationPayload, null, 2));
      setCopiedJson(true);
      setTimeout(() => setCopiedJson(false), 2500);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-100 px-3 py-1 text-xs font-bold text-indigo-800">
            <Dumbbell className="h-3.5 w-3.5" />
            Recomendação Alinhada à Dieta
          </span>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900">
            Estilo de Treino Recomendado para sua Dieta
          </h1>
          <p className="text-sm text-slate-500">
            Com base na sua dieta de <strong className="text-slate-700">{goalInfo.shortLabel}</strong> ({dietPlan.targetCalories} kcal/dia), veja qual estilo de treino potencializa seus resultados nutricionais.
          </p>
        </div>

        <button
          type="button"
          onClick={onNavigateToDiet}
          className="inline-flex items-center gap-2 self-start rounded-2xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs font-bold text-amber-800 transition hover:bg-amber-100"
        >
          <Utensils className="h-4 w-4" />
          Voltar para Dieta
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Sync Controls: Goal, Frequency, Experience */}
      <section className="grid grid-cols-1 gap-4 rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm lg:grid-cols-12">
        <div className="lg:col-span-6">
          <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-slate-500">
            Objetivo da Dieta (sincronizado)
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

        <div className="lg:col-span-3">
          <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-slate-500">
            Frequência Semanal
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
            Nível Atual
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
      </section>

      {/* Recommended Training Style Hero */}
      <section className="rounded-3xl bg-gradient-to-br from-indigo-950 via-slate-900 to-slate-900 p-6 text-white shadow-lg">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
          <div className="max-w-2xl space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-indigo-500/30 px-3 py-0.5 text-xs font-bold text-indigo-200">
                Recomendado para {goalInfo.shortLabel}
              </span>
              <span className="rounded-full bg-white/10 px-3 py-0.5 text-xs font-semibold text-slate-300">
                Divisão sugerida: {trainingPlan.splitName}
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

        {/* Key Style Guidelines */}
        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-white/10 bg-white/5 p-3.5">
            <p className="text-[11px] font-semibold text-indigo-300">Metodologia</p>
            <p className="mt-1 text-xs font-bold text-white">{trainingPlan.methodology}</p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/5 p-3.5">
            <p className="text-[11px] font-semibold text-indigo-300">Faixa de Repetições</p>
            <p className="mt-1 text-xs font-bold text-white">{trainingPlan.repRange}</p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/5 p-3.5">
            <p className="text-[11px] font-semibold text-indigo-300">Intensidade & Descanso</p>
            <p className="mt-1 text-xs font-bold text-white">
              {trainingPlan.intensityTarget} · {trainingPlan.restInterval}
            </p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/5 p-3.5">
            <p className="flex items-center gap-1 text-[11px] font-semibold text-pink-300">
              <HeartPulse className="h-3.5 w-3.5" /> Cardio Recomendado
            </p>
            <p className="mt-1 text-xs font-bold text-white">{trainingPlan.cardioProtocol}</p>
          </div>
        </div>

        {/* Nutrition × Training Synergy */}
        <div className="mt-5 flex items-start gap-3 rounded-2xl border border-emerald-400/30 bg-emerald-500/10 p-4">
          <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
          <div className="text-xs leading-relaxed text-emerald-100">
            <p className="font-bold text-emerald-300">Por que este treino casa com sua dieta?</p>
            <p className="mt-0.5">{pairing.whyItMatches}</p>
            <p className="mt-1.5 text-emerald-200/90">{trainingPlan.nutritionSynergy}</p>
          </div>
        </div>
      </section>

      {/* Diet Timing Around Workouts */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-3xl border border-emerald-200/70 bg-white p-5 shadow-sm">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-2.5 py-1 text-[11px] font-bold text-emerald-800">
            <Clock className="h-3.5 w-3.5" /> Pré-Treino
          </span>
          <h3 className="mt-3 text-sm font-extrabold text-slate-900">Combustível Antes da Sessão</h3>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{pairing.preWorkoutFocus}</p>
        </div>

        <div className="rounded-3xl border border-amber-200/70 bg-white p-5 shadow-sm">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-2.5 py-1 text-[11px] font-bold text-amber-800">
            <Zap className="h-3.5 w-3.5" /> Pós-Treino
          </span>
          <h3 className="mt-3 text-sm font-extrabold text-slate-900">Recuperação & Proteína</h3>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{pairing.postWorkoutFocus}</p>
        </div>

        <div className="rounded-3xl border border-rose-200/70 bg-white p-5 shadow-sm">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-100 px-2.5 py-1 text-[11px] font-bold text-rose-800">
            <HeartPulse className="h-3.5 w-3.5" /> Ponto de Atenção
          </span>
          <h3 className="mt-3 text-sm font-extrabold text-slate-900">O que Evitar nessa Dieta</h3>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{pairing.avoidTip}</p>
        </div>
      </section>

      {/* Lightweight Weekly Stimulus & Calorie Cycling Map */}
      <section className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Mapa Semanal: Estímulo Sugerido × Estratégia Nutricional
            </h3>
            <p className="text-xs text-slate-500">
              Visão resumida de como distribuir calorias ao longo da semana conforme o tipo de sessão recomendada.
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs font-bold">
            <span className="rounded-xl bg-emerald-50 px-3 py-1 text-emerald-800">
              Treino: {dietPlan.trainingDayCalories} kcal
            </span>
            <span className="rounded-xl bg-slate-100 px-3 py-1 text-slate-700">
              Descanso: {dietPlan.restDayCalories} kcal
            </span>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-7">
          {trainingPlan.days.map((day) => {
            const isRest = day.type === 'rest';
            return (
              <div
                key={day.id}
                className={`flex flex-col justify-between rounded-2xl border p-3.5 ${
                  isRest
                    ? 'border-slate-200 bg-slate-50/70'
                    : 'border-indigo-100 bg-indigo-50/40'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[11px] font-extrabold uppercase text-slate-500">
                      {day.dayLabel.slice(0, 3)}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        isRest
                          ? 'bg-slate-200/70 text-slate-600'
                          : day.type === 'cardio'
                            ? 'bg-pink-100 text-pink-700'
                            : day.type === 'hybrid'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-indigo-100 text-indigo-700'
                      }`}
                    >
                      {isRest
                        ? 'Off'
                        : day.type === 'cardio'
                          ? 'Cardio'
                          : day.type === 'hybrid'
                            ? 'Híbrido'
                            : 'Força'}
                    </span>
                  </div>
                  <p className="mt-2 text-xs font-bold text-slate-900">{day.title.split('—')[0].trim()}</p>
                  <p className="mt-1 text-[11px] leading-snug text-slate-500">{day.focus}</p>
                </div>

                <div className="mt-3 border-t border-slate-200/60 pt-2">
                  <p className="text-[11px] font-extrabold text-emerald-700">
                    {isRest ? `${dietPlan.restDayCalories} kcal` : `${dietPlan.trainingDayCalories} kcal`}
                  </p>
                  <p className="mt-0.5 text-[10px] text-slate-500">
                    {isRest ? 'Foco proteína & fibras' : `~${day.estimatedKcalBurn} kcal gasto`}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Future Integration Card (for user's separate Workout App) */}
      <section className="rounded-3xl border border-dashed border-indigo-300 bg-indigo-50/40 p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-700">
              <Link2 className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-slate-900">
                Pronto para integrar com seu App de Treino
              </h3>
              <p className="mt-0.5 max-w-2xl text-xs leading-relaxed text-slate-600">
                O <strong>Dieta Calculada</strong> mantém o foco 100% na nutrição e recomenda aqui apenas o estilo de treino compatível. Quando quiser conectar seu outro aplicativo de fichas/cargas, você já pode consumir este contrato JSON com o objetivo, estilo recomendado e metas calóricas sincronizadas.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleCopyPayload}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-2xl bg-slate-900 px-4 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-slate-800"
          >
            {copiedJson ? (
              <>
                <Check className="h-4 w-4 text-emerald-400" />
                JSON Copiado!
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" />
                Copiar JSON p/ Integração
              </>
            )}
          </button>
        </div>
      </section>
    </div>
  );
};
