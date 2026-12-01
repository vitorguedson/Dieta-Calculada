import { useEffect, useMemo, useState } from 'react';
import { calculateDietPlan } from '../engine/nutritionEngine';
import { generateTrainingPlan } from '../engine/trainingEngine';
import { MealLog, UserProfile } from '../types';

const STORAGE_KEYS = {
  profile: 'dieta_calculada_profile_v1',
  meals: 'dieta_calculada_meals_v1',
  completedWorkouts: 'dieta_calculada_workouts_v1',
  waterCups: 'dieta_calculada_water_v1',
  apiKey: 'dieta_calculada_gemini_key_v1',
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

export function getTodayKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function useAppState() {
  const todayKey = getTodayKey();

  const [profile, setProfile] = useState<UserProfile>(() =>
    loadJson<UserProfile>(STORAGE_KEYS.profile, DEFAULT_PROFILE)
  );

  const [meals, setMeals] = useState<MealLog[]>(() =>
    loadJson<MealLog[]>(STORAGE_KEYS.meals, [])
  );

  const [completedWorkouts, setCompletedWorkouts] = useState<string[]>(() =>
    loadJson<string[]>(STORAGE_KEYS.completedWorkouts, [])
  );

  const [waterMap, setWaterMap] = useState<Record<string, number>>(() =>
    loadJson<Record<string, number>>(STORAGE_KEYS.waterCups, {})
  );

  const [apiKey, setApiKey] = useState<string>(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.apiKey) || '';
    } catch {
      return '';
    }
  });

  const [isTrainingDay, setIsTrainingDay] = useState<boolean>(() =>
    loadJson<boolean>(STORAGE_KEYS.isTrainingDay, true)
  );

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.profile, JSON.stringify(profile));
    } catch {
      // ignore storage quota errors
    }
  }, [profile]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.meals, JSON.stringify(meals));
    } catch {
      // ignore storage quota errors
    }
  }, [meals]);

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
      localStorage.setItem(STORAGE_KEYS.isTrainingDay, JSON.stringify(isTrainingDay));
    } catch {
      // ignore
    }
  }, [isTrainingDay]);

  const saveApiKey = (newKey: string) => {
    const cleaned = newKey.trim();
    setApiKey(cleaned);
    try {
      if (cleaned) {
        localStorage.setItem(STORAGE_KEYS.apiKey, cleaned);
      } else {
        localStorage.removeItem(STORAGE_KEYS.apiKey);
      }
    } catch {
      // ignore
    }
  };

  const hasGeminiKey = Boolean(
    apiKey.trim() || (import.meta.env.VITE_GEMINI_API_KEY as string | undefined)?.trim()
  );

  const dietPlan = useMemo(() => calculateDietPlan(profile), [profile]);
  const trainingPlan = useMemo(() => generateTrainingPlan(profile, dietPlan), [profile, dietPlan]);

  const todayMeals = useMemo(
    () => meals.filter((m) => m.dateKey === todayKey),
    [meals, todayKey]
  );

  const todayTotals = useMemo(() => {
    return todayMeals.reduce(
      (acc, meal) => ({
        calories: acc.calories + meal.totalCalories,
        proteinG: Number((acc.proteinG + meal.totalProteinG).toFixed(1)),
        carbsG: Number((acc.carbsG + meal.totalCarbsG).toFixed(1)),
        fatG: Number((acc.fatG + meal.totalFatG).toFixed(1)),
      }),
      { calories: 0, proteinG: 0, carbsG: 0, fatG: 0 }
    );
  }, [todayMeals]);

  const activeDailyCalorieTarget = isTrainingDay
    ? dietPlan.trainingDayCalories
    : dietPlan.restDayCalories;

  const waterCupsToday = waterMap[todayKey] || 0;

  const updateWaterCups = (delta: number) => {
    setWaterMap((prev) => ({
      ...prev,
      [todayKey]: Math.max(0, Math.min(24, (prev[todayKey] || 0) + delta)),
    }));
  };

  const addMealLog = (meal: Omit<MealLog, 'id' | 'timestamp' | 'dateKey'>) => {
    const newEntry: MealLog = {
      ...meal,
      id: `meal-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
      dateKey: todayKey,
    };
    setMeals((prev) => [newEntry, ...prev]);
    return newEntry;
  };

  const removeMealLog = (id: string) => {
    setMeals((prev) => prev.filter((m) => m.id !== id));
  };

  const toggleWorkoutDay = (dayId: string) => {
    setCompletedWorkouts((prev) =>
      prev.includes(dayId) ? prev.filter((id) => id !== dayId) : [...prev, dayId]
    );
  };

  const updateProfile = (patch: Partial<UserProfile>) => {
    setProfile((prev) => ({ ...prev, ...patch }));
  };

  return {
    profile,
    updateProfile,
    dietPlan,
    trainingPlan,
    todayMeals,
    todayTotals,
    addMealLog,
    removeMealLog,
    completedWorkouts,
    toggleWorkoutDay,
    waterCupsToday,
    updateWaterCups,
    isTrainingDay,
    setIsTrainingDay,
    activeDailyCalorieTarget,
    apiKey,
    saveApiKey,
    hasGeminiKey,
  };
}
