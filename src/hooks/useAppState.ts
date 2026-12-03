import { useEffect, useMemo, useState } from 'react';
import { z } from 'zod';
import { calculateDietPlan } from '../engine/nutritionEngine';
import { generateTrainingPlan } from '../engine/trainingEngine';
import {
  SmartFoodRecommendation,
  buildDailyBudgetGuidance,
} from '../engine/dietRecommendationEngine';
import {
  AiProviderConfig,
  AppBackupPayload,
  ExerciseSetLog,
  FavoriteMeal,
  HomeWidgetConfig,
  HomeWidgetId,
  MealLog,
  MealType,
  UserProfile,
  WeightEntry,
  WorkoutLoadsMap,
} from '../types';
import {
  aiProviderConfigSchema,
  appBackupPayloadSchema,
  favoriteMealSchema,
  homeWidgetConfigSchema,
  mealLogSchema,
  safeParseStorage,
  userProfileSchema,
  waterMapSchema,
  weightEntrySchema,
  workoutLoadsMapSchema,
} from '../schemas/appSchemas';
import { evaluateAlignment } from '../services/geminiFoodAnalyzer';

const STORAGE_KEYS = {
  profile: 'dieta_calculada_profile_v1',
  meals: 'dieta_calculada_meals_v1',
  favorites: 'dieta_calculada_favorites_v2',
  weightHistory: 'dieta_calculada_weights_v2',
  workoutLoads: 'dieta_calculada_workout_loads_v2',
  completedWorkouts: 'dieta_calculada_workouts_v1',
  waterCups: 'dieta_calculada_water_v1',
  apiKey: 'dieta_calculada_gemini_key_v1',
  aiConfig: 'dieta_calculada_ai_config_v3',
  homeLayout: 'dieta_calculada_home_layout_v3',
  isTrainingDay: 'dieta_calculada_is_training_day_v1',
};

const DEFAULT_PROFILE: UserProfile = {
  name: 'Vitor',
  sex: 'male',
  age: 26,
  weightKg: 78,
  heightCm: 178,
  activityLevel: 'moderate',
  goal: 'recomp',
  trainingDaysPerWeek: 4,
  experienceLevel: 'intermediate',
  workoutLocation: 'gym',
};

export const DEFAULT_HOME_LAYOUT: HomeWidgetConfig[] = [
  { id: 'calories_macros', visible: true },
  { id: 'diary', visible: true },
  { id: 'smart_budget', visible: true },
  { id: 'favorites', visible: true },
  { id: 'hydration', visible: true },
  { id: 'weight_meta', visible: false },
  { id: 'training_rec', visible: false },
];

const DEFAULT_AI_CONFIG: AiProviderConfig = {
  provider: 'gemini',
  geminiKey: '',
  openaiKey: '',
  openaiModel: 'gpt-4o-mini',
  claudeKey: '',
  claudeModel: 'claude-sonnet-4-20250514',
  localBaseUrl: 'http://localhost:11434/v1',
  localModel: 'llama3.2',
};

export function formatDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getTodayKey(): string {
  return formatDateKey(new Date());
}

export function shiftDateKey(dateKey: string, deltaDays: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  dt.setDate(dt.getDate() + deltaDays);
  return formatDateKey(dt);
}

export function formatDateFriendly(dateKey: string): string {
  const today = getTodayKey();
  if (dateKey === today) return 'Hoje';
  if (dateKey === shiftDateKey(today, -1)) return 'Ontem';
  if (dateKey === shiftDateKey(today, 1)) return 'Amanhã';
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  return dt.toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: 'short' });
}

export function normalizeExerciseKey(name: string): string {
  return name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

function mergeHomeLayout(loaded: HomeWidgetConfig[]): HomeWidgetConfig[] {
  const map = new Map(loaded.map((w) => [w.id, w]));
  const ordered = loaded.filter((w) => DEFAULT_HOME_LAYOUT.some((d) => d.id === w.id));
  for (const def of DEFAULT_HOME_LAYOUT) {
    if (!map.has(def.id)) ordered.push(def);
  }
  return ordered;
}

export function useAppState() {
  const todayKey = getTodayKey();
  const [selectedDateKey, setSelectedDateKey] = useState<string>(todayKey);

  const [profile, setProfile] = useState<UserProfile>(() =>
    safeParseStorage(localStorage.getItem(STORAGE_KEYS.profile), userProfileSchema, DEFAULT_PROFILE)
  );

  const [meals, setMeals] = useState<MealLog[]>(() =>
    safeParseStorage(localStorage.getItem(STORAGE_KEYS.meals), z.array(mealLogSchema), [])
  );

  const [favorites, setFavorites] = useState<FavoriteMeal[]>(() =>
    safeParseStorage(localStorage.getItem(STORAGE_KEYS.favorites), z.array(favoriteMealSchema), [])
  );

  const [weightHistory, setWeightHistory] = useState<WeightEntry[]>(() => {
    const loaded = safeParseStorage(
      localStorage.getItem(STORAGE_KEYS.weightHistory),
      z.array(weightEntrySchema),
      []
    );
    if (loaded.length > 0) return loaded;
    return [{ dateKey: todayKey, weightKg: DEFAULT_PROFILE.weightKg, note: 'Peso inicial' }];
  });

  const [workoutLoads, setWorkoutLoads] = useState<WorkoutLoadsMap>(() =>
    safeParseStorage(localStorage.getItem(STORAGE_KEYS.workoutLoads), workoutLoadsMapSchema, {})
  );

  const [completedWorkouts, setCompletedWorkouts] = useState<string[]>(() =>
    safeParseStorage(localStorage.getItem(STORAGE_KEYS.completedWorkouts), z.array(z.string()), [])
  );

  const [waterMap, setWaterMap] = useState<Record<string, number>>(() =>
    safeParseStorage(localStorage.getItem(STORAGE_KEYS.waterCups), waterMapSchema, {})
  );

  const [homeLayout, setHomeLayout] = useState<HomeWidgetConfig[]>(() => {
    const loaded = safeParseStorage(
      localStorage.getItem(STORAGE_KEYS.homeLayout),
      z.array(homeWidgetConfigSchema),
      DEFAULT_HOME_LAYOUT
    );
    return mergeHomeLayout(loaded);
  });

  const [aiConfig, setAiConfig] = useState<AiProviderConfig>(() => {
    const legacyKey = localStorage.getItem(STORAGE_KEYS.apiKey) || '';
    const loaded = safeParseStorage(
      localStorage.getItem(STORAGE_KEYS.aiConfig),
      aiProviderConfigSchema,
      { ...DEFAULT_AI_CONFIG, geminiKey: legacyKey }
    );
    if (!loaded.geminiKey && legacyKey) {
      return { ...loaded, geminiKey: legacyKey };
    }
    return loaded;
  });

  const [isTrainingDay, setIsTrainingDay] = useState<boolean>(() =>
    safeParseStorage(localStorage.getItem(STORAGE_KEYS.isTrainingDay), z.boolean(), true)
  );

  const [deferredPwaPrompt, setDeferredPwaPrompt] = useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPwaPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const promptPwaInstall = async () => {
    if (!deferredPwaPrompt) return false;
    await deferredPwaPrompt.prompt();
    const { outcome } = await deferredPwaPrompt.userChoice;
    if (outcome === 'accepted') {
      setDeferredPwaPrompt(null);
      return true;
    }
    return false;
  };

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.profile, JSON.stringify(profile));
    } catch {
      // ignore
    }
  }, [profile]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.meals, JSON.stringify(meals));
    } catch {
      // ignore
    }
  }, [meals]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.favorites, JSON.stringify(favorites));
    } catch {
      // ignore
    }
  }, [favorites]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.weightHistory, JSON.stringify(weightHistory));
    } catch {
      // ignore
    }
  }, [weightHistory]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.workoutLoads, JSON.stringify(workoutLoads));
    } catch {
      // ignore
    }
  }, [workoutLoads]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.completedWorkouts, JSON.stringify(completedWorkouts));
    } catch {
      // ignore
    }
  }, [completedWorkouts]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.waterCups, JSON.stringify(waterMap));
    } catch {
      // ignore
    }
  }, [waterMap]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.homeLayout, JSON.stringify(homeLayout));
    } catch {
      // ignore
    }
  }, [homeLayout]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.aiConfig, JSON.stringify(aiConfig));
      if (aiConfig.geminiKey.trim()) {
        localStorage.setItem(STORAGE_KEYS.apiKey, aiConfig.geminiKey.trim());
      } else {
        localStorage.removeItem(STORAGE_KEYS.apiKey);
      }
    } catch {
      // ignore
    }
  }, [aiConfig]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.isTrainingDay, JSON.stringify(isTrainingDay));
    } catch {
      // ignore
    }
  }, [isTrainingDay]);

  const updateAiConfig = (patch: Partial<AiProviderConfig>) => {
    setAiConfig((prev) => ({ ...prev, ...patch }));
  };

  const apiKey = aiConfig.geminiKey;
  const hasGeminiKey = Boolean(
    aiConfig.geminiKey.trim() || (import.meta.env.VITE_GEMINI_API_KEY as string | undefined)?.trim()
  );

  const dietPlan = useMemo(() => calculateDietPlan(profile), [profile]);
  const trainingPlan = useMemo(() => generateTrainingPlan(profile, dietPlan), [profile, dietPlan]);

  const selectedDateMeals = useMemo(
    () => meals.filter((m) => m.dateKey === selectedDateKey),
    [meals, selectedDateKey]
  );

  const selectedDateTotals = useMemo(() => {
    return selectedDateMeals.reduce(
      (acc, meal) => ({
        calories: acc.calories + meal.totalCalories,
        proteinG: Number((acc.proteinG + meal.totalProteinG).toFixed(1)),
        carbsG: Number((acc.carbsG + meal.totalCarbsG).toFixed(1)),
        fatG: Number((acc.fatG + meal.totalFatG).toFixed(1)),
      }),
      { calories: 0, proteinG: 0, carbsG: 0, fatG: 0 }
    );
  }, [selectedDateMeals]);

  const activeDailyCalorieTarget = isTrainingDay
    ? dietPlan.trainingDayCalories
    : dietPlan.restDayCalories;

  const dailyGuidance = useMemo(
    () =>
      buildDailyBudgetGuidance({
        profile,
        dietPlan,
        activeCalorieTarget: activeDailyCalorieTarget,
        todayMeals: selectedDateMeals,
        allMeals: meals,
        favorites,
      }),
    [profile, dietPlan, activeDailyCalorieTarget, selectedDateMeals, meals, favorites]
  );

  const waterCupsSelectedDay = waterMap[selectedDateKey] || 0;

  const updateWaterCups = (delta: number) => {
    setWaterMap((prev) => ({
      ...prev,
      [selectedDateKey]: Math.max(0, Math.min(24, (prev[selectedDateKey] || 0) + delta)),
    }));
  };

  // Modular Home Layout Controls
  const toggleHomeWidget = (id: HomeWidgetId) => {
    setHomeLayout((prev) =>
      prev.map((w) => (w.id === id ? { ...w, visible: !w.visible } : w))
    );
  };

  const moveHomeWidget = (id: HomeWidgetId, direction: -1 | 1) => {
    setHomeLayout((prev) => {
      const idx = prev.findIndex((w) => w.id === id);
      if (idx < 0) return prev;
      const targetIdx = idx + direction;
      if (targetIdx < 0 || targetIdx >= prev.length) return prev;
      const copy = [...prev];
      const [item] = copy.splice(idx, 1);
      copy.splice(targetIdx, 0, item);
      return copy;
    });
  };

  const resetHomeLayout = () => setHomeLayout(DEFAULT_HOME_LAYOUT);

  const addMealLog = (
    meal: Omit<MealLog, 'id' | 'timestamp' | 'dateKey'>,
    overrideDateKey?: string
  ) => {
    const targetDate = overrideDateKey || selectedDateKey;
    const newEntry: MealLog = {
      ...meal,
      id: `meal-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
      dateKey: targetDate,
    };
    setMeals((prev) => [newEntry, ...prev]);
    return newEntry;
  };

  const removeMealLog = (id: string) => {
    setMeals((prev) => prev.filter((m) => m.id !== id));
  };

  const quickLogRecommendation = (rec: SmartFoodRecommendation, mealType: MealType = 'snack') => {
    const { alignment, feedback } = evaluateAlignment(rec.calories, rec.proteinG, {
      profile,
      diet: dietPlan,
      consumedTodayKcal: selectedDateTotals.calories,
      consumedTodayProtein: selectedDateTotals.proteinG,
    });
    return addMealLog({
      dishTitle: rec.name,
      mealType,
      items: [rec.itemPayload],
      totalCalories: rec.calories,
      totalProteinG: rec.proteinG,
      totalCarbsG: rec.carbsG,
      totalFatG: rec.fatG,
      totalFiberG: rec.itemPayload.fiberG,
      totalSodiumMg: rec.itemPayload.sodiumMg,
      totalSugarG: rec.itemPayload.sugarG,
      aiFeedback: `${feedback} (Adicionado pela recomendação inteligente do saldo.)`,
      goalAlignment: alignment,
      source: rec.fromUserHabit ? 'favorite' : 'taco',
    });
  };

  const saveFavoriteMeal = (fav: Omit<FavoriteMeal, 'id' | 'createdAt'>) => {
    const duplicate = favorites.find(
      (f) => f.title.toLowerCase() === fav.title.toLowerCase() && f.totalCalories === fav.totalCalories
    );
    if (duplicate) return duplicate;

    const entry: FavoriteMeal = {
      ...fav,
      id: `fav-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      createdAt: new Date().toISOString(),
    };
    setFavorites((prev) => [entry, ...prev]);
    return entry;
  };

  const removeFavoriteMeal = (id: string) => {
    setFavorites((prev) => prev.filter((f) => f.id !== id));
  };

  const logFavoriteMeal = (fav: FavoriteMeal) => {
    const { alignment, feedback } = evaluateAlignment(fav.totalCalories, fav.totalProteinG, {
      profile,
      diet: dietPlan,
      consumedTodayKcal: selectedDateTotals.calories,
      consumedTodayProtein: selectedDateTotals.proteinG,
    });
    return addMealLog({
      dishTitle: fav.title,
      mealType: fav.mealType,
      items: fav.items.map((it, idx) => ({ ...it, id: `fav-item-${idx}-${Date.now()}` })),
      totalCalories: fav.totalCalories,
      totalProteinG: fav.totalProteinG,
      totalCarbsG: fav.totalCarbsG,
      totalFatG: fav.totalFatG,
      aiFeedback: `${feedback} (Relançado em 1 clique dos seus Pratos Favoritos.)`,
      goalAlignment: alignment,
      source: 'favorite',
      imageUrl: fav.imageUrl,
    });
  };

  const logWeightEntry = (weightKg: number, note?: string, dateKey?: string) => {
    const cleanWeight = Number(Math.max(30, Math.min(250, weightKg)).toFixed(1));
    const targetDate = dateKey || todayKey;
    setWeightHistory((prev) => {
      const filtered = prev.filter((w) => w.dateKey !== targetDate);
      const next = [...filtered, { dateKey: targetDate, weightKg: cleanWeight, note: note?.trim() || undefined }];
      return next.sort((a, b) => a.dateKey.localeCompare(b.dateKey));
    });
    if (targetDate >= todayKey || weightHistory.length === 0) {
      setProfile((prev) => ({ ...prev, weightKg: cleanWeight }));
    }
  };

  const removeWeightEntry = (dateKey: string) => {
    setWeightHistory((prev) => prev.filter((w) => w.dateKey !== dateKey));
  };

  const saveExerciseSets = (exerciseName: string, sets: ExerciseSetLog[], dateKey?: string) => {
    const key = normalizeExerciseKey(exerciseName);
    const targetDate = dateKey || todayKey;
    const activeSets = sets.filter((s) => s.weightKg > 0 || s.reps > 0 || s.done);
    const maxWeightKg = activeSets.reduce((max, s) => Math.max(max, s.weightKg), 0);
    const totalVolumeKg = Math.round(activeSets.reduce((sum, s) => sum + s.weightKg * s.reps, 0));

    setWorkoutLoads((prev) => {
      const existing = prev[key] || [];
      const others = existing.filter((e) => e.dateKey !== targetDate);
      const updated = [
        ...others,
        { dateKey: targetDate, sets, maxWeightKg, totalVolumeKg },
      ].sort((a, b) => a.dateKey.localeCompare(b.dateKey));
      return { ...prev, [key]: updated };
    });
  };

  const toggleWorkoutDay = (dayId: string) => {
    setCompletedWorkouts((prev) =>
      prev.includes(dayId) ? prev.filter((id) => id !== dayId) : [...prev, dayId]
    );
  };

  const updateProfile = (patch: Partial<UserProfile>) => {
    setProfile((prev) => ({ ...prev, ...patch }));
  };

  const buildBackupPayload = (): AppBackupPayload => ({
    version: 2,
    exportedAt: new Date().toISOString(),
    profile,
    meals,
    favorites,
    weightHistory,
    workoutLoads,
    completedWorkouts,
    waterMap,
    isTrainingDay,
    homeLayout,
  });

  const exportBackupJson = () => {
    const payload = buildBackupPayload();
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `dieta-calculada-backup-${todayKey}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const importBackupJson = (rawJson: string): { ok: true; summary: string } | { ok: false; error: string } => {
    try {
      const parsed = JSON.parse(rawJson);
      const result = appBackupPayloadSchema.safeParse(parsed);
      if (!result.success) {
        const firstIssue = result.error.issues[0];
        return {
          ok: false,
          error: `Arquivo JSON inválido (${firstIssue?.path.join('.') || 'schema'}): ${firstIssue?.message || 'formato incompatível'}.`,
        };
      }
      const data = result.data;
      setProfile(data.profile);
      setMeals(data.meals);
      setFavorites(data.favorites);
      setWeightHistory(data.weightHistory);
      setWorkoutLoads(data.workoutLoads || {});
      setCompletedWorkouts(data.completedWorkouts || []);
      setWaterMap(data.waterMap);
      setIsTrainingDay(data.isTrainingDay);
      if (data.homeLayout) {
        setHomeLayout(mergeHomeLayout(data.homeLayout));
      }
      return {
        ok: true,
        summary: `Restaurado com sucesso: ${data.meals.length} refeições, ${data.favorites.length} favoritos e ${data.weightHistory.length} registros de peso.`,
      };
    } catch {
      return { ok: false, error: 'Não foi possível ler o arquivo. Certifique-se de que é um JSON válido.' };
    }
  };

  return {
    todayKey,
    selectedDateKey,
    setSelectedDateKey,
    profile,
    updateProfile,
    dietPlan,
    trainingPlan,
    dailyGuidance,
    meals,
    todayMeals: selectedDateMeals,
    todayTotals: selectedDateTotals,
    addMealLog,
    removeMealLog,
    quickLogRecommendation,
    favorites,
    saveFavoriteMeal,
    removeFavoriteMeal,
    logFavoriteMeal,
    weightHistory,
    logWeightEntry,
    removeWeightEntry,
    workoutLoads,
    saveExerciseSets,
    completedWorkouts,
    toggleWorkoutDay,
    waterMap,
    waterCupsToday: waterCupsSelectedDay,
    updateWaterCups,
    homeLayout,
    toggleHomeWidget,
    moveHomeWidget,
    resetHomeLayout,
    isTrainingDay,
    setIsTrainingDay,
    activeDailyCalorieTarget,
    apiKey,
    aiConfig,
    updateAiConfig,
    hasGeminiKey,
    exportBackupJson,
    importBackupJson,
    canInstallPwa: Boolean(deferredPwaPrompt),
    promptPwaInstall,
  };
}
