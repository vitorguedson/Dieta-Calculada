import React, { useRef, useState } from 'react';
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
} from 'lucide-react';
import { DietPlan, FoodItem, MealAnalysisResult, MealLog, MealType, UserProfile } from '../types';
import {
  SAMPLE_DISHES,
  SampleDishPreset,
  analyzePlatePhoto,
  analyzeSampleDish,
  recalculateMealTotals,
} from '../services/geminiFoodAnalyzer';
import { GOAL_META } from '../engine/nutritionEngine';

interface PlateScannerViewProps {
  profile: UserProfile;
  dietPlan: DietPlan;
  consumedTodayKcal: number;
  consumedTodayProtein: number;
  activeDailyCalorieTarget: number;
  apiKey: string;
  hasGeminiKey: boolean;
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

export const PlateScannerView: React.FC<PlateScannerViewProps> = ({
  profile,
  dietPlan,
  consumedTodayKcal,
  consumedTodayProtein,
  activeDailyCalorieTarget,
  apiKey,
  hasGeminiKey,
  onOpenApiKeyModal,
  onSaveMeal,
  onGoToOverview,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [base64Payload, setBase64Payload] = useState<{ data: string; mimeType: string } | null>(null);
  const [mealType, setMealType] = useState<MealType>('lunch');
  const [userHint, setUserHint] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<MealAnalysisResult | null>(null);
  const [savedToast, setSavedToast] = useState(false);

  // Quick manual food adder state
  const [showAddForm, setShowAddForm] = useState(false);
  const [newFoodName, setNewFoodName] = useState('');
  const [newFoodGrams, setNewFoodGrams] = useState(100);
  const [newFoodKcal, setNewFoodKcal] = useState(140);
  const [newFoodP, setNewFoodP] = useState(12);
  const [newFoodC, setNewFoodC] = useState(15);
  const [newFoodF, setNewFoodF] = useState(4);

  const handleFileChange = (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setErrorMsg('Por favor, selecione um arquivo de imagem (JPG, PNG ou WebP).');
      return;
    }

    setErrorMsg(null);
    setResult(null);
    setSavedToast(false);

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
    try {
      const analysis = await analyzePlatePhoto(
        base64Payload.data,
        base64Payload.mimeType,
        {
          profile,
          diet: dietPlan,
          consumedTodayKcal,
          consumedTodayProtein,
          apiKey,
        },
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
    setPreviewUrl(preset.imageUrl);
    setBase64Payload(null);
    setMealType(preset.mealType);
    setIsAnalyzing(true);
    try {
      const analysis = await analyzeSampleDish(preset, {
        profile,
        diet: dietPlan,
        consumedTodayKcal,
        consumedTodayProtein,
        apiKey,
      });
      setResult(analysis);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleScaleItem = (itemId: string, newGrams: number) => {
    if (!result) return;
    const clampedGrams = Math.max(10, Math.min(1000, newGrams));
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
    if (!result || !newFoodName.trim()) return;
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
    const updatedItems = [...result.items, newItem];
    const totals = recalculateMealTotals(updatedItems);
    setResult({ ...result, items: updatedItems, ...totals });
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

  const remainingAfterMeal = result
    ? activeDailyCalorieTarget - (consumedTodayKcal + result.totalCalories)
    : activeDailyCalorieTarget - consumedTodayKcal;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">
            <Camera className="h-3.5 w-3.5" />
            Vertente 1 · Visão Computacional
          </span>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900">
            Contador de Calorias pela Foto do Prato
          </h1>
          <p className="text-sm text-slate-500">
            Fotografe ou envie sua refeição para identificar alimentos, estimar macros e abater automaticamente da sua meta de{' '}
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
          {hasGeminiKey ? 'Gemini Vision Ativo' : 'Conectar Gemini API (Opcional)'}
        </button>
      </div>

      {/* Main Two-Column Scanner Workspace */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Upload / Camera + Sample Presets */}
        <div className="space-y-5 lg:col-span-5">
          <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm">
            {/* Upload Dropzone / Preview */}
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
                        <p className="mt-2 text-sm font-bold">Identificando alimentos e porções...</p>
                        <p className="text-xs text-slate-300">
                          Cruzando com sua meta de {activeDailyCalorieTarget} kcal
                        </p>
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
                  <span className="mt-3 rounded-full bg-white px-3 py-1 text-[11px] font-semibold text-slate-600 shadow-2xs">
                    JPG · PNG · WebP
                  </span>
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

            {/* Meal type + optional hint */}
            <div className="mt-4 space-y-3">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-600">
                  Qual refeição é essa?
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
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Detalhes extras (opcional)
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

              {errorMsg && (
                <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}
            </div>
          </div>

          {/* 1-Click Sample Dishes */}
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
        </div>

        {/* Right: Nutritional Breakdown + Interactive Portion Tuning */}
        <div className="lg:col-span-7">
          {!result ? (
            <div className="flex h-full min-h-[420px] flex-col items-center justify-center rounded-3xl border border-slate-200/80 bg-white p-8 text-center shadow-sm">
              <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-slate-100 text-slate-400">
                <UtensilsCrossed className="h-8 w-8" />
              </div>
              <h3 className="mt-4 text-lg font-bold text-slate-800">
                Aguardando a foto do seu prato
              </h3>
              <p className="mt-2 max-w-md text-sm text-slate-500">
                Envie uma imagem ao lado ou clique em um dos <strong>3 pratos de exemplo</strong> para ver o detalhamento por alimento, ajuste fino de gramas e impacto imediato na sua dieta e treino.
              </p>
              <div className="mt-6 grid w-full max-w-md grid-cols-3 gap-3 text-left">
                <div className="rounded-2xl bg-slate-50 p-3">
                  <p className="text-[11px] font-semibold text-slate-400">Meta de Hoje</p>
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
                      {result.source === 'gemini' ? 'Gemini 4 Hydrogen Vision' : 'Análise Demonstrativa'}
                    </span>
                  </div>
                  <h2 className="mt-2 text-xl font-extrabold text-slate-900">{result.dishTitle}</h2>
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

              {/* AI Coach Feedback connecting to Diet & Training */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <div className="flex items-start gap-2.5">
                  <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  <div className="text-xs leading-relaxed text-slate-700">
                    <p className="font-bold text-slate-900">
                      Parecer integrado ao seu plano de {GOAL_META[profile.goal].shortLabel}
                    </p>
                    <p className="mt-1">{result.aiFeedback}</p>
                    <p className="mt-2 font-semibold text-slate-600">
                      Impacto no saldo de hoje:{' '}
                      <span className={remainingAfterMeal < 0 ? 'text-rose-600' : 'text-emerald-700'}>
                        {remainingAfterMeal >= 0
                          ? `restarão ${remainingAfterMeal} kcal após registrar este prato.`
                          : `excederá em ${Math.abs(remainingAfterMeal)} kcal sua meta de hoje.`}
                      </span>
                    </p>
                  </div>
                </div>
              </div>

              {/* Detected Food Items with Live Gram Adjustment */}
              <div>
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
                    <Sliders className="h-4 w-4 text-slate-400" />
                    Alimentos Detectados (ajuste a gramagem se quiser)
                  </h3>
                  <button
                    type="button"
                    onClick={() => setShowAddForm((v) => !v)}
                    className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-700 hover:bg-slate-200"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Adicionar item
                  </button>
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
                      className="col-span-2 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs sm:col-span-2"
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

                      {/* Quick Gram Adjuster Slider */}
                      <div className="mt-2.5 flex items-center gap-3">
                        <span className="w-14 text-[11px] font-semibold text-slate-500">
                          {item.portionGrams} g
                        </span>
                        <input
                          type="range"
                          min={20}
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

              {/* Action Bar */}
              <div className="flex flex-col gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
                {savedToast ? (
                  <div className="flex flex-1 flex-wrap items-center justify-between gap-3 rounded-2xl bg-emerald-50 px-4 py-3 text-emerald-800">
                    <span className="inline-flex items-center gap-2 text-xs font-bold">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                      Prato registrado no seu diário de hoje!
                    </span>
                    <button
                      type="button"
                      onClick={onGoToOverview}
                      className="rounded-xl bg-emerald-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
                    >
                      Ver no Resumo do Dia
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={result.items.length === 0}
                    onClick={handleLogToDiary}
                    className="flex w-full items-center justify-center gap-2 rounded-2xl bg-slate-900 px-6 py-3.5 text-sm font-bold text-white shadow-md transition hover:bg-slate-800 disabled:opacity-50"
                  >
                    <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                    Registrar Prato no Diário ({result.totalCalories} kcal)
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
