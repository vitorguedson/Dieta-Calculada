import { z } from 'zod';

export const goalTypeSchema = z.enum(['cut', 'recomp', 'bulk', 'maintain', 'endurance']);
export const sexSchema = z.enum(['male', 'female']);
export const activityLevelSchema = z.enum(['sedentary', 'light', 'moderate', 'active', 'athlete']);
export const experienceLevelSchema = z.enum(['beginner', 'intermediate', 'advanced']);
export const workoutLocationSchema = z.enum(['gym', 'home', 'hybrid']);
export const mealTypeSchema = z.enum(['breakfast', 'lunch', 'snack', 'dinner', 'post_workout']);
export const mealSourceSchema = z.enum([
  'gemini',
  'demo',
  'manual',
  'text-ai',
  'text-local',
  'barcode',
  'taco',
  'favorite',
  'assistant',
]);
export const goalAlignmentSchema = z.enum(['ideal', 'atencao', 'excesso']);
export const novaGroupSchema = z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]);

export const aiProviderIdSchema = z.enum(['gemini', 'openai', 'claude', 'local']);

export const aiProviderConfigSchema = z.object({
  provider: aiProviderIdSchema.default('gemini'),
  geminiKey: z.string().default(''),
  openaiKey: z.string().default(''),
  openaiModel: z.string().default('gpt-4o-mini'),
  claudeKey: z.string().default(''),
  claudeModel: z.string().default('claude-sonnet-4-20250514'),
  localBaseUrl: z.string().default('http://localhost:11434/v1'),
  localModel: z.string().default('llama3.2'),
});

export const themeModeSchema = z.enum(['dark', 'light']);

export const dailyHabitsLogSchema = z.object({
  good_sleep: z.boolean().optional(),
  no_ultraprocessed: z.boolean().optional(),
  supplement: z.boolean().optional(),
  mindful_caffeine: z.boolean().optional(),
});

export const habitsMapSchema = z.record(z.string(), dailyHabitsLogSchema);

// Accept legacy ids ('hydration', 'training_rec') during parsing so old localStorage/backups never fail
export const legacyHomeWidgetIdSchema = z.enum([
  'ai_briefing',
  'calories_macros',
  'smart_budget',
  'diary',
  'habits',
  'favorites',
  'weight_meta',
  'hydration',
  'training_rec',
]);

export const homeWidgetConfigSchema = z.object({
  id: legacyHomeWidgetIdSchema,
  visible: z.boolean(),
});

export const userProfileSchema = z.object({
  name: z.string().min(1).max(80),
  sex: sexSchema,
  age: z.number().min(14).max(100),
  weightKg: z.number().min(30).max(250),
  heightCm: z.number().min(120).max(230),
  activityLevel: activityLevelSchema,
  goal: goalTypeSchema,
  trainingDaysPerWeek: z.number().int().min(3).max(6),
  experienceLevel: experienceLevelSchema,
  workoutLocation: workoutLocationSchema,
});

export const foodItemSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  portionLabel: z.string().min(1),
  portionGrams: z.number().min(1).max(5000),
  calories: z.number().min(0).max(10000),
  proteinG: z.number().min(0).max(1000),
  carbsG: z.number().min(0).max(1000),
  fatG: z.number().min(0).max(1000),
  fiberG: z.number().min(0).max(200).optional(),
  sodiumMg: z.number().min(0).max(20000).optional(),
  sugarG: z.number().min(0).max(500).optional(),
  calciumMg: z.number().min(0).max(10000).optional(),
  ironMg: z.number().min(0).max(500).optional(),
  potassiumMg: z.number().min(0).max(20000).optional(),
  vitaminCMg: z.number().min(0).max(5000).optional(),
  novaGroup: novaGroupSchema.optional(),
  tacoId: z.number().int().optional(),
  confidence: z.number().min(0).max(1).optional(),
});

export const aiFoodItemResponseSchema = z.object({
  name: z.string().min(1).default('Alimento identificado'),
  portionLabel: z.string().optional(),
  portionGrams: z.coerce.number().min(1).max(3000).default(100),
  calories: z.coerce.number().min(0).max(6000).default(0),
  proteinG: z.coerce.number().min(0).max(500).default(0),
  carbsG: z.coerce.number().min(0).max(500).default(0),
  fatG: z.coerce.number().min(0).max(500).default(0),
  fiberG: z.coerce.number().min(0).max(150).optional(),
  sodiumMg: z.coerce.number().min(0).max(15000).optional(),
  sugarG: z.coerce.number().min(0).max(400).optional(),
  novaGroup: z.coerce.number().int().min(1).max(4).optional(),
  confidence: z.coerce.number().min(0).max(1).optional(),
});

export const aiMealResponseSchema = z.object({
  dishTitle: z.string().min(1).default('Refeição Analisada'),
  items: z.array(aiFoodItemResponseSchema).min(1),
  aiFeedback: z.string().min(1).default('Análise nutricional concluída.'),
  goalAlignment: goalAlignmentSchema.catch('ideal'),
});

export const mealLogSchema = z.object({
  id: z.string().min(1),
  timestamp: z.string(),
  dateKey: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  mealType: mealTypeSchema,
  dishTitle: z.string().min(1),
  items: z.array(foodItemSchema),
  totalCalories: z.number().min(0),
  totalProteinG: z.number().min(0),
  totalCarbsG: z.number().min(0),
  totalFatG: z.number().min(0),
  totalFiberG: z.number().min(0).optional(),
  totalSodiumMg: z.number().min(0).optional(),
  totalSugarG: z.number().min(0).optional(),
  aiFeedback: z.string(),
  goalAlignment: goalAlignmentSchema,
  source: mealSourceSchema,
  imageUrl: z.string().optional(),
});

export const favoriteMealSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  mealType: mealTypeSchema,
  items: z.array(foodItemSchema).min(1),
  totalCalories: z.number().min(0),
  totalProteinG: z.number().min(0),
  totalCarbsG: z.number().min(0),
  totalFatG: z.number().min(0),
  imageUrl: z.string().optional(),
  createdAt: z.string(),
});

export const weightEntrySchema = z.object({
  dateKey: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  weightKg: z.number().min(30).max(250),
  note: z.string().max(120).optional(),
});

export const exerciseSetLogSchema = z.object({
  setNumber: z.number().int().min(1).max(20),
  weightKg: z.number().min(0).max(600),
  reps: z.number().int().min(0).max(200),
  done: z.boolean(),
});

export const exerciseHistoryEntrySchema = z.object({
  dateKey: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  sets: z.array(exerciseSetLogSchema),
  maxWeightKg: z.number().min(0),
  totalVolumeKg: z.number().min(0),
});

export const workoutLoadsMapSchema = z.record(z.string(), z.array(exerciseHistoryEntrySchema));

export const waterMapSchema = z.record(z.string(), z.number().int().min(0).max(30));

export const appBackupPayloadSchema = z.object({
  version: z.literal(2),
  exportedAt: z.string(),
  profile: userProfileSchema,
  meals: z.array(mealLogSchema),
  favorites: z.array(favoriteMealSchema),
  weightHistory: z.array(weightEntrySchema),
  workoutLoads: workoutLoadsMapSchema.optional().default({}),
  completedWorkouts: z.array(z.string()).optional().default([]),
  waterMap: waterMapSchema,
  habitsMap: habitsMapSchema.optional().default({}),
  theme: themeModeSchema.optional(),
  isTrainingDay: z.boolean().optional().default(false),
  homeLayout: z.array(homeWidgetConfigSchema).optional(),
});

export function safeParseStorage<T>(raw: string | null, schema: z.ZodType<T>, fallback: T): T {
  if (!raw) return fallback;
  try {
    const parsedJson = JSON.parse(raw);
    const result = schema.safeParse(parsedJson);
    return result.success ? result.data : fallback;
  } catch {
    return fallback;
  }
}
