import React, { Suspense, lazy, useRef, useState } from 'react';
import {
  Home,
  Camera,
  Utensils,
  Dumbbell,
  TrendingUp,
  Flame,
  Settings2,
  Bot,
  Loader2,
  Plus,
  KeyRound,
} from 'lucide-react';
import { ActiveTab, MealLog, MealType } from './types';
import { useAppState } from './hooks/useAppState';
import { getActiveProviderStatus } from './services/aiAssistantService';
import { OverviewHub } from './components/OverviewHub';
import { PlateScannerView, ScannerMode } from './components/PlateScannerView';
import { QuickLogAction, QuickLogSheet } from './components/QuickLogSheet';

const DietCalculatorView = lazy(() =>
  import('./components/DietCalculatorView').then((m) => ({ default: m.DietCalculatorView }))
);
const TrainingStyleView = lazy(() =>
  import('./components/TrainingStyleView').then((m) => ({ default: m.TrainingStyleView }))
);
const ProgressAnalyticsView = lazy(() =>
  import('./components/ProgressAnalyticsView').then((m) => ({ default: m.ProgressAnalyticsView }))
);
const ApiKeyModal = lazy(() =>
  import('./components/ApiKeyModal').then((m) => ({ default: m.ApiKeyModal }))
);
const DietAiAssistantModal = lazy(() =>
  import('./components/DietAiAssistantModal').then((m) => ({ default: m.DietAiAssistantModal }))
);

const DESKTOP_NAV: {
  id: ActiveTab;
  label: string;
  subtitle: string;
  icon: React.ReactNode;
}[] = [
  {
    id: 'overview',
    label: 'Início',
    subtitle: 'Calorias & Anéis',
    icon: <Home className="h-5 w-5" />,
  },
  {
    id: 'scanner',
    label: 'Escanear & TACO',
    subtitle: 'Foto · Galeria · EAN',
    icon: <Camera className="h-5 w-5" />,
  },
  {
    id: 'diet',
    label: 'Minha Dieta',
    subtitle: 'Metas & Cardápio',
    icon: <Utensils className="h-5 w-5" />,
  },
  {
    id: 'progress',
    label: 'Progresso',
    subtitle: 'Peso & Tendência',
    icon: <TrendingUp className="h-5 w-5" />,
  },
  {
    id: 'training',
    label: 'Treino Ideal',
    subtitle: 'Relação com Dieta',
    icon: <Dumbbell className="h-5 w-5" />,
  },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('overview');
  const [scannerMealType, setScannerMealType] = useState<MealType>('lunch');
  const [scannerMode, setScannerMode] = useState<ScannerMode>('photo');
  const [pendingPhotoFile, setPendingPhotoFile] = useState<File | null>(null);
  const [isQuickLogOpen, setIsQuickLogOpen] = useState(false);
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);
  const [isAssistantOpen, setIsAssistantOpen] = useState(false);

  // Global iOS/Android-safe file inputs triggered synchronously on tap inside QuickLogSheet!
  const quickCameraInputRef = useRef<HTMLInputElement | null>(null);
  const quickGalleryInputRef = useRef<HTMLInputElement | null>(null);

  const {
    todayKey,
    selectedDateKey,
    setSelectedDateKey,
    profile,
    updateProfile,
    dietPlan,
    trainingPlan,
    dailyGuidance,
    meals,
    todayMeals,
    todayTotals,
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
    waterCupsToday,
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
    canInstallPwa,
    promptPwaInstall,
  } = useAppState();

  const providerStatus = getActiveProviderStatus(aiConfig);
  const kcalPct = Math.min(100, Math.round((todayTotals.calories / activeDailyCalorieTarget) * 100));

  const handleFavoriteFromMeal = (meal: MealLog) => {
    saveFavoriteMeal({
      title: meal.dishTitle,
      mealType: meal.mealType,
      items: meal.items,
      totalCalories: meal.totalCalories,
      totalProteinG: meal.totalProteinG,
      totalCarbsG: meal.totalCarbsG,
      totalFatG: meal.totalFatG,
      imageUrl: meal.imageUrl,
    });
  };

  const handleOpenScannerForMealType = (mt: MealType) => {
    setScannerMealType(mt);
    setScannerMode('photo');
    setActiveTab('scanner');
  };

  const handleQuickAction = (action: QuickLogAction) => {
    if (action === 'camera') {
      quickCameraInputRef.current?.click();
      return;
    }
    if (action === 'gallery') {
      quickGalleryInputRef.current?.click();
      return;
    }
    if (action === 'taco') {
      setScannerMode('taco');
      setActiveTab('scanner');
      return;
    }
    setScannerMode('text');
    setActiveTab('scanner');
  };

  const handleGlobalFilePicked = (file: File | undefined) => {
    if (!file) return;
    setPendingPhotoFile(file);
    setScannerMode('photo');
    setActiveTab('scanner');
  };

  const tabFallback = (
    <div className="flex min-h-[280px] items-center justify-center">
      <Loader2 className="h-6 w-6 animate-spin text-slate-900" />
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F6F6F8] text-slate-950">
      {/* Hidden Global Camera & Gallery Inputs (Synchronous user-gesture safe for iOS/Android!) */}
      <input
        ref={quickCameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          handleGlobalFilePicked(f);
        }}
      />
      <input
        ref={quickGalleryInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          handleGlobalFilePicked(f);
        }}
      />

      {/* Desktop Minimalist Cal AI Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-68 flex-col border-r border-slate-200/70 bg-white px-5 py-6 lg:flex">
        <div className="flex items-center gap-2.5 px-1">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-slate-950 text-white shadow-sm">
            <Flame className="h-5 w-5 fill-white" />
          </div>
          <div>
            <span className="block text-base font-extrabold tracking-tight text-slate-950">
              Dieta Calculada
            </span>
            <span className="block text-[11px] font-medium text-slate-400">
              Estilo Cal AI · Base TACO
            </span>
          </div>
        </div>

        {/* Big Desktop + Button */}
        <button
          type="button"
          onClick={() => setIsQuickLogOpen(true)}
          className="mt-6 flex w-full items-center justify-center gap-2 rounded-2xl bg-slate-950 py-3 text-xs font-extrabold text-white shadow-md transition hover:bg-slate-800"
        >
          <Plus className="h-4 w-4 stroke-[2.8]" />
          Registrar Refeição
        </button>

        <nav className="mt-5 flex-1 space-y-1">
          {DESKTOP_NAV.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`flex w-full items-center gap-3 rounded-2xl px-3.5 py-2.5 text-left transition ${
                  active
                    ? 'bg-slate-100 text-slate-950 font-extrabold'
                    : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                {item.icon}
                <div>
                  <span className="block text-sm font-bold leading-tight">{item.label}</span>
                  <span className="block text-[11px] text-slate-400">{item.subtitle}</span>
                </div>
              </button>
            );
          })}
        </nav>

        <div className="space-y-2.5 rounded-3xl border border-slate-200/70 bg-[#F6F6F8] p-4">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-slate-900">{todayTotals.calories} kcal</span>
            <span className="text-slate-400">/ {activeDailyCalorieTarget}</span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
            <div
              className="h-full rounded-full bg-slate-950 transition-all duration-500"
              style={{ width: `${kcalPct}%` }}
            />
          </div>

          <button
            type="button"
            onClick={() => setIsAssistantOpen(true)}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-900 transition hover:bg-slate-100"
          >
            <Bot className="h-3.5 w-3.5" />
            Chat Assistente IA
          </button>

          <button
            onClick={() => setIsSettingsModalOpen(true)}
            className={`flex w-full items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition ${
              providerStatus.isConfigured
                ? 'bg-emerald-100 text-emerald-900'
                : 'bg-amber-100 text-amber-950 hover:bg-amber-200'
            }`}
          >
            <KeyRound className="h-3.5 w-3.5" />
            {providerStatus.isConfigured ? providerStatus.label : 'Colar Chave Gemini'}
          </button>
        </div>
      </aside>

      {/* Signature Cal AI Minimal Mobile Top Header */}
      <header className="sticky top-0 z-20 flex items-center justify-between bg-[#F6F6F8]/90 px-4 py-3 backdrop-blur-md lg:hidden">
        <div className="flex items-center gap-2">
          <Flame className="h-6 w-6 fill-slate-950 text-slate-950" />
          <span className="text-lg font-extrabold tracking-tight text-slate-950">
            Dieta Calculada
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          {!hasGeminiKey && (
            <button
              onClick={() => setIsSettingsModalOpen(true)}
              className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-[11px] font-extrabold text-amber-950"
            >
              <KeyRound className="h-3 w-3" />
              Chave IA
            </button>
          )}
          <button
            onClick={() => setIsAssistantOpen(true)}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-slate-900 shadow-2xs ring-1 ring-slate-200/80"
            aria-label="Abrir Assistente IA"
          >
            <Bot className="h-4 w-4" />
          </button>
          <button
            onClick={() => setIsSettingsModalOpen(true)}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-slate-900 shadow-2xs ring-1 ring-slate-200/80"
            aria-label="Configurações e Chave Gemini"
          >
            <Settings2 className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="mx-auto max-w-5xl px-3.5 pt-1 pb-28 sm:px-6 sm:pt-5 lg:pr-8 lg:pb-12 lg:pl-76">
        {activeTab === 'overview' && (
          <OverviewHub
            profile={profile}
            onUpdateGoal={(goal) => updateProfile({ goal })}
            dietPlan={dietPlan}
            trainingPlan={trainingPlan}
            dailyGuidance={dailyGuidance}
            todayKey={todayKey}
            selectedDateKey={selectedDateKey}
            onSelectDateKey={setSelectedDateKey}
            todayMeals={todayMeals}
            todayTotals={todayTotals}
            favorites={favorites}
            onLogFavorite={logFavoriteMeal}
            onFavoriteFromMeal={handleFavoriteFromMeal}
            onQuickLogRecommendation={(rec) => quickLogRecommendation(rec, 'snack')}
            activeDailyCalorieTarget={activeDailyCalorieTarget}
            isTrainingDay={isTrainingDay}
            onToggleTrainingDay={setIsTrainingDay}
            waterCupsToday={waterCupsToday}
            onUpdateWater={updateWaterCups}
            onRemoveMeal={removeMealLog}
            homeLayout={homeLayout}
            onToggleHomeWidget={toggleHomeWidget}
            onMoveHomeWidget={moveHomeWidget}
            onResetHomeLayout={resetHomeLayout}
            onNavigate={setActiveTab}
            onOpenScannerForMealType={handleOpenScannerForMealType}
            onOpenQuickAdd={() => setIsQuickLogOpen(true)}
          />
        )}

        {activeTab === 'scanner' && (
          <PlateScannerView
            key={`${scannerMealType}-${scannerMode}`}
            profile={profile}
            dietPlan={dietPlan}
            selectedDateKey={selectedDateKey}
            initialMealType={scannerMealType}
            initialMode={scannerMode}
            pendingFile={pendingPhotoFile}
            onClearPendingFile={() => setPendingPhotoFile(null)}
            consumedTodayKcal={todayTotals.calories}
            consumedTodayProtein={todayTotals.proteinG}
            activeDailyCalorieTarget={activeDailyCalorieTarget}
            apiKey={apiKey}
            hasGeminiKey={hasGeminiKey}
            favorites={favorites}
            onSaveFavorite={saveFavoriteMeal}
            onRemoveFavorite={removeFavoriteMeal}
            onLogFavorite={logFavoriteMeal}
            onOpenApiKeyModal={() => setIsSettingsModalOpen(true)}
            onSaveMeal={addMealLog}
            onGoToOverview={() => setActiveTab('overview')}
          />
        )}

        <Suspense fallback={tabFallback}>
          {activeTab === 'diet' && (
            <DietCalculatorView
              profile={profile}
              onUpdateProfile={updateProfile}
              dietPlan={dietPlan}
              onNavigateToTraining={() => setActiveTab('training')}
              onNavigateToScanner={() => setActiveTab('scanner')}
            />
          )}

          {activeTab === 'training' && (
            <TrainingStyleView
              profile={profile}
              onUpdateProfile={updateProfile}
              dietPlan={dietPlan}
              trainingPlan={trainingPlan}
              onNavigateToDiet={() => setActiveTab('diet')}
            />
          )}

          {activeTab === 'progress' && (
            <ProgressAnalyticsView
              profile={profile}
              dietPlan={dietPlan}
              todayKey={todayKey}
              meals={meals}
              weightHistory={weightHistory}
              onLogWeight={logWeightEntry}
              onRemoveWeight={removeWeightEntry}
              onOpenDateInOverview={(dk) => {
                setSelectedDateKey(dk);
                setActiveTab('overview');
              }}
            />
          )}
        </Suspense>
      </main>

      {/* Signature Cal AI Bottom Bar with Floating Black + Button (Mobile) */}
      <nav className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-around border-t border-slate-200/80 bg-white/95 px-2 py-2 backdrop-blur-md lg:hidden">
        <button
          type="button"
          onClick={() => setActiveTab('overview')}
          className={`flex flex-col items-center gap-0.5 px-3 py-1 text-[10px] font-bold transition ${
            activeTab === 'overview' ? 'text-slate-950' : 'text-slate-400'
          }`}
        >
          <Home className="h-5 w-5" />
          <span>Início</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('diet')}
          className={`flex flex-col items-center gap-0.5 px-3 py-1 text-[10px] font-bold transition ${
            activeTab === 'diet' ? 'text-slate-950' : 'text-slate-400'
          }`}
        >
          <Utensils className="h-5 w-5" />
          <span>Dieta</span>
        </button>

        {/* Prominent Centered Cal AI + FAB */}
        <button
          type="button"
          onClick={() => setIsQuickLogOpen(true)}
          aria-label="Registrar refeição"
          className="-mt-6 flex h-14 w-14 items-center justify-center rounded-full bg-slate-950 text-white shadow-xl shadow-slate-950/30 ring-4 ring-[#F6F6F8] transition active:scale-95"
        >
          <Plus className="h-7 w-7 stroke-[2.6]" />
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('progress')}
          className={`flex flex-col items-center gap-0.5 px-3 py-1 text-[10px] font-bold transition ${
            activeTab === 'progress' ? 'text-slate-950' : 'text-slate-400'
          }`}
        >
          <TrendingUp className="h-5 w-5" />
          <span>Progresso</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('training')}
          className={`flex flex-col items-center gap-0.5 px-3 py-1 text-[10px] font-bold transition ${
            activeTab === 'training' ? 'text-slate-950' : 'text-slate-400'
          }`}
        >
          <Dumbbell className="h-5 w-5" />
          <span>Treino</span>
        </button>
      </nav>

      {/* Cal AI Quick-Add Action Sheet */}
      <QuickLogSheet
        isOpen={isQuickLogOpen}
        onClose={() => setIsQuickLogOpen(false)}
        onSelectAction={handleQuickAction}
        hasGeminiKey={hasGeminiKey}
        onOpenGeminiSetup={() => setIsSettingsModalOpen(true)}
      />

      {/* Lazy-Loaded Modals */}
      <Suspense fallback={null}>
        {isSettingsModalOpen && (
          <ApiKeyModal
            isOpen={isSettingsModalOpen}
            onClose={() => setIsSettingsModalOpen(false)}
            aiConfig={aiConfig}
            onSaveAiConfig={updateAiConfig}
            hasEnvKey={Boolean((import.meta.env.VITE_GEMINI_API_KEY as string | undefined)?.trim())}
            onExportBackup={exportBackupJson}
            onImportBackup={importBackupJson}
            canInstallPwa={canInstallPwa}
            onInstallPwa={promptPwaInstall}
          />
        )}

        {isAssistantOpen && (
          <DietAiAssistantModal
            isOpen={isAssistantOpen}
            onClose={() => setIsAssistantOpen(false)}
            onOpenSettings={() => setIsSettingsModalOpen(true)}
            profile={profile}
            dietPlan={dietPlan}
            guidance={dailyGuidance}
            todayMeals={todayMeals}
            aiConfig={aiConfig}
            onLogMealFromChat={addMealLog}
          />
        )}
      </Suspense>
    </div>
  );
}
