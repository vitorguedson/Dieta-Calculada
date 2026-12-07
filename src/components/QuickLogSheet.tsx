import React, { useEffect, useState } from 'react';
import {
  Camera,
  Image as ImageIcon,
  ScanBarcode,
  MessageSquareText,
  X,
  KeyRound,
  Droplets,
  Plus,
  Minus,
  Scale,
  Check,
  Utensils,
  Sparkles,
} from 'lucide-react';
import { DailyHabitsLog, HabitId } from '../types';
import { DAILY_HABITS_CATALOG } from '../data/habitsCatalog';
import { formatDateFriendly } from '../hooks/useAppState';
import { useModalBehavior } from '../hooks/useModalBehavior';

export type QuickLogAction = 'camera' | 'gallery' | 'taco' | 'text';

interface QuickLogSheetProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectAction: (action: QuickLogAction) => void;
  hasGeminiKey: boolean;
  onOpenGeminiSetup: () => void;
  selectedDateKey: string;
  waterCupsToday: number;
  targetWaterLiters: number;
  onUpdateWater: (delta: number) => void;
  todayHabits: DailyHabitsLog;
  onToggleHabit: (habitId: HabitId) => void;
  currentWeightKg: number;
  onLogWeight: (weightKg: number) => void;
}

export const QuickLogSheet: React.FC<QuickLogSheetProps> = ({
  isOpen,
  onClose,
  onSelectAction,
  hasGeminiKey,
  onOpenGeminiSetup,
  selectedDateKey,
  waterCupsToday,
  targetWaterLiters,
  onUpdateWater,
  todayHabits,
  onToggleHabit,
  currentWeightKg,
  onLogWeight,
}) => {
  const [section, setSection] = useState<'meal' | 'habit'>('meal');
  const [weightInput, setWeightInput] = useState(String(currentWeightKg));
  const [weightSaved, setWeightSaved] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setWeightInput(String(currentWeightKg));
      setWeightSaved(false);
    }
  }, [isOpen, currentWeightKg]);

  useModalBehavior(isOpen, onClose);

  if (!isOpen) return null;

  const targetWaterCups = Math.max(6, Math.round((targetWaterLiters * 1000) / 250));
  const waterLitersConsumed = ((waterCupsToday * 250) / 1000).toFixed(2);

  const handleSaveWeight = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = Number(weightInput.replace(',', '.'));
    if (!Number.isFinite(parsed) || parsed < 30 || parsed > 250) return;
    onLogWeight(parsed);
    setWeightSaved(true);
    setTimeout(() => setWeightSaved(false), 1800);
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/65 p-3 backdrop-blur-sm sm:items-center sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bevel-card w-full max-w-md rounded-[32px] p-5 shadow-2xl"
      >
        <div className="flex items-center justify-between px-1">
          <div>
            <h3 className="text-base font-extrabold text-slate-950 dark:text-slate-50">
              Ação Rápida
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {formatDateFriendly(selectedDateKey)} · Refeição ou Hábito
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-500 transition hover:bg-slate-200 dark:bg-white/8 dark:text-slate-300 dark:hover:bg-white/14"
            aria-label="Fechar"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Segmented Switch: Refeição vs Hábito */}
        <div className="mt-4 grid grid-cols-2 gap-1.5 rounded-2xl bg-slate-100 p-1 dark:bg-white/6">
          <button
            type="button"
            onClick={() => setSection('meal')}
            className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-extrabold transition ${
              section === 'meal'
                ? 'bg-emerald-500 text-slate-950 shadow-xs'
                : 'text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-slate-100'
            }`}
          >
            <Utensils className="h-3.5 w-3.5" />
            Refeição
          </button>
          <button
            type="button"
            onClick={() => setSection('habit')}
            className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-extrabold transition ${
              section === 'habit'
                ? 'bg-emerald-500 text-slate-950 shadow-xs'
                : 'text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-slate-100'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            Hábito
          </button>
        </div>

        {section === 'meal' ? (
          <>
            {!hasGeminiKey && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenGeminiSetup();
                }}
                className="mt-3 flex w-full items-center justify-between rounded-2xl border border-amber-500/30 bg-amber-500/12 px-3.5 py-2.5 text-left text-xs font-semibold text-amber-800 dark:text-amber-300"
              >
                <span className="inline-flex items-center gap-2">
                  <KeyRound className="h-4 w-4 shrink-0 text-amber-500" />
                  Conecte sua chave Gemini para IA real nas fotos
                </span>
                <span className="font-extrabold underline">Colar</span>
              </button>
            )}

            <div className="mt-4 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onSelectAction('camera');
                }}
                className="flex flex-col items-start justify-between rounded-[24px] bg-emerald-500 p-4 text-left text-slate-950 shadow-lg shadow-emerald-500/20 transition hover:bg-emerald-400 active:scale-[0.98]"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-950/15">
                  <Camera className="h-5 w-5" />
                </div>
                <div className="mt-5">
                  <p className="text-sm font-extrabold">Tirar Foto</p>
                  <p className="text-[11px] font-medium text-slate-900/75">Abrir câmera agora</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onSelectAction('gallery');
                }}
                className="bevel-card-elevated flex flex-col items-start justify-between rounded-[24px] p-4 text-left text-slate-950 transition hover:border-emerald-500/40 active:scale-[0.98] dark:text-slate-100"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white shadow-2xs dark:bg-white/8">
                  <ImageIcon className="h-5 w-5 text-slate-800 dark:text-slate-100" />
                </div>
                <div className="mt-5">
                  <p className="text-sm font-extrabold">Da Galeria</p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Escolher foto salva
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onSelectAction('taco');
                }}
                className="bevel-card-elevated flex flex-col items-start justify-between rounded-[24px] p-4 text-left text-slate-950 transition hover:border-emerald-500/40 active:scale-[0.98] dark:text-slate-100"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white shadow-2xs dark:bg-white/8">
                  <ScanBarcode className="h-5 w-5 text-slate-800 dark:text-slate-100" />
                </div>
                <div className="mt-5">
                  <p className="text-sm font-extrabold">TACO & Barras</p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    597 alimentos + EAN
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onSelectAction('text');
                }}
                className="bevel-card-elevated flex flex-col items-start justify-between rounded-[24px] p-4 text-left text-slate-950 transition hover:border-emerald-500/40 active:scale-[0.98] dark:text-slate-100"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white shadow-2xs dark:bg-white/8">
                  <MessageSquareText className="h-5 w-5 text-slate-800 dark:text-slate-100" />
                </div>
                <div className="mt-5">
                  <p className="text-sm font-extrabold">Descrever</p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Digitar o que comeu
                  </p>
                </div>
              </button>
            </div>
          </>
        ) : (
          <div className="mt-4 space-y-3.5">
            {/* Quick Water */}
            <div className="bevel-card-elevated flex items-center justify-between rounded-2xl p-3.5">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-sky-500/15 text-sky-500">
                  <Droplets className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs font-extrabold text-slate-950 dark:text-slate-50">
                    Água ({waterLitersConsumed}L / {targetWaterLiters}L)
                  </p>
                  <p className="metric-num text-[11px] text-slate-500 dark:text-slate-400">
                    {waterCupsToday} de {targetWaterCups} copos de 250ml
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onUpdateWater(-1)}
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 text-slate-600 dark:border-white/10 dark:text-slate-300"
                  aria-label="Remover 1 copo"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateWater(1)}
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-sky-500 text-slate-950 transition hover:bg-sky-400"
                  aria-label="Adicionar 1 copo"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* 1-Tap Habit Check-ins */}
            <div>
              <p className="mb-2 px-1 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Check-in de Hábitos (1 toque)
              </p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {DAILY_HABITS_CATALOG.map((habit) => {
                  const done = Boolean(todayHabits[habit.id]);
                  return (
                    <button
                      key={habit.id}
                      type="button"
                      onClick={() => onToggleHabit(habit.id)}
                      className={`flex items-center justify-between gap-2 rounded-2xl border p-3 text-left transition active:scale-[0.98] ${
                        done
                          ? 'border-emerald-500/40 bg-emerald-500/12 text-emerald-800 dark:text-emerald-200'
                          : 'border-slate-200/80 bg-slate-50 text-slate-800 hover:border-slate-300 dark:border-white/8 dark:bg-white/4 dark:text-slate-200 dark:hover:bg-white/8'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="truncate text-xs font-extrabold">{habit.shortLabel}</p>
                        <p className="truncate text-[10px] opacity-75">{habit.label}</p>
                      </div>
                      <span
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                          done
                            ? 'border-emerald-500 bg-emerald-500 text-slate-950'
                            : 'border-slate-300 dark:border-white/20'
                        }`}
                      >
                        {done && <Check className="h-3 w-3 stroke-[3]" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Quick Weight Entry */}
            <form
              onSubmit={handleSaveWeight}
              className="bevel-card-elevated flex items-center gap-2 rounded-2xl p-3"
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-200/70 text-slate-700 dark:bg-white/8 dark:text-slate-200">
                <Scale className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1">
                <label
                  htmlFor="quick-weight-input"
                  className="block text-[10px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400"
                >
                  Peso do dia (kg)
                </label>
                <input
                  id="quick-weight-input"
                  type="text"
                  inputMode="decimal"
                  value={weightInput}
                  onChange={(e) => setWeightInput(e.target.value)}
                  className="metric-num mt-0.5 w-full bg-transparent text-sm font-extrabold text-slate-950 focus:outline-none dark:text-slate-50"
                />
              </div>
              <button
                type="submit"
                className={`rounded-xl px-3.5 py-2 text-xs font-extrabold transition ${
                  weightSaved
                    ? 'bg-emerald-500 text-slate-950'
                    : 'bg-slate-900 text-white hover:bg-slate-800 dark:bg-white/12 dark:text-white dark:hover:bg-white/20'
                }`}
              >
                {weightSaved ? 'Salvo!' : 'Salvar'}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};
