import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  Image as ImageIcon,
  Sparkles,
  CheckCircle2,
  Plus,
  Trash2,
  AlertTriangle,
  Sliders,
  KeyRound,
  UtensilsCrossed,
  MessageSquareText,
  ScanBarcode,
  Search,
  Star,
  BookmarkCheck,
  Loader2,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import {
  DietPlan,
  FavoriteMeal,
  FoodItem,
  MealAnalysisResult,
  MealLog,
  MealType,
  UserProfile,
} from '../types';
import {
  SAMPLE_DISHES,
  SampleDishPreset,
  analyzeNaturalTextMeal,
  analyzePlatePhoto,
  analyzeSampleDish,
  evaluateAlignment,
  recalculateMealTotals,
} from '../services/geminiFoodAnalyzer';
import { GOAL_META } from '../engine/nutritionEngine';
import {
  OFFICIAL_TACO_COUNT,
  TACO_CATEGORIES,
  TACO_FOODS,
  searchTacoFoods,
  tacoToFoodItem,
} from '../data/tacoDatabase';
import {
  SAMPLE_BARCODES,
  lookupOpenFoodFactsBarcode,
  openFoodProductToFoodItem,
} from '../services/openFoodFacts';
import { formatDateFriendly } from '../hooks/useAppState';
import { compressMealPhoto } from '../utils/imageCompressor';

const BarcodeScannerModal = lazy(() =>
  import('./BarcodeScannerModal').then((m) => ({ default: m.BarcodeScannerModal }))
);

export type ScannerMode = 'photo' | 'text' | 'taco' | 'favorites';

interface PerGramBaseline {
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
  sodium: number;
  sugar: number;
}

interface PlateScannerViewProps {
  profile: UserProfile;
  dietPlan: DietPlan;
  selectedDateKey: string;
  initialMealType?: MealType;
  initialMode?: ScannerMode;
  pendingFile?: File | null;
  onClearPendingFile?: () => void;
  consumedTodayKcal: number;
  consumedTodayProtein: number;
  activeDailyCalorieTarget: number;
  apiKey: string;
  hasGeminiKey: boolean;
  favorites: FavoriteMeal[];
  onSaveFavorite: (fav: Omit<FavoriteMeal, 'id' | 'createdAt'>) => void;
  onRemoveFavorite: (id: string) => void;
  onLogFavorite: (fav: FavoriteMeal) => void;
  onOpenApiKeyModal: () => void;
  onSaveMeal: (meal: Omit<MealLog, 'id' | 'timestamp' | 'dateKey'>) => void;
  onGoToOverview: () => void;
}

const MEAL_OPTIONS: { value: MealType; label: string }[] = [
  { value: 'breakfast', label: 'Café' },
  { value: 'lunch', label: 'Almoço' },
  { value: 'post_workout', label: 'Pré/Pós-Treino' },
  { value: 'snack', label: 'Lanche' },
  { value: 'dinner', label: 'Jantar' },
];

const TEXT_QUICK_EXAMPLES = [
  '150g de frango grelhado, 4 colheres de arroz branco, 1 concha de feijão carioca e salada',
  '2 ovos mexidos, 2 fatias de pão integral, 1 banana e 1 copo de leite desnatado',
  '150g de patinho grelhado, 150g de batata doce e 1 xícara de brócolis',
];

const SOURCE_LABELS: Record<MealAnalysisResult['source'], string> = {
  gemini: 'Gemini 4 Hydrogen Vision',
  'text-ai': 'Gemini 4 Texto Natural',
  'text-local': 'Parser TACO Oficial',
  taco: 'Tabela TACO (UNICAMP)',
  barcode: 'Open Food Facts (EAN)',
  favorite: 'Prato Favorito',
  assistant: 'Assistente IA',
  demo: 'Modo Demonstração',
  manual: 'Registro Manual',
};

export const PlateScannerView: React.FC<PlateScannerViewProps> = ({
  profile,
  dietPlan,
  selectedDateKey,
  initialMealType,
  initialMode,
  pendingFile,
  onClearPendingFile,
  consumedTodayKcal,
  consumedTodayProtein,
  activeDailyCalorieTarget,
  apiKey,
  hasGeminiKey,
  favorites,
  onSaveFavorite,
  onRemoveFavorite,
  onLogFavorite,
  onOpenApiKeyModal,
  onSaveMeal,
  onGoToOverview,
}) => {
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);
  const resultSectionRef = useRef<HTMLDivElement | null>(null);
  const perGramMapRef = useRef<Map<string, PerGramBaseline>>(new Map());

  const [mode, setMode] = useState<ScannerMode>(initialMode || 'photo');
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [thumbnailUrl, setThumbnailUrl] = useState<string | null>(null);
  const [base64Payload, setBase64Payload] = useState<{ data: string; mimeType: string } | null>(null);
  const [mealType, setMealType] = useState<MealType>(initialMealType || 'lunch');
  const [userHint, setUserHint] = useState('');
  const [naturalText, setNaturalText] = useState('');
  const [showSampleDishes, setShowSampleDishes] = useState(false);

  // TACO & Barcode state
  const [tacoQuery, setTacoQuery] = useState('');
  const [tacoCategory, setTacoCategory] = useState('Todos');
  const [barcodeInput, setBarcodeInput] = useState('');
  const [isBarcodeLoading, setIsBarcodeLoading] = useState(false);
  const [isCameraBarcodeOpen, setIsCameraBarcodeOpen] = useState(false);

  // Result & UI feedback state
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [statusStep, setStatusStep] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<MealAnalysisResult | null>(null);
  const [savedToast, setSavedToast] = useState(false);
  const [favoritedToast, setFavoritedToast] = useState(false);

  // Quick manual food adder state
  const [showAddForm, setShowAddForm] = useState(false);
  const [newFoodName, setNewFoodName] = useState('');
  const [newFoodGrams, setNewFoodGrams] = useState(100);
  const [newFoodKcal, setNewFoodKcal] = useState(140);
  const [newFoodP, setNewFoodP] = useState(12);
  const [newFoodC, setNewFoodC] = useState(15);
  const [newFoodF, setNewFoodF] = useState(4);

  useEffect(() => {
    if (initialMode) setMode(initialMode);
  }, [initialMode]);

  useEffect(() => {
    if (pendingFile) {
      setMode('photo');
      handleFileChange(pendingFile);
      onClearPendingFile?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingFile]);

  const filteredTaco = useMemo(
    () => searchTacoFoods(tacoQuery, tacoCategory),
    [tacoQuery, tacoCategory]
  );

  const analysisCtx = {
    profile,
    diet: dietPlan,
    activeTargetCalories: activeDailyCalorieTarget,
    consumedTodayKcal,
    consumedTodayProtein,
    apiKey,
  };

  const registerBaselines = (items: FoodItem[]) => {
    for (const item of items) {
      if (!perGramMapRef.current.has(item.id)) {
        const g = Math.max(1, item.portionGrams);
        perGramMapRef.current.set(item.id, {
          kcal: item.calories / g,
          protein: item.proteinG / g,
          carbs: item.carbsG / g,
          fat: item.fatG / g,
          fiber: (item.fiberG ?? 0) / g,
          sodium: (item.sodiumMg ?? 0) / g,
          sugar: (item.sugarG ?? 0) / g,
        });
      }
    }
  };

  const scrollToResult = () => {
    setTimeout(() => {
      resultSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 100);
  };

  const setResultWithBaselines = (res: MealAnalysisResult) => {
    registerBaselines(res.items);
    setResult(res);
    setSavedToast(false);
    setFavoritedToast(false);
    scrollToResult();
  };

  const applyItemsToBuilder = (
    newItems: FoodItem[],
    title: string,
    source: MealAnalysisResult['source']
  ) => {
    registerBaselines(newItems);
    const totals = recalculateMealTotals(newItems);
    const { alignment, feedback } = evaluateAlignment(
      totals.totalCalories,
      totals.totalProteinG,
      analysisCtx
    );
    setResult({
      dishTitle: title,
      items: newItems,
      ...totals,
      aiFeedback: feedback,
      goalAlignment: alignment,
      source,
    });
    setSavedToast(false);
    setFavoritedToast(false);
  };

  const runPhotoAnalysis = async (data: string, mimeType: string, hintText?: string) => {
    setIsAnalyzing(true);
    setStatusStep(hasGeminiKey ? 'Identificando alimentos com Gemini Vision...' : 'Gerando estimativa...');
    setErrorMsg(null);
    try {
      const analysis = await analyzePlatePhoto(data, mimeType, analysisCtx, hintText ?? userHint);
      setResultWithBaselines(analysis);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? `Falha ao analisar foto: ${err.message}`
          : 'Erro ao analisar a foto. Verifique sua chave Gemini ou conexão.'
      );
    } finally {
      setIsAnalyzing(false);
      setStatusStep('');
    }
  };

  const handleFileChange = async (file: File | undefined) => {
    if (!file) return;
    setErrorMsg(null);
    setResult(null);
    setSavedToast(false);
    setFavoritedToast(false);
    setIsAnalyzing(true);
    setStatusStep('Otimizando foto do aparelho...');

    try {
      const compressed = await compressMealPhoto(file);
      setPreviewUrl(compressed.previewDataUrl);
      setThumbnailUrl(compressed.thumbnailDataUrl);
      setBase64Payload({ data: compressed.base64Data, mimeType: compressed.mimeType });
      // Auto-analyze immediately so the user never gets stuck wondering why nothing happened!
      await runPhotoAnalysis(compressed.base64Data, compressed.mimeType, userHint);
    } catch (err) {
      setIsAnalyzing(false);
      setStatusStep('');
      setErrorMsg(
        err instanceof Error ? err.message : 'Não foi possível carregar a foto selecionada.'
      );
    }
  };

  const handleSelectSample = async (preset: SampleDishPreset) => {
    setErrorMsg(null);
    setSavedToast(false);
    setFavoritedToast(false);
    setPreviewUrl(preset.imageUrl);
    setThumbnailUrl(preset.imageUrl);
    setBase64Payload(null);
    setMealType(preset.mealType);
    setIsAnalyzing(true);
    setStatusStep('Analisando prato de exemplo...');
    try {
      const analysis = await analyzeSampleDish(preset, analysisCtx);
      setResultWithBaselines(analysis);
    } finally {
      setIsAnalyzing(false);
      setStatusStep('');
    }
  };

  const handleAnalyzeNaturalText = async (overrideText?: string) => {
    const query = (overrideText ?? naturalText).trim();
    if (!query) return;
    if (overrideText) setNaturalText(overrideText);

    setIsAnalyzing(true);
    setErrorMsg(null);
    setPreviewUrl(null);
    setThumbnailUrl(null);
    try {
      const analysis = await analyzeNaturalTextMeal(query, analysisCtx);
      setResultWithBaselines(analysis);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Erro ao interpretar o texto.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleAddTacoFood = (food: (typeof TACO_FOODS)[number]) => {
    setErrorMsg(null);
    const item = tacoToFoodItem(food);
    const currentItems = result ? [...result.items, item] : [item];
    const title =
      result && result.items.length > 0
        ? result.dishTitle
        : currentItems.length === 1
          ? food.name
          : 'Refeição Montada (TACO)';
    applyItemsToBuilder(currentItems, title, 'taco');
  };

  const handleBarcodeLookup = async (codeToSearch?: string) => {
    const code = (codeToSearch ?? barcodeInput).trim();
    if (!code) return;
    setBarcodeInput(code);
    setIsBarcodeLoading(true);
    setErrorMsg(null);
    try {
      const product = await lookupOpenFoodFactsBarcode(code);
      const item = openFoodProductToFoodItem(product);
      if (product.imageUrl && !previewUrl) {
        setPreviewUrl(product.imageUrl);
        setThumbnailUrl(product.imageUrl);
      }
      const currentItems = result ? [...result.items, item] : [item];
      applyItemsToBuilder(currentItems, result ? result.dishTitle : product.name, 'barcode');
      scrollToResult();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Produto não encontrado no Open Food Facts.');
    } finally {
      setIsBarcodeLoading(false);
    }
  };

  const handleLoadFavoriteToEditor = (fav: FavoriteMeal) => {
    setMealType(fav.mealType);
    setPreviewUrl(fav.imageUrl || null);
    setThumbnailUrl(fav.imageUrl || null);
    applyItemsToBuilder(
      fav.items.map((it, idx) => ({ ...it, id: `fav-edit-${idx}-${Date.now()}` })),
      fav.title,
      'favorite'
    );
    scrollToResult();
  };

  // Lossless scaling from baseline per-gram density (prevents zero-rounding drift & scales fiber/sodium/sugar!)
  const handleScaleItem = (itemId: string, newGrams: number) => {
    if (!result) return;
    const clampedGrams = Math.max(5, Math.min(1500, Math.round(newGrams)));
    const updatedItems = result.items.map((item) => {
      if (item.id !== itemId) return item;
      const base = perGramMapRef.current.get(item.id);
      if (base) {
        return {
          ...item,
          portionGrams: clampedGrams,
          portionLabel: `${clampedGrams}g ajustado`,
          calories: Math.round(base.kcal * clampedGrams),
          proteinG: Number((base.protein * clampedGrams).toFixed(1)),
          carbsG: Number((base.carbs * clampedGrams).toFixed(1)),
          fatG: Number((base.fat * clampedGrams).toFixed(1)),
          fiberG: Number((base.fiber * clampedGrams).toFixed(1)),
          sodiumMg: Math.round(base.sodium * clampedGrams),
          sugarG: Number((base.sugar * clampedGrams).toFixed(1)),
        };
      }
      const ratio = clampedGrams / Math.max(1, item.portionGrams);
      return {
        ...item,
        portionGrams: clampedGrams,
        portionLabel: `${clampedGrams}g ajustado`,
        calories: Math.round(item.calories * ratio),
        proteinG: Number((item.proteinG * ratio).toFixed(1)),
        carbsG: Number((item.carbsG * ratio).toFixed(1)),
        fatG: Number((item.fatG * ratio).toFixed(1)),
      };
    });
    const totals = recalculateMealTotals(updatedItems);
    const { alignment, feedback } = evaluateAlignment(
      totals.totalCalories,
      totals.totalProteinG,
      analysisCtx
    );
    setResult({
      ...result,
      items: updatedItems,
      ...totals,
      goalAlignment: alignment,
      aiFeedback: result.source === 'gemini' ? result.aiFeedback : feedback,
    });
  };

  const handleDeleteItem = (itemId: string) => {
    if (!result) return;
    const updatedItems = result.items.filter((i) => i.id !== itemId);
    const totals = recalculateMealTotals(updatedItems);
    setResult({ ...result, items: updatedItems, ...totals });
  };

  const handleAddManualItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFoodName.trim()) return;
    const newItem: FoodItem = {
      id: `manual-${Date.now()}`,
      name: newFoodName.trim(),
      portionLabel: `${newFoodGrams}g`,
      portionGrams: newFoodGrams,
      calories: Math.max(0, Math.round(newFoodKcal)),
      proteinG: Number(newFoodP),
      carbsG: Number(newFoodC),
      fatG: Number(newFoodF),
      confidence: 1,
    };
    const updatedItems = result ? [...result.items, newItem] : [newItem];
    applyItemsToBuilder(updatedItems, result?.dishTitle || newFoodName.trim(), result?.source || 'manual');
    setNewFoodName('');
    setShowAddForm(false);
  };

  const handleLogToDiary = () => {
    if (!result) return;
    onSaveMeal({
      ...result,
      mealType,
      // Store compact thumbnail (~8 KB) so localStorage never overflows!
      imageUrl: thumbnailUrl || previewUrl || undefined,
    });
    setSavedToast(true);
  };

  const handleSaveAsFavorite = () => {
    if (!result || result.items.length === 0) return;
    onSaveFavorite({
      title: result.dishTitle,
      mealType,
      items: result.items,
      totalCalories: result.totalCalories,
      totalProteinG: result.totalProteinG,
      totalCarbsG: result.totalCarbsG,
      totalFatG: result.totalFatG,
      imageUrl: thumbnailUrl || previewUrl || undefined,
    });
    setFavoritedToast(true);
  };

  const remainingAfterMeal = result
    ? activeDailyCalorieTarget - (consumedTodayKcal + result.totalCalories)
    : activeDailyCalorieTarget - consumedTodayKcal;

  const modeTabs: { id: ScannerMode; label: string; icon: React.ReactNode; badge?: number }[] = [
    { id: 'photo', label: 'Foto IA', icon: <Camera className="h-4 w-4" /> },
    { id: 'text', label: 'Texto', icon: <MessageSquareText className="h-4 w-4" /> },
    { id: 'taco', label: 'TACO & EAN', icon: <ScanBarcode className="h-4 w-4" /> },
    {
      id: 'favorites',
      label: 'Favoritos',
      icon: <Star className="h-4 w-4" />,
      badge: favorites.length,
    },
  ];

  return (
    <div className="space-y-5">
      {/* Compact Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
            Registrar Refeição · {formatDateFriendly(selectedDateKey)}
          </h1>
          <p className="text-xs text-slate-500">
            Saldo disponível hoje:{' '}
            <strong className="text-emerald-700">
              {Math.max(0, activeDailyCalorieTarget - consumedTodayKcal)} kcal
            </strong>{' '}
            ({GOAL_META[profile.goal].shortLabel})
          </p>
        </div>

        <button
          onClick={onOpenApiKeyModal}
          className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold transition ${
            hasGeminiKey
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
              : 'border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100'
          }`}
        >
          <KeyRound className="h-3.5 w-3.5" />
          {hasGeminiKey ? 'Gemini Ativo' : 'Ativar Gemini AI'}
        </button>
      </div>

      {/* Mode Switcher Bar */}
      <div className="grid grid-cols-4 gap-1.5 rounded-2xl border border-slate-200/80 bg-white p-1.5 shadow-2xs">
        {modeTabs.map((tab) => {
          const active = mode === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setMode(tab.id);
                setErrorMsg(null);
              }}
              className={`flex items-center justify-center gap-1.5 rounded-xl px-2 py-2.5 text-xs font-bold transition ${
                active
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              {tab.icon}
              <span className="truncate">{tab.label}</span>
              {typeof tab.badge === 'number' && tab.badge > 0 && (
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] font-extrabold ${
                    active ? 'bg-emerald-400 text-slate-950' : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Main Two-Column Workspace */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left Input Panel */}
        <div className="space-y-4 lg:col-span-5">
          <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm">
            {/* Compact Meal Category Selector */}
            <div className="flex gap-1.5 overflow-x-auto pb-1">
              {MEAL_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setMealType(opt.value)}
                  className={`shrink-0 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                    mealType === opt.value
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {/* MODE 1: PHOTO AI (Camera + Gallery + Auto-Compression) */}
            {mode === 'photo' && (
              <div className="mt-4 space-y-3.5">
                {!hasGeminiKey && (
                  <button
                    type="button"
                    onClick={onOpenApiKeyModal}
                    className="flex w-full items-center justify-between gap-2 rounded-2xl border border-amber-200 bg-amber-50/80 px-3.5 py-2.5 text-left text-xs text-amber-900 transition hover:bg-amber-100/80"
                  >
                    <span>
                      <strong>Modo Demo:</strong> cole sua chave Gemini para reconhecer fotos reais (como frutas e pratos).
                    </span>
                    <span className="shrink-0 font-extrabold underline">Configurar</span>
                  </button>
                )}

                {/* Dedicated Camera vs. Gallery Buttons (Cal AI Black & White style) */}
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    disabled={isAnalyzing}
                    onClick={() => cameraInputRef.current?.click()}
                    className="flex flex-col items-center justify-center gap-2 rounded-[22px] bg-slate-950 p-4 text-white shadow-md transition hover:bg-slate-800 active:scale-[0.99] disabled:opacity-60"
                  >
                    <Camera className="h-6 w-6" />
                    <span className="text-xs font-extrabold">Tirar Foto</span>
                    <span className="text-[10px] text-slate-300">Abrir Câmera</span>
                  </button>

                  <button
                    type="button"
                    disabled={isAnalyzing}
                    onClick={() => galleryInputRef.current?.click()}
                    className="flex flex-col items-center justify-center gap-2 rounded-[22px] border border-slate-200 bg-slate-50 p-4 text-slate-900 transition hover:border-slate-900 hover:bg-white active:scale-[0.99] disabled:opacity-60"
                  >
                    <ImageIcon className="h-6 w-6 text-slate-900" />
                    <span className="text-xs font-extrabold">Da Galeria</span>
                    <span className="text-[10px] text-slate-500">Escolher Imagem</span>
                  </button>
                </div>

                {/* Hidden Separate File Inputs (resetting value on every pick!) */}
                <input
                  ref={cameraInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    e.target.value = '';
                    handleFileChange(f);
                  }}
                />
                <input
                  ref={galleryInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    e.target.value = '';
                    handleFileChange(f);
                  }}
                />

                {/* Preview Box when image selected */}
                {previewUrl && (
                  <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl bg-slate-900">
                    <img
                      src={previewUrl}
                      alt="Prévia da refeição"
                      className="h-full w-full object-cover"
                    />
                    {isAnalyzing && (
                      <div className="absolute inset-0 bg-slate-950/55 backdrop-blur-[1px]">
                        <div className="animate-scanline absolute inset-x-0 top-0 h-1 bg-emerald-400 shadow-[0_0_20px_4px_rgba(52,211,153,0.9)]" />
                        <div className="flex h-full flex-col items-center justify-center px-4 text-center text-white">
                          <Loader2 className="h-7 w-7 animate-spin text-emerald-400" />
                          <p className="mt-2 text-xs font-bold">
                            {statusStep || 'Analisando imagem...'}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Optional Hint + Re-analyze */}
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={userHint}
                    onChange={(e) => setUserHint(e.target.value)}
                    placeholder="Dica opcional (ex: maçã média, sem óleo...)"
                    className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none"
                  />
                  {base64Payload && !isAnalyzing && (
                    <button
                      type="button"
                      onClick={() =>
                        runPhotoAnalysis(base64Payload.data, base64Payload.mimeType, userHint)
                      }
                      className="shrink-0 rounded-xl bg-slate-900 px-3 py-2 text-xs font-bold text-white hover:bg-slate-800"
                    >
                      Reanalisar
                    </button>
                  )}
                </div>

                {/* Collapsible Sample Dishes (keeps mobile screen clean!) */}
                <div className="border-t border-slate-100 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowSampleDishes((v) => !v)}
                    className="flex w-full items-center justify-between py-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800"
                  >
                    <span>Ou testar com 3 pratos prontos de exemplo</span>
                    {showSampleDishes ? (
                      <ChevronUp className="h-4 w-4" />
                    ) : (
                      <ChevronDown className="h-4 w-4" />
                    )}
                  </button>

                  {showSampleDishes && (
                    <div className="mt-2 grid grid-cols-1 gap-2">
                      {SAMPLE_DISHES.map((dish) => (
                        <button
                          key={dish.id}
                          type="button"
                          disabled={isAnalyzing}
                          onClick={() => handleSelectSample(dish)}
                          className="flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-2 text-left transition hover:border-emerald-300 hover:bg-emerald-50/50"
                        >
                          <img
                            src={dish.imageUrl}
                            alt={dish.name}
                            className="h-12 w-12 shrink-0 rounded-xl object-cover"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-xs font-bold text-slate-900">{dish.name}</p>
                            <p className="truncate text-[11px] text-slate-500">{dish.subtitle}</p>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* MODE 2: NATURAL TEXT */}
            {mode === 'text' && (
              <div className="mt-4 space-y-3.5">
                <textarea
                  rows={3}
                  value={naturalText}
                  onChange={(e) => setNaturalText(e.target.value)}
                  placeholder='Ex: "Comi 1 maçã média, 2 ovos mexidos e 1 copo de leite desnatado"'
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50 p-3.5 text-sm text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none"
                />

                <button
                  type="button"
                  disabled={isAnalyzing || !naturalText.trim()}
                  onClick={() => handleAnalyzeNaturalText()}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white shadow-md shadow-emerald-600/20 transition hover:bg-emerald-700 disabled:opacity-50"
                >
                  {isAnalyzing ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Sparkles className="h-4 w-4" />
                  )}
                  {isAnalyzing ? 'Calculando...' : 'Calcular Calorias do Texto'}
                </button>

                <div className="space-y-1.5 pt-1">
                  <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
                    Exemplos em 1 toque
                  </p>
                  {TEXT_QUICK_EXAMPLES.map((ex) => (
                    <button
                      key={ex}
                      type="button"
                      disabled={isAnalyzing}
                      onClick={() => handleAnalyzeNaturalText(ex)}
                      className="block w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-left text-xs text-slate-700 transition hover:border-emerald-300 hover:bg-emerald-50/60"
                    >
                      “{ex}”
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* MODE 3: TACO DATABASE & BARCODE SCANNER */}
            {mode === 'taco' && (
              <div className="mt-4 space-y-4">
                <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/50 p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 text-xs font-extrabold text-emerald-900">
                      <ScanBarcode className="h-4 w-4 text-emerald-600" />
                      Código de Barras (EAN)
                    </span>
                    <button
                      type="button"
                      onClick={() => setIsCameraBarcodeOpen(true)}
                      className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emerald-700"
                    >
                      <Camera className="h-3.5 w-3.5" />
                      Ler pela Câmera
                    </button>
                  </div>

                  <div className="mt-2.5 flex gap-2">
                    <input
                      type="text"
                      inputMode="numeric"
                      value={barcodeInput}
                      onChange={(e) => setBarcodeInput(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleBarcodeLookup()}
                      placeholder="Código EAN (ex: 7896005800027)"
                      className="flex-1 rounded-xl border border-emerald-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-emerald-500 focus:outline-none"
                    />
                    <button
                      type="button"
                      disabled={isBarcodeLoading || !barcodeInput.trim()}
                      onClick={() => handleBarcodeLookup()}
                      className="rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-50"
                    >
                      {isBarcodeLoading ? '...' : 'Buscar'}
                    </button>
                  </div>

                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {SAMPLE_BARCODES.slice(2).map((sample) => (
                      <button
                        key={sample.code}
                        type="button"
                        onClick={() => handleBarcodeLookup(sample.code)}
                        className="rounded-lg bg-white px-2 py-1 text-[10px] font-semibold text-emerald-800 shadow-2xs hover:bg-emerald-100"
                      >
                        Testar: {sample.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold text-slate-700">
                    Tabela TACO Oficial ({OFFICIAL_TACO_COUNT} alimentos UNICAMP)
                  </label>
                  <div className="relative">
                    <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      value={tacoQuery}
                      onChange={(e) => setTacoQuery(e.target.value)}
                      placeholder="Buscar maçã, frango, arroz, açaí, leite, tapioca..."
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-3 pl-9 text-xs text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none"
                    />
                  </div>

                  <div className="mt-2 flex gap-1.5 overflow-x-auto pb-1">
                    {TACO_CATEGORIES.map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setTacoCategory(cat)}
                        className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                          tacoCategory === cat
                            ? 'bg-slate-900 text-white'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>

                  <div className="mt-2.5 max-h-64 space-y-1.5 overflow-y-auto pr-1">
                    {filteredTaco.map((food) => {
                      const previewKcal = Math.round(
                        (food.kcalPer100g * food.defaultPortionGrams) / 100
                      );
                      const previewP = Number(
                        ((food.proteinPer100g * food.defaultPortionGrams) / 100).toFixed(1)
                      );
                      const previewFib = Number(
                        ((food.fiberPer100g * food.defaultPortionGrams) / 100).toFixed(1)
                      );
                      return (
                        <div
                          key={food.id}
                          className="flex items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-slate-50/70 px-3 py-2"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <p className="truncate text-xs font-bold text-slate-900">{food.name}</p>
                              <span
                                className={`shrink-0 rounded px-1.5 py-0.5 text-[9px] font-extrabold ${
                                  food.novaGroup <= 2
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : food.novaGroup === 3
                                      ? 'bg-amber-100 text-amber-800'
                                      : 'bg-rose-100 text-rose-800'
                                }`}
                              >
                                NOVA {food.novaGroup}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-500">
                              {food.defaultPortionLabel} · <strong>{previewKcal} kcal</strong> · P{' '}
                              {previewP}g · Fib {previewFib}g
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleAddTacoFood(food)}
                            className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-700"
                          >
                            <Plus className="h-3.5 w-3.5" />
                            Somar
                          </button>
                        </div>
                      );
                    })}
                    {filteredTaco.length === 0 && (
                      <p className="py-6 text-center text-xs text-slate-400">
                        Nenhum alimento encontrado.
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* MODE 4: FAVORITES */}
            {mode === 'favorites' && (
              <div className="mt-4 space-y-3">
                {favorites.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-6 text-center">
                    <Star className="mx-auto h-7 w-7 text-amber-400" />
                    <p className="mt-2 text-xs font-bold text-slate-700">
                      Nenhum prato favorito salvo ainda
                    </p>
                    <p className="mt-1 text-[11px] text-slate-500">
                      Analise uma refeição e toque em <strong>Salvar Favorito</strong>.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {favorites.map((fav) => (
                      <div
                        key={fav.id}
                        className="rounded-2xl border border-amber-200/80 bg-amber-50/40 p-3.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-bold text-slate-900">{fav.title}</p>
                            <p className="text-xs font-semibold text-amber-800">
                              {fav.totalCalories} kcal · P {Math.round(fav.totalProteinG)}g · C{' '}
                              {Math.round(fav.totalCarbsG)}g · G {Math.round(fav.totalFatG)}g
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => onRemoveFavorite(fav.id)}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                            aria-label="Remover favorito"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                        <div className="mt-2.5 flex gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              onLogFavorite(fav);
                              setSavedToast(true);
                            }}
                            className="flex-1 rounded-xl bg-slate-900 py-2 text-xs font-bold text-white hover:bg-slate-800"
                          >
                            Comer Novamente
                          </button>
                          <button
                            type="button"
                            onClick={() => handleLoadFavoriteToEditor(fav)}
                            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                          >
                            Editar
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {errorMsg && (
              <div className="mt-3 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}
          </div>
        </div>

        {/* Right: Nutritional Result & Portion Adjuster */}
        <div ref={resultSectionRef} className="lg:col-span-7">
          {!result ? (
            <div className="hidden h-full min-h-[340px] flex-col items-center justify-center rounded-3xl border border-slate-200/80 bg-white p-8 text-center shadow-sm lg:flex">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                <UtensilsCrossed className="h-7 w-7" />
              </div>
              <h3 className="mt-4 text-base font-bold text-slate-800">
                O resultado nutricional aparecerá aqui
              </h3>
              <p className="mt-1 max-w-sm text-xs text-slate-500">
                Tire uma foto, escolha uma imagem da galeria, escreva o que comeu ou some alimentos da Tabela TACO ao lado.
              </p>
            </div>
          ) : (
            <div className="space-y-4 rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6">
              {/* Result Header */}
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                        result.goalAlignment === 'ideal'
                          ? 'bg-emerald-100 text-emerald-800'
                          : result.goalAlignment === 'atencao'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-rose-100 text-rose-800'
                      }`}
                    >
                      {result.goalAlignment === 'ideal'
                        ? 'Encaixe ideal'
                        : result.goalAlignment === 'atencao'
                          ? 'Ajuste sugerido'
                          : 'Caloria elevada'}
                    </span>
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-semibold text-slate-600">
                      {SOURCE_LABELS[result.source]}
                    </span>
                  </div>
                  <input
                    type="text"
                    value={result.dishTitle}
                    onChange={(e) => setResult({ ...result, dishTitle: e.target.value })}
                    className="mt-1.5 w-full rounded-lg border border-transparent bg-transparent text-lg font-extrabold text-slate-900 hover:border-slate-200 focus:border-emerald-400 focus:bg-slate-50 focus:px-2 focus:outline-none"
                  />
                </div>

                <div className="rounded-2xl bg-slate-900 px-4 py-2 text-right text-white">
                  <p className="text-[10px] font-medium text-slate-400">Total</p>
                  <p className="text-xl font-extrabold leading-none">
                    {result.totalCalories}{' '}
                    <span className="text-xs font-semibold text-emerald-400">kcal</span>
                  </p>
                </div>
              </div>

              {/* Macros Strip */}
              <div className="grid grid-cols-3 gap-2.5">
                <div className="rounded-2xl border border-emerald-100 bg-emerald-50/70 p-3">
                  <p className="text-[11px] font-semibold text-emerald-700">Proteínas</p>
                  <p className="mt-0.5 text-lg font-extrabold text-slate-900">
                    {Math.round(result.totalProteinG)}g
                  </p>
                </div>
                <div className="rounded-2xl border border-amber-100 bg-amber-50/70 p-3">
                  <p className="text-[11px] font-semibold text-amber-700">Carboidratos</p>
                  <p className="mt-0.5 text-lg font-extrabold text-slate-900">
                    {Math.round(result.totalCarbsG)}g
                  </p>
                </div>
                <div className="rounded-2xl border border-violet-100 bg-violet-50/70 p-3">
                  <p className="text-[11px] font-semibold text-violet-700">Gorduras</p>
                  <p className="mt-0.5 text-lg font-extrabold text-slate-900">
                    {Math.round(result.totalFatG)}g
                  </p>
                </div>
              </div>

              {/* AI Coach Feedback */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5 text-xs leading-relaxed text-slate-700">
                <div className="flex items-start gap-2">
                  <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  <div>
                    <p>{result.aiFeedback}</p>
                    <p className="mt-1 font-bold text-slate-800">
                      Saldo após registrar:{' '}
                      <span className={remainingAfterMeal < 0 ? 'text-rose-600' : 'text-emerald-700'}>
                        {remainingAfterMeal >= 0
                          ? `restarão ${remainingAfterMeal} kcal hoje.`
                          : `excederá ${Math.abs(remainingAfterMeal)} kcal da meta.`}
                      </span>
                    </p>
                  </div>
                </div>
              </div>

              {/* Detected Food Items with Lossless Gram Sliders */}
              <div>
                <div className="mb-2.5 flex items-center justify-between gap-2">
                  <h3 className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wide text-slate-500">
                    <Sliders className="h-3.5 w-3.5" />
                    Itens ({result.items.length}) — ajuste as gramas
                  </h3>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setResult(null)}
                      className="rounded-lg px-2 py-1 text-xs font-semibold text-slate-500 hover:bg-slate-100"
                    >
                      Limpar
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowAddForm((v) => !v)}
                      className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-700 hover:bg-slate-200"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Item
                    </button>
                  </div>
                </div>

                {showAddForm && (
                  <form
                    onSubmit={handleAddManualItem}
                    className="mb-3 grid grid-cols-2 gap-2 rounded-2xl border border-emerald-200 bg-emerald-50/40 p-3 sm:grid-cols-6"
                  >
                    <input
                      type="text"
                      required
                      placeholder="Alimento"
                      value={newFoodName}
                      onChange={(e) => setNewFoodName(e.target.value)}
                      className="col-span-2 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs"
                    />
                    <input
                      type="number"
                      min={5}
                      value={newFoodGrams}
                      onChange={(e) => setNewFoodGrams(Number(e.target.value))}
                      placeholder="g"
                      className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                    />
                    <input
                      type="number"
                      min={0}
                      value={newFoodKcal}
                      onChange={(e) => setNewFoodKcal(Number(e.target.value))}
                      placeholder="kcal"
                      className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                    />
                    <div className="col-span-2 flex items-center gap-1.5">
                      <input
                        type="number"
                        min={0}
                        value={newFoodP}
                        onChange={(e) => setNewFoodP(Number(e.target.value))}
                        placeholder="P"
                        className="w-full rounded-xl border border-slate-200 bg-white px-2 py-1.5 text-xs"
                      />
                      <input
                        type="number"
                        min={0}
                        value={newFoodC}
                        onChange={(e) => setNewFoodC(Number(e.target.value))}
                        placeholder="C"
                        className="w-full rounded-xl border border-slate-200 bg-white px-2 py-1.5 text-xs"
                      />
                      <input
                        type="number"
                        min={0}
                        value={newFoodF}
                        onChange={(e) => setNewFoodF(Number(e.target.value))}
                        placeholder="G"
                        className="w-full rounded-xl border border-slate-200 bg-white px-2 py-1.5 text-xs"
                      />
                    </div>
                    <button
                      type="submit"
                      className="col-span-2 rounded-xl bg-emerald-600 py-1.5 text-xs font-bold text-white hover:bg-emerald-700 sm:col-span-6"
                    >
                      Incluir item
                    </button>
                  </form>
                )}

                <div className="space-y-2">
                  {result.items.map((item) => {
                    const sliderMax = Math.max(450, Math.ceil((item.portionGrams + 100) / 50) * 50);
                    return (
                      <div
                        key={item.id}
                        className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-3"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-xs font-bold text-slate-900">{item.name}</p>
                            <p className="text-[11px] text-slate-500">
                              {item.portionLabel} · P {item.proteinG}g · C {item.carbsG}g · G{' '}
                              {item.fatG}g
                            </p>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-extrabold text-slate-900">
                              {item.calories} kcal
                            </span>
                            <button
                              type="button"
                              onClick={() => handleDeleteItem(item.id)}
                              className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                              aria-label={`Remover ${item.name}`}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>

                        <div className="mt-2 flex items-center gap-3">
                          <span className="w-12 text-[11px] font-bold text-slate-600">
                            {item.portionGrams}g
                          </span>
                          <input
                            type="range"
                            min={5}
                            max={sliderMax}
                            step={5}
                            value={item.portionGrams}
                            onChange={(e) => handleScaleItem(item.id, Number(e.target.value))}
                            className="h-1.5 flex-1 cursor-pointer accent-emerald-600"
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Action Bar */}
              <div className="flex flex-col gap-2.5 border-t border-slate-100 pt-4 sm:flex-row sm:items-center">
                <button
                  type="button"
                  disabled={result.items.length === 0}
                  onClick={handleSaveAsFavorite}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-2xl border px-4 py-3 text-xs font-bold transition ${
                    favoritedToast
                      ? 'border-amber-300 bg-amber-100 text-amber-900'
                      : 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100'
                  }`}
                >
                  {favoritedToast ? (
                    <>
                      <BookmarkCheck className="h-4 w-4 text-amber-700" />
                      Favoritado!
                    </>
                  ) : (
                    <>
                      <Star className="h-4 w-4" />
                      Favoritar
                    </>
                  )}
                </button>

                {savedToast ? (
                  <div className="flex flex-1 items-center justify-between gap-2 rounded-2xl bg-emerald-50 px-4 py-2.5 text-emerald-800">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                      Salvo em {formatDateFriendly(selectedDateKey)}!
                    </span>
                    <button
                      type="button"
                      onClick={onGoToOverview}
                      className="rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
                    >
                      Ver Diário
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={result.items.length === 0}
                    onClick={handleLogToDiary}
                    className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-slate-900 px-5 py-3 text-sm font-bold text-white shadow-md transition hover:bg-slate-800 disabled:opacity-50"
                  >
                    <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                    Registrar no Diário ({result.totalCalories} kcal)
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Lazy-loaded Camera Barcode Modal */}
      {isCameraBarcodeOpen && (
        <Suspense fallback={null}>
          <BarcodeScannerModal
            isOpen={isCameraBarcodeOpen}
            onClose={() => setIsCameraBarcodeOpen(false)}
            onDetected={(ean) => handleBarcodeLookup(ean)}
          />
        </Suspense>
      )}
    </div>
  );
};
