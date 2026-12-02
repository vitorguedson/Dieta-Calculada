import React, { useMemo, useRef, useState } from 'react';
import {
  Camera,
  Upload,
  Sparkles,
  CheckCircle2,
  Plus,
  Trash2,
  AlertTriangle,
  Sliders,
  KeyRound,
  RefreshCw,
  UtensilsCrossed,
  MessageSquareText,
  ScanBarcode,
  Search,
  Star,
  BookmarkCheck,
  Loader2,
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
import { BarcodeScannerModal } from './BarcodeScannerModal';

type ScannerMode = 'photo' | 'text' | 'taco' | 'favorites';

interface PlateScannerViewProps {
  profile: UserProfile;
  dietPlan: DietPlan;
  selectedDateKey: string;
  initialMealType?: MealType;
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
  { value: 'breakfast', label: 'Café da Manhã' },
  { value: 'lunch', label: 'Almoço' },
  { value: 'post_workout', label: 'Pré / Pós-Treino' },
  { value: 'snack', label: 'Lanche' },
  { value: 'dinner', label: 'Jantar' },
];

const TEXT_QUICK_EXAMPLES = [
  'Almocei 150g de frango grelhado, 4 colheres de arroz branco, 1 concha de feijão e salada com 1 fio de azeite',
  '3 ovos mexidos, 2 fatias de pão integral, 1 banana e 1 scoop de whey',
  '150g de patinho moído, 150g de batata doce e 1 xícara de brócolis',
];

const SOURCE_LABELS: Record<MealAnalysisResult['source'], string> = {
  gemini: 'Gemini 4 Hydrogen Vision',
  'text-ai': 'Gemini 4 Texto Natural',
  'text-local': 'Parser Brasileiro TACO',
  taco: 'Tabela TACO Brasileira',
  barcode: 'Open Food Facts (EAN)',
  favorite: 'Prato Favorito',
  assistant: 'Assistente IA de Dieta',
  demo: 'Análise Demonstrativa',
  manual: 'Registro Manual',
};

export const PlateScannerView: React.FC<PlateScannerViewProps> = ({
  profile,
  dietPlan,
  selectedDateKey,
  initialMealType,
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
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [mode, setMode] = useState<ScannerMode>('photo');
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [base64Payload, setBase64Payload] = useState<{ data: string; mimeType: string } | null>(null);
  const [mealType, setMealType] = useState<MealType>(initialMealType || 'lunch');
  const [userHint, setUserHint] = useState('');
  const [naturalText, setNaturalText] = useState('');

  // TACO & Barcode state
  const [tacoQuery, setTacoQuery] = useState('');
  const [tacoCategory, setTacoCategory] = useState('Todos');
  const [barcodeInput, setBarcodeInput] = useState('');
  const [isBarcodeLoading, setIsBarcodeLoading] = useState(false);
  const [isCameraBarcodeOpen, setIsCameraBarcodeOpen] = useState(false);

  // Result & UI feedback state
  const [isAnalyzing, setIsAnalyzing] = useState(false);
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

  const filteredTaco = useMemo(
    () => searchTacoFoods(tacoQuery, tacoCategory),
    [tacoQuery, tacoCategory]
  );

  const analysisCtx = {
    profile,
    diet: dietPlan,
    consumedTodayKcal,
    consumedTodayProtein,
    apiKey,
  };

  const applyItemsToBuilder = (
    newItems: FoodItem[],
    title: string,
    source: MealAnalysisResult['source']
  ) => {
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

  const handleFileChange = (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setErrorMsg('Por favor, selecione um arquivo de imagem (JPG, PNG ou WebP).');
      return;
    }

    setErrorMsg(null);
    setResult(null);
    setSavedToast(false);
    setFavoritedToast(false);

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;
      setPreviewUrl(dataUrl);
      const commaIndex = dataUrl.indexOf(',');
      const base64 = commaIndex >= 0 ? dataUrl.slice(commaIndex + 1) : dataUrl;
      setBase64Payload({ data: base64, mimeType: file.type || 'image/jpeg' });
    };
    reader.readAsDataURL(file);
  };

  const handleAnalyzeUploadedPhoto = async () => {
    if (!base64Payload) return;
    setIsAnalyzing(true);
    setErrorMsg(null);
    setSavedToast(false);
    setFavoritedToast(false);
    try {
      const analysis = await analyzePlatePhoto(
        base64Payload.data,
        base64Payload.mimeType,
        analysisCtx,
        userHint
      );
      setResult(analysis);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? `Não foi possível analisar com a API Gemini: ${err.message}`
          : 'Erro ao analisar a foto. Verifique sua chave API ou tente novamente.'
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleSelectSample = async (preset: SampleDishPreset) => {
    setErrorMsg(null);
    setSavedToast(false);
    setFavoritedToast(false);
    setPreviewUrl(preset.imageUrl);
    setBase64Payload(null);
    setMealType(preset.mealType);
    setIsAnalyzing(true);
    try {
      const analysis = await analyzeSampleDish(preset, analysisCtx);
      setResult(analysis);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleAnalyzeNaturalText = async (overrideText?: string) => {
    const query = (overrideText ?? naturalText).trim();
    if (!query) return;
    if (overrideText) setNaturalText(overrideText);

    setIsAnalyzing(true);
    setErrorMsg(null);
    setSavedToast(false);
    setFavoritedToast(false);
    setPreviewUrl(null);
    try {
      const analysis = await analyzeNaturalTextMeal(query, analysisCtx);
      setResult(analysis);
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
          : 'Prato Montado (TACO)';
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
      }
      const currentItems = result ? [...result.items, item] : [item];
      applyItemsToBuilder(
        currentItems,
        result ? result.dishTitle : product.name,
        'barcode'
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Produto não encontrado no Open Food Facts.');
    } finally {
      setIsBarcodeLoading(false);
    }
  };

  const handleLoadFavoriteToEditor = (fav: FavoriteMeal) => {
    setMealType(fav.mealType);
    setPreviewUrl(fav.imageUrl || null);
    applyItemsToBuilder(
      fav.items.map((it, idx) => ({ ...it, id: `fav-edit-${idx}-${Date.now()}` })),
      fav.title,
      'favorite'
    );
  };

  const handleScaleItem = (itemId: string, newGrams: number) => {
    if (!result) return;
    const clampedGrams = Math.max(5, Math.min(1000, newGrams));
    const updatedItems = result.items.map((item) => {
      if (item.id !== itemId) return item;
      const ratio = clampedGrams / Math.max(1, item.portionGrams);
      return {
        ...item,
        portionGrams: clampedGrams,
        portionLabel: `~${clampedGrams}g ajustado`,
        calories: Math.round(item.calories * ratio),
        proteinG: Number((item.proteinG * ratio).toFixed(1)),
        carbsG: Number((item.carbsG * ratio).toFixed(1)),
        fatG: Number((item.fatG * ratio).toFixed(1)),
      };
    });
    const totals = recalculateMealTotals(updatedItems);
    setResult({ ...result, items: updatedItems, ...totals });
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
      imageUrl: previewUrl || undefined,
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
      imageUrl: previewUrl || undefined,
    });
    setFavoritedToast(true);
  };

  const remainingAfterMeal = result
    ? activeDailyCalorieTarget - (consumedTodayKcal + result.totalCalories)
    : activeDailyCalorieTarget - consumedTodayKcal;

  const modeTabs: { id: ScannerMode; label: string; icon: React.ReactNode; badge?: number }[] = [
    { id: 'photo', label: 'Foto por IA', icon: <Camera className="h-4 w-4" /> },
    { id: 'text', label: 'Texto Natural', icon: <MessageSquareText className="h-4 w-4" /> },
    { id: 'taco', label: 'TACO & Barras', icon: <ScanBarcode className="h-4 w-4" /> },
    {
      id: 'favorites',
      label: 'Favoritos',
      icon: <Star className="h-4 w-4" />,
      badge: favorites.length,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">
            <Camera className="h-3.5 w-3.5" />
            Vertente 1 · Foto, Texto, TACO & Código de Barras · {formatDateFriendly(selectedDateKey)}
          </span>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900">
            Registrar Refeição Inteligente
          </h1>
          <p className="text-sm text-slate-500">
            Fotografe seu prato, descreva em texto natural, busque na tabela TACO ou escaneie o código de barras — tudo sincronizado com sua meta de{' '}
            <strong className="text-slate-700">{GOAL_META[profile.goal].shortLabel}</strong>.
          </p>
        </div>

        <button
          onClick={onOpenApiKeyModal}
          className={`inline-flex items-center gap-2 self-start rounded-2xl border px-4 py-2.5 text-xs font-bold transition ${
            hasGeminiKey
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
              : 'border-slate-200 bg-white text-slate-700 shadow-xs hover:bg-slate-50'
          }`}
        >
          <KeyRound className="h-4 w-4" />
          {hasGeminiKey ? 'Gemini Vision + Texto Ativo' : 'Conectar Gemini AI'}
        </button>
      </div>

      {/* Mode Switcher Bar */}
      <div className="grid grid-cols-2 gap-2 rounded-2xl border border-slate-200/80 bg-white p-1.5 shadow-xs sm:grid-cols-4">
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
              className={`flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs font-bold transition ${
                active
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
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
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Input Panel (switches based on mode) */}
        <div className="space-y-5 lg:col-span-5">
          {/* Meal Type Selector (Shared across modes) */}
          <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm">
            <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-slate-500">
              Refeição ({formatDateFriendly(selectedDateKey)})
            </label>
            <div className="flex flex-wrap gap-1.5">
              {MEAL_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setMealType(opt.value)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                    mealType === opt.value
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {/* MODE 1: PHOTO AI */}
            {mode === 'photo' && (
              <div className="mt-4 space-y-4">
                <div
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    handleFileChange(e.dataTransfer.files?.[0]);
                  }}
                  className="relative overflow-hidden rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 transition hover:border-emerald-400"
                >
                  {previewUrl ? (
                    <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-900">
                      <img
                        src={previewUrl}
                        alt="Prévia do prato"
                        className="h-full w-full object-cover"
                      />
                      {isAnalyzing && (
                        <div className="absolute inset-0 bg-slate-950/45 backdrop-blur-[1px]">
                          <div className="animate-scanline absolute inset-x-0 top-0 h-1 bg-emerald-400 shadow-[0_0_20px_4px_rgba(52,211,153,0.9)]" />
                          <div className="flex h-full flex-col items-center justify-center text-white">
                            <Sparkles className="h-8 w-8 animate-pulse text-emerald-400" />
                            <p className="mt-2 text-sm font-bold">Identificando alimentos...</p>
                          </div>
                        </div>
                      )}
                      <button
                        onClick={() => fileInputRef.current?.click()}
                        className="absolute right-3 bottom-3 inline-flex items-center gap-1.5 rounded-xl bg-slate-900/85 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-sm transition hover:bg-slate-900"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                        Trocar foto
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="flex aspect-[4/3] w-full flex-col items-center justify-center p-6 text-center"
                    >
                      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700 shadow-xs">
                        <Upload className="h-6 w-6" />
                      </div>
                      <p className="mt-4 text-sm font-bold text-slate-900">
                        Envie ou tire uma foto do seu prato
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        Arraste uma imagem aqui ou clique para abrir câmera/galeria
                      </p>
                    </button>
                  )}

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    capture="environment"
                    className="hidden"
                    onChange={(e) => handleFileChange(e.target.files?.[0])}
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Detalhes extras para a IA (opcional)
                  </label>
                  <input
                    type="text"
                    value={userHint}
                    onChange={(e) => setUserHint(e.target.value)}
                    placeholder="Ex: frango na airfryer, azeite na salada, arroz integral..."
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none"
                  />
                </div>

                {base64Payload && (
                  <button
                    type="button"
                    disabled={isAnalyzing}
                    onClick={handleAnalyzeUploadedPhoto}
                    className="flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white shadow-md shadow-emerald-600/20 transition hover:bg-emerald-700 disabled:opacity-60"
                  >
                    <Sparkles className="h-4 w-4" />
                    {isAnalyzing
                      ? 'Calculando calorias...'
                      : hasGeminiKey
                        ? 'Calcular Calorias com Gemini AI'
                        : 'Estimar Calorias (Modo Demonstração)'}
                  </button>
                )}
              </div>
            )}

            {/* MODE 2: NATURAL TEXT ("Chat rápido de registro") */}
            {mode === 'text' && (
              <div className="mt-4 space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-slate-700">
                    Descreva o que você comeu naturalmente
                  </label>
                  <textarea
                    rows={4}
                    value={naturalText}
                    onChange={(e) => setNaturalText(e.target.value)}
                    placeholder='Ex: "Almocei 150g de frango grelhado, 4 colheres de arroz branco, 1 concha de feijão e salada com azeite"'
                    className="w-full rounded-2xl border border-slate-200 bg-slate-50 p-3.5 text-sm text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                  />
                  <p className="mt-1.5 text-[11px] text-slate-500">
                    {hasGeminiKey
                      ? 'Usando Gemini 4 Hydrogen com saída validada em Zod.'
                      : 'Funciona imediatamente offline usando nosso Parser Brasileiro TACO (ou conecte Gemini para pratos complexos).'}
                  </p>
                </div>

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
                  {isAnalyzing ? 'Interpretando refeição...' : 'Calcular Calorias do Texto'}
                </button>

                <div className="space-y-2 pt-1">
                  <p className="text-[11px] font-bold uppercase tracking-wide text-slate-400">
                    Exemplos prontos (1 clique)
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

            {/* MODE 3: TACO DATABASE & BARCODE SCANNER (OPEN FOOD FACTS) */}
            {mode === 'taco' && (
              <div className="mt-4 space-y-4">
                {/* Barcode Lookup Box */}
                <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/50 p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 text-xs font-extrabold text-emerald-900">
                      <ScanBarcode className="h-4 w-4 text-emerald-600" />
                      Código de Barras (Open Food Facts)
                    </span>
                    <button
                      type="button"
                      onClick={() => setIsCameraBarcodeOpen(true)}
                      className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white shadow-xs hover:bg-emerald-700"
                    >
                      <Camera className="h-3.5 w-3.5" />
                      Abrir câmera
                    </button>
                  </div>

                  <div className="mt-2.5 flex gap-2">
                    <input
                      type="text"
                      value={barcodeInput}
                      onChange={(e) => setBarcodeInput(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleBarcodeLookup()}
                      placeholder="Digite o código EAN (ex: 7896005800027)"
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

                {/* TACO Search */}
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-slate-700">
                    Tabela TACO Oficial (NEPA/UNICAMP · {OFFICIAL_TACO_COUNT} alimentos + Fit)
                  </label>
                  <div className="relative">
                    <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      value={tacoQuery}
                      onChange={(e) => setTacoQuery(e.target.value)}
                      placeholder="Buscar qualquer alimento brasileiro (frango, açaí, couve, feijão, tapioca...)"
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

                  <div className="mt-2.5 max-h-72 space-y-1.5 overflow-y-auto pr-1">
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
                              {food.tacoId ? ` · TACO #${food.tacoId}` : ''}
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
                        Nenhum alimento encontrado na busca local.
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* MODE 4: FAVORITES ("Comer Novamente") */}
            {mode === 'favorites' && (
              <div className="mt-4 space-y-3">
                <p className="text-xs text-slate-500">
                  Salve qualquer prato analisado com a estrela ★ para relançar em <strong>1 clique</strong> durante a semana.
                </p>

                {favorites.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-6 text-center">
                    <Star className="mx-auto h-8 w-8 text-amber-400" />
                    <p className="mt-2 text-xs font-bold text-slate-700">
                      Nenhum prato favorito salvo ainda
                    </p>
                    <p className="mt-1 text-[11px] text-slate-500">
                      Analise um prato por foto, texto ou TACO e clique em <strong>Favoritar</strong>.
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
                            <p className="mt-0.5 truncate text-[11px] text-slate-500">
                              {fav.items.map((i) => i.name).join(', ')}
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
                        <div className="mt-3 flex gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              onLogFavorite(fav);
                              setSavedToast(true);
                            }}
                            className="flex-1 rounded-xl bg-slate-900 py-2 text-xs font-bold text-white hover:bg-slate-800"
                          >
                            Comer Novamente (1 clique)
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
              <div className="mt-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}
          </div>

          {/* 1-Click Sample Dishes (shown in photo mode) */}
          {mode === 'photo' && (
            <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900">
                  Testar agora com pratos reais de exemplo
                </h3>
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
                  1 clique
                </span>
              </div>
              <div className="mt-3 grid grid-cols-1 gap-2.5">
                {SAMPLE_DISHES.map((dish) => (
                  <button
                    key={dish.id}
                    type="button"
                    disabled={isAnalyzing}
                    onClick={() => handleSelectSample(dish)}
                    className="group flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-2.5 text-left transition hover:border-emerald-300 hover:bg-emerald-50/50"
                  >
                    <img
                      src={dish.imageUrl}
                      alt={dish.name}
                      className="h-14 w-14 shrink-0 rounded-xl bg-slate-200 object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-bold text-slate-900 group-hover:text-emerald-800">
                        {dish.name}
                      </p>
                      <p className="truncate text-[11px] text-slate-500">{dish.subtitle}</p>
                    </div>
                    <span className="shrink-0 rounded-lg bg-white px-2.5 py-1 text-[11px] font-bold text-emerald-700 shadow-2xs">
                      Analisar
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right: Nutritional Breakdown + Interactive Portion Tuning */}
        <div className="lg:col-span-7">
          {!result ? (
            <div className="flex h-full min-h-[420px] flex-col items-center justify-center rounded-3xl border border-slate-200/80 bg-white p-8 text-center shadow-sm">
              <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-slate-100 text-slate-400">
                <UtensilsCrossed className="h-8 w-8" />
              </div>
              <h3 className="mt-4 text-lg font-bold text-slate-800">
                Monte ou analise sua refeição ao lado
              </h3>
              <p className="mt-2 max-w-md text-sm text-slate-500">
                Escolha entre <strong>Foto por IA</strong>, <strong>Texto Natural</strong>,{' '}
                <strong>Tabela TACO / Código de Barras</strong> ou seus <strong>Favoritos</strong>. Depois você ainda pode ajustar cada grama nos sliders e salvar como favorito!
              </p>
              <div className="mt-6 grid w-full max-w-md grid-cols-3 gap-3 text-left">
                <div className="rounded-2xl bg-slate-50 p-3">
                  <p className="text-[11px] font-semibold text-slate-400">
                    Meta ({formatDateFriendly(selectedDateKey)})
                  </p>
                  <p className="mt-0.5 text-sm font-extrabold text-slate-900">
                    {activeDailyCalorieTarget} kcal
                  </p>
                </div>
                <div className="rounded-2xl bg-slate-50 p-3">
                  <p className="text-[11px] font-semibold text-slate-400">Consumido</p>
                  <p className="mt-0.5 text-sm font-extrabold text-emerald-700">
                    {consumedTodayKcal} kcal
                  </p>
                </div>
                <div className="rounded-2xl bg-slate-50 p-3">
                  <p className="text-[11px] font-semibold text-slate-400">Saldo Atual</p>
                  <p className="mt-0.5 text-sm font-extrabold text-slate-900">
                    {activeDailyCalorieTarget - consumedTodayKcal} kcal
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-5 rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm">
              {/* Result Header */}
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-bold ${
                        result.goalAlignment === 'ideal'
                          ? 'bg-emerald-100 text-emerald-800'
                          : result.goalAlignment === 'atencao'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-rose-100 text-rose-800'
                      }`}
                    >
                      {result.goalAlignment === 'ideal'
                        ? 'Encaixe ideal no seu objetivo'
                        : result.goalAlignment === 'atencao'
                          ? 'Ajuste sugerido nos macros'
                          : 'Atenção: caloria elevada'}
                    </span>
                    <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-600">
                      {SOURCE_LABELS[result.source]}
                    </span>
                  </div>
                  <input
                    type="text"
                    value={result.dishTitle}
                    onChange={(e) => setResult({ ...result, dishTitle: e.target.value })}
                    className="mt-2 w-full rounded-lg border border-transparent bg-transparent text-xl font-extrabold text-slate-900 hover:border-slate-200 focus:border-emerald-400 focus:bg-slate-50 focus:px-2 focus:outline-none"
                  />
                </div>

                <div className="rounded-2xl bg-slate-900 px-4 py-2.5 text-right text-white">
                  <p className="text-[11px] font-medium text-slate-400">Total do Prato</p>
                  <p className="text-2xl font-extrabold leading-none">
                    {result.totalCalories}{' '}
                    <span className="text-xs font-semibold text-emerald-400">kcal</span>
                  </p>
                </div>
              </div>

              {/* Macros Summary Strip */}
              <div className="grid grid-cols-3 gap-3">
                <div className="rounded-2xl border border-emerald-100 bg-emerald-50/70 p-3.5">
                  <p className="text-xs font-semibold text-emerald-700">Proteínas</p>
                  <p className="mt-1 text-xl font-extrabold text-slate-900">
                    {Math.round(result.totalProteinG)}g
                  </p>
                  <p className="text-[11px] text-emerald-700/80">
                    {Math.round((result.totalProteinG / dietPlan.proteinG) * 100)}% da meta diária
                  </p>
                </div>
                <div className="rounded-2xl border border-amber-100 bg-amber-50/70 p-3.5">
                  <p className="text-xs font-semibold text-amber-700">Carboidratos</p>
                  <p className="mt-1 text-xl font-extrabold text-slate-900">
                    {Math.round(result.totalCarbsG)}g
                  </p>
                  <p className="text-[11px] text-amber-700/80">
                    {Math.round((result.totalCarbsG / dietPlan.carbsG) * 100)}% da meta diária
                  </p>
                </div>
                <div className="rounded-2xl border border-violet-100 bg-violet-50/70 p-3.5">
                  <p className="text-xs font-semibold text-violet-700">Gorduras</p>
                  <p className="mt-1 text-xl font-extrabold text-slate-900">
                    {Math.round(result.totalFatG)}g
                  </p>
                  <p className="text-[11px] text-violet-700/80">
                    {Math.round((result.totalFatG / dietPlan.fatG) * 100)}% da meta diária
                  </p>
                </div>
              </div>

              {/* AI Coach Feedback */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <div className="flex items-start gap-2.5">
                  <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  <div className="text-xs leading-relaxed text-slate-700">
                    <p className="font-bold text-slate-900">
                      Parecer integrado ao seu plano de {GOAL_META[profile.goal].shortLabel}
                    </p>
                    <p className="mt-1">{result.aiFeedback}</p>
                    <p className="mt-2 font-semibold text-slate-600">
                      Impacto no saldo ({formatDateFriendly(selectedDateKey)}):{' '}
                      <span className={remainingAfterMeal < 0 ? 'text-rose-600' : 'text-emerald-700'}>
                        {remainingAfterMeal >= 0
                          ? `restarão ${remainingAfterMeal} kcal após registrar este prato.`
                          : `excederá em ${Math.abs(remainingAfterMeal)} kcal sua meta do dia.`}
                      </span>
                    </p>
                  </div>
                </div>
              </div>

              {/* Detected Food Items with Live Gram Adjustment */}
              <div>
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <h3 className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
                    <Sliders className="h-4 w-4 text-slate-400" />
                    Itens do Prato ({result.items.length})
                  </h3>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setResult(null)}
                      className="rounded-lg px-2.5 py-1 text-xs font-semibold text-slate-500 hover:bg-slate-100"
                    >
                      Limpar
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowAddForm((v) => !v)}
                      className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-700 hover:bg-slate-200"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Manual
                    </button>
                  </div>
                </div>

                {showAddForm && (
                  <form
                    onSubmit={handleAddManualItem}
                    className="mb-4 grid grid-cols-2 gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50/40 p-3.5 sm:grid-cols-6"
                  >
                    <input
                      type="text"
                      required
                      placeholder="Nome do alimento"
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
                      title="Peso (g)"
                      className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                    />
                    <input
                      type="number"
                      min={0}
                      value={newFoodKcal}
                      onChange={(e) => setNewFoodKcal(Number(e.target.value))}
                      placeholder="kcal"
                      title="Calorias"
                      className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                    />
                    <div className="col-span-2 flex items-center gap-1.5">
                      <input
                        type="number"
                        min={0}
                        value={newFoodP}
                        onChange={(e) => setNewFoodP(Number(e.target.value))}
                        placeholder="P"
                        title="Proteína (g)"
                        className="w-full rounded-xl border border-slate-200 bg-white px-2 py-1.5 text-xs"
                      />
                      <input
                        type="number"
                        min={0}
                        value={newFoodC}
                        onChange={(e) => setNewFoodC(Number(e.target.value))}
                        placeholder="C"
                        title="Carboidrato (g)"
                        className="w-full rounded-xl border border-slate-200 bg-white px-2 py-1.5 text-xs"
                      />
                      <input
                        type="number"
                        min={0}
                        value={newFoodF}
                        onChange={(e) => setNewFoodF(Number(e.target.value))}
                        placeholder="G"
                        title="Gordura (g)"
                        className="w-full rounded-xl border border-slate-200 bg-white px-2 py-1.5 text-xs"
                      />
                    </div>
                    <button
                      type="submit"
                      className="col-span-2 rounded-xl bg-emerald-600 py-1.5 text-xs font-bold text-white hover:bg-emerald-700 sm:col-span-6"
                    >
                      Confirmar inclusão no prato
                    </button>
                  </form>
                )}

                <div className="space-y-2.5">
                  {result.items.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-3.5"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-sm font-bold text-slate-900">{item.name}</p>
                          <p className="text-xs text-slate-500">
                            {item.portionLabel} · P {item.proteinG}g · C {item.carbsG}g · G{' '}
                            {item.fatG}g
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-extrabold text-slate-900">
                            {item.calories} kcal
                          </span>
                          <button
                            type="button"
                            onClick={() => handleDeleteItem(item.id)}
                            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                            aria-label={`Remover ${item.name}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>

                      <div className="mt-2.5 flex items-center gap-3">
                        <span className="w-14 text-[11px] font-semibold text-slate-500">
                          {item.portionGrams} g
                        </span>
                        <input
                          type="range"
                          min={10}
                          max={400}
                          step={5}
                          value={Math.min(400, item.portionGrams)}
                          onChange={(e) => handleScaleItem(item.id, Number(e.target.value))}
                          className="h-1.5 flex-1 cursor-pointer accent-emerald-600"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Action Bar: Favorite + Save to Diary */}
              <div className="flex flex-col gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center">
                <button
                  type="button"
                  disabled={result.items.length === 0}
                  onClick={handleSaveAsFavorite}
                  className={`inline-flex items-center justify-center gap-2 rounded-2xl border px-4 py-3.5 text-xs font-bold transition ${
                    favoritedToast
                      ? 'border-amber-300 bg-amber-100 text-amber-900'
                      : 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100'
                  }`}
                >
                  {favoritedToast ? (
                    <>
                      <BookmarkCheck className="h-4 w-4 text-amber-700" />
                      Salvo nos Favoritos!
                    </>
                  ) : (
                    <>
                      <Star className="h-4 w-4" />
                      Salvar Favorito
                    </>
                  )}
                </button>

                {savedToast ? (
                  <div className="flex flex-1 flex-wrap items-center justify-between gap-3 rounded-2xl bg-emerald-50 px-4 py-3 text-emerald-800">
                    <span className="inline-flex items-center gap-2 text-xs font-bold">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                      Registrado em {formatDateFriendly(selectedDateKey)}!
                    </span>
                    <button
                      type="button"
                      onClick={onGoToOverview}
                      className="rounded-xl bg-emerald-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
                    >
                      Ver no Resumo
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={result.items.length === 0}
                    onClick={handleLogToDiary}
                    className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-slate-900 px-6 py-3.5 text-sm font-bold text-white shadow-md transition hover:bg-slate-800 disabled:opacity-50"
                  >
                    <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                    Registrar Prato ({result.totalCalories} kcal)
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Camera Barcode Modal */}
      <BarcodeScannerModal
        isOpen={isCameraBarcodeOpen}
        onClose={() => setIsCameraBarcodeOpen(false)}
        onDetected={(ean) => handleBarcodeLookup(ean)}
      />
    </div>
  );
};
