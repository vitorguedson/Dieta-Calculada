export type GoalType = 'cut' | 'recomp' | 'bulk' | 'maintain' | 'endurance';

export type Sex = 'male' | 'female';

export type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'active' | 'athlete';

export type ExperienceLevel = 'beginner' | 'intermediate' | 'advanced';

export type WorkoutLocation = 'gym' | 'home' | 'hybrid';

export type MealType = 'breakfast' | 'lunch' | 'snack' | 'dinner' | 'post_workout';

export type MealSource =
  | 'gemini'
  | 'demo'
  | 'manual'
  | 'text-ai'
  | 'text-local'
  | 'barcode'
  | 'taco'
  | 'favorite'
  | 'assistant';

export type NovaGroup = 1 | 2 | 3 | 4;

export type AiProviderId = 'gemini' | 'openai' | 'claude' | 'local';

export interface AiProviderConfig {
  provider: AiProviderId;
  geminiKey: string;
  openaiKey: string;
  openaiModel: string;
  claudeKey: string;
  claudeModel: string;
  localBaseUrl: string;
  localModel: string;
}

export type ThemeMode = 'dark' | 'light';

export type HabitId =
  | 'good_sleep'
  | 'no_ultraprocessed'
  | 'supplement'
  | 'mindful_caffeine';

export type DailyHabitsLog = Partial<Record<HabitId, boolean>>;
export type HabitsMap = Record<string, DailyHabitsLog>;

export type HomeWidgetId =
  | 'ai_briefing'
  | 'calories_macros'
  | 'diary'
  | 'habits'
  | 'smart_budget'
  | 'favorites'
  | 'weight_meta';

export interface HomeWidgetConfig {
  id: HomeWidgetId;
  visible: boolean;
}

export interface UserProfile {
  name: string;
  sex: Sex;
  age: number;
  weightKg: number;
  heightCm: number;
  activityLevel: ActivityLevel;
  goal: GoalType;
  trainingDaysPerWeek: number;
  experienceLevel: ExperienceLevel;
  workoutLocation: WorkoutLocation;
}

export interface SuggestedMeal {
  id: string;
  mealType: MealType;
  label: string;
  timeHint: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  exampleFoods: string[];
  synergyNote: string;
}

export interface DietPlan {
  bmr: number;
  tdee: number;
  targetCalories: number;
  calorieDelta: number;
  trainingDayCalories: number;
  restDayCalories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fiberG: number;
  waterLiters: number;
  proteinPerKg: number;
  macroSplitPct: {
    protein: number;
    carbs: number;
    fat: number;
  };
  strategyTitle: string;
  strategyDescription: string;
  weeklyPaceLabel: string;
  meals: SuggestedMeal[];
}

export interface ExerciseItem {
  name: string;
  muscleGroup: string;
  sets: string;
  reps: string;
  rest: string;
  tip: string;
}

export interface WorkoutDay {
  id: string;
  dayNumber: number;
  dayLabel: string;
  title: string;
  focus: string;
  type: 'strength' | 'cardio' | 'hybrid' | 'rest';
  durationMin: number;
  estimatedKcalBurn: number;
  exercises: ExerciseItem[];
  nutritionWindowTip: string;
}

export interface TrainingPlan {
  styleName: string;
  badge: string;
  splitName: string;
  methodology: string;
  summary: string;
  repRange: string;
  restInterval: string;
  intensityTarget: string;
  cardioProtocol: string;
  weeklyBurnEstimate: number;
  nutritionSynergy: string;
  days: WorkoutDay[];
}

export interface FoodItem {
  id: string;
  name: string;
  portionLabel: string;
  portionGrams: number;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fiberG?: number;
  sodiumMg?: number;
  sugarG?: number;
  calciumMg?: number;
  ironMg?: number;
  potassiumMg?: number;
  vitaminCMg?: number;
  novaGroup?: NovaGroup;
  tacoId?: number;
  confidence?: number;
}

export interface MealAnalysisResult {
  dishTitle: string;
  items: FoodItem[];
  totalCalories: number;
  totalProteinG: number;
  totalCarbsG: number;
  totalFatG: number;
  totalFiberG?: number;
  totalSodiumMg?: number;
  totalSugarG?: number;
  aiFeedback: string;
  goalAlignment: 'ideal' | 'atencao' | 'excesso';
  source: MealSource;
}

export interface MealLog extends MealAnalysisResult {
  id: string;
  timestamp: string;
  dateKey: string;
  mealType: MealType;
  imageUrl?: string;
}

export interface FavoriteMeal {
  id: string;
  title: string;
  mealType: MealType;
  items: FoodItem[];
  totalCalories: number;
  totalProteinG: number;
  totalCarbsG: number;
  totalFatG: number;
  imageUrl?: string;
  createdAt: string;
}

export interface WeightEntry {
  dateKey: string;
  weightKg: number;
  note?: string;
}

export interface ExerciseSetLog {
  setNumber: number;
  weightKg: number;
  reps: number;
  done: boolean;
}

export interface ExerciseHistoryEntry {
  dateKey: string;
  sets: ExerciseSetLog[];
  maxWeightKg: number;
  totalVolumeKg: number;
}

export type WorkoutLoadsMap = Record<string, ExerciseHistoryEntry[]>;

export interface AppBackupPayload {
  version: 2;
  exportedAt: string;
  profile: UserProfile;
  meals: MealLog[];
  favorites: FavoriteMeal[];
  weightHistory: WeightEntry[];
  workoutLoads?: WorkoutLoadsMap;
  completedWorkouts?: string[];
  waterMap: Record<string, number>;
  habitsMap?: HabitsMap;
  theme?: ThemeMode;
  isTrainingDay?: boolean;
  homeLayout?: HomeWidgetConfig[];
}

export type ActiveTab = 'overview' | 'scanner' | 'diet' | 'progress';
