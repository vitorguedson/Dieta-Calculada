import React, { Suspense, lazy, useRef, useState } from 'react';
import {
  Home,
  Camera,
  Utensils,
  TrendingUp,
  Flame,
  Settings2,
  Bot,
  Loader2,
  Plus,
  KeyRound,
  Sun,
  Moon,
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
    subtitle: 'Score · Briefing IA',
    icon: <Home className="h-5 w-5" />,
  },
  {
    id: 'scanner',
    label: 'Nutrição',
    subtitle: 'Foto · TACO · EAN',
    icon: <Camera className="h-5 w-5" />,
  },
  {
    id: 'diet',
    label: 'Dieta',
    subtitle: 'Metas & Cardápio',
    icon: <Utensils className="h-5 w-5" />,
  },
  {
    id: 'progress',
    label: 'Tendências',
    subtitle: 'Score · Peso · Hábitos',
    icon: <TrendingUp className="h-5 w-5" />,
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
  const [assistantInitialPrompt, setAssistantInitialPrompt] = useState<string | undefined>(
    undefined
  );

  // Global iOS/Android-safe file inputs triggered synchronously on tap inside QuickLogSheet!
  const quickCameraInputRef = useRef<HTMLInputElement | null>(null);
  const quickGalleryInputRef = useRef<HTMLInputElement | null>(null);

  const {
    todayKey,
    selectedDateKey,
    setSelectedDateKey,
    theme,
    setTheme,
    toggleTheme,
    profile,
    updateProfile,
    dietPlan,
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
    waterMap,
    waterCupsToday,
    updateWaterCups,
    habitsMap,
    todayHabits,
    toggleHabit,
    homeLayout,
    toggleHomeWidget,
    moveHomeWidget,
    resetHomeLayout,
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
  const scoreValue = dailyGuidance.nutritionScore.score;
  const scoreToneColor =
    todayMeals.length === 0
      ? 'bg-slate-400'
      : dailyGuidance.nutritionScore.tone === 'optimal'
        ? 'bg-emerald-500'
        : dailyGuidance.nutritionScore.tone === 'attention'
          ? 'bg-amber-500'
          : 'bg-rose-500';

  const handleOpenAssistant = (initialPrompt?: string) => {
    setAssistantInitialPrompt(initialPrompt);
    setIsAssistantOpen(true);
  };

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
      <Loader2 className="h-6 w-6 animate-spin text-emerald-500" />
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F4F5F7] text-slate-950 transition-colors dark:bg-[#0B0D10] dark:text-slate-100">
      {/* Hidden Global Camera & Gallery Inputs */}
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

      {/* Desktop Bevel Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-68 flex-col border-r border-slate-200/80 bg-white/95 px-5 py-6 backdrop-blur-xl dark:border-white/8 dark:bg-[#10131A]/95 lg:flex">
        <div className="flex items-center justify-between gap-2 px-1">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20">
              <Flame className="h-5 w-5 fill-slate-950" />
            </div>
            <div>
              <span className="block text-base font-extrabold tracking-tight text-slate-950 dark:text-slate-50">
                Dieta Calculada
              </span>
              <span className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Nutrition Score · TACO
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={toggleTheme}
            className="flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200/80 bg-slate-50 text-slate-600 transition hover:text-slate-950 dark:border-white/10 dark:bg-white/5 dark:text-slate-300 dark:hover:text-white"
            aria-label={theme === 'dark' ? 'Mudar para tema claro' : 'Mudar para tema escuro'}
            title={theme === 'dark' ? 'Tema Claro Técnico' : 'Tema Escuro'}
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>

        {/* Big Desktop + Quick Action (Refeição & Hábito) */}
        <button
          type="button"
          onClick={() => setIsQuickLogOpen(true)}
          className="mt-6 flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-500 py-3 text-xs font-extrabold text-slate-950 shadow-lg shadow-emerald-500/20 transition hover:bg-emerald-400 active:scale-[0.98]"
        >
          <Plus className="h-4 w-4 stroke-[2.8]" />
          Refeição ou Hábito
        </button>

        <nav className="mt-5 flex-1 space-y-1">
          {DESKTOP_NAV.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex w-full items-center gap-3 rounded-2xl px-3.5 py-2.5 text-left transition ${
                  active
                    ? 'bg-emerald-500/12 text-emerald-700 font-extrabold dark:text-emerald-300'
                    : 'text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/5 dark:hover:text-slate-100'
                }`}
              >
                {item.icon}
                <div>
                  <span className="block text-sm font-bold leading-tight">{item.label}</span>
                  <span className="block text-[11px] opacity-75">{item.subtitle}</span>
                </div>
              </button>
            );
          })}
        </nav>

        <div className="bevel-card-elevated space-y-2.5 rounded-3xl p-4">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-slate-700 dark:text-slate-200">Nutrition Score</span>
            <span className="metric-num font-extrabold text-slate-950 dark:text-white">
              {todayMeals.length > 0 ? `${scoreValue}/100` : '--'}
            </span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-white/10">
            <div
              className={`h-full rounded-full ${scoreToneColor} transition-all duration-500`}
              style={{ width: `${todayMeals.length > 0 ? scoreValue : 0}%` }}
            />
          </div>

          <button
            type="button"
            onClick={() => handleOpenAssistant()}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200/80 bg-white px-3 py-2 text-xs font-bold text-slate-900 transition hover:bg-slate-100 dark:border-white/10 dark:bg-white/6 dark:text-slate-100 dark:hover:bg-white/10"
          >
            <Bot className="h-3.5 w-3.5 text-emerald-500" />
            Chat Assistente IA
          </button>

          <button
            type="button"
            onClick={() => setIsSettingsModalOpen(true)}
            className={`flex w-full items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition ${
              providerStatus.isConfigured
                ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                : 'bg-amber-500/15 text-amber-800 hover:bg-amber-500/25 dark:text-amber-300'
            }`}
          >
            <KeyRound className="h-3.5 w-3.5" />
            {providerStatus.isConfigured ? providerStatus.label : 'Colar Chave Gemini'}
          </button>
        </div>
      </aside>

      {/* Bevel Frosted Mobile Top Header */}
      <header className="bevel-glass sticky top-0 z-20 flex items-center justify-between border-b px-4 py-3 lg:hidden">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-500 text-slate-950 shadow-sm shadow-emerald-500/20">
            <Flame className="h-4 w-4 fill-slate-950" />
          </div>
          <div>
            <span className="block text-sm font-extrabold tracking-tight text-slate-950 dark:text-slate-50 leading-tight">
              Dieta Calculada
            </span>
            <span className="metric-num block text-[10px] font-semibold text-slate-500 dark:text-slate-400 leading-tight">
              {todayMeals.length > 0 ? `Score ${scoreValue}/100` : 'Nutrition Score'}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {!hasGeminiKey && (
            <button
              type="button"
              onClick={() => setIsSettingsModalOpen(true)}
              className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-1 text-[11px] font-extrabold text-amber-700 dark:text-amber-300"
            >
              <KeyRound className="h-3 w-3" />
              IA
            </button>
          )}
          <button
            type="button"
            onClick={toggleTheme}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200/80 bg-white/80 text-slate-700 dark:border-white/10 dark:bg-white/6 dark:text-slate-200"
            aria-label={theme === 'dark' ? 'Mudar para tema claro' : 'Mudar para tema escuro'}
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={() => handleOpenAssistant()}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200/80 bg-white/80 text-emerald-600 dark:border-white/10 dark:bg-white/6 dark:text-emerald-400"
            aria-label="Abrir Assistente IA"
          >
            <Bot className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setIsSettingsModalOpen(true)}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200/80 bg-white/80 text-slate-700 dark:border-white/10 dark:bg-white/6 dark:text-slate-200"
            aria-label="Configurações e Chave Gemini"
          >
            <Settings2 className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="mx-auto max-w-5xl px-3.5 pt-3 pb-28 sm:px-6 sm:pt-5 lg:pr-8 lg:pb-12 lg:pl-76">
        {activeTab === 'overview' && (
          <OverviewHub
            profile={profile}
            onUpdateGoal={(goal) => updateProfile({ goal })}
            dietPlan={dietPlan}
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
            waterCupsToday={waterCupsToday}
            onUpdateWater={updateWaterCups}
            todayHabits={todayHabits}
            onToggleHabit={toggleHabit}
            onRemoveMeal={removeMealLog}
            homeLayout={homeLayout}
            onToggleHomeWidget={toggleHomeWidget}
            onMoveHomeWidget={moveHomeWidget}
            onResetHomeLayout={resetHomeLayout}
            onNavigate={setActiveTab}
            onOpenScannerForMealType={handleOpenScannerForMealType}
            onOpenQuickAdd={() => setIsQuickLogOpen(true)}
            onOpenAssistant={handleOpenAssistant}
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
              onNavigateToScanner={() => setActiveTab('scanner')}
            />
          )}

          {activeTab === 'progress' && (
            <ProgressAnalyticsView
              profile={profile}
              dietPlan={dietPlan}
              todayKey={todayKey}
              meals={meals}
              weightHistory={weightHistory}
              waterMap={waterMap}
              habitsMap={habitsMap}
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

      {/* Bevel 5-Slot Frosted Bottom Bar (Início · Nutrição · + Refeição/Hábito · Dieta · Tendências) */}
      <nav
        aria-label="Navegação principal"
        className="bevel-glass fixed inset-x-0 bottom-0 z-30 flex items-center justify-around border-t px-2 py-2 lg:hidden"
      >
        <button
          type="button"
          onClick={() => setActiveTab('overview')}
          className={`flex flex-col items-center gap-0.5 px-3 py-1 text-[10px] font-bold transition ${
            activeTab === 'overview'
              ? 'text-emerald-600 dark:text-emerald-400'
              : 'text-slate-400 dark:text-slate-500'
          }`}
        >
          <Home className="h-5 w-5" />
          <span>Início</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('scanner')}
          className={`flex flex-col items-center gap-0.5 px-3 py-1 text-[10px] font-bold transition ${
            activeTab === 'scanner'
              ? 'text-emerald-600 dark:text-emerald-400'
              : 'text-slate-400 dark:text-slate-500'
          }`}
        >
          <Camera className="h-5 w-5" />
          <span>Nutrição</span>
        </button>

        {/* Prominent Centered Bevel + FAB (Refeição / Hábito) */}
        <button
          type="button"
          onClick={() => setIsQuickLogOpen(true)}
          aria-label="Registrar refeição ou hábito"
          className="-mt-6 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500 text-slate-950 shadow-xl shadow-emerald-500/30 ring-4 ring-[#F4F5F7] transition hover:bg-emerald-400 active:scale-95 dark:ring-[#0B0D10]"
        >
          <Plus className="h-7 w-7 stroke-[2.8]" />
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('diet')}
          className={`flex flex-col items-center gap-0.5 px-3 py-1 text-[10px] font-bold transition ${
            activeTab === 'diet'
              ? 'text-emerald-600 dark:text-emerald-400'
              : 'text-slate-400 dark:text-slate-500'
          }`}
        >
          <Utensils className="h-5 w-5" />
          <span>Dieta</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('progress')}
          className={`flex flex-col items-center gap-0.5 px-3 py-1 text-[10px] font-bold transition ${
            activeTab === 'progress'
              ? 'text-emerald-600 dark:text-emerald-400'
              : 'text-slate-400 dark:text-slate-500'
          }`}
        >
          <TrendingUp className="h-5 w-5" />
          <span>Tendências</span>
        </button>
      </nav>

      {/* Bevel Quick-Add Action Sheet (Refeição & Hábito) */}
      <QuickLogSheet
        isOpen={isQuickLogOpen}
        onClose={() => setIsQuickLogOpen(false)}
        onSelectAction={handleQuickAction}
        hasGeminiKey={hasGeminiKey}
        onOpenGeminiSetup={() => setIsSettingsModalOpen(true)}
        selectedDateKey={selectedDateKey}
        waterCupsToday={waterCupsToday}
        targetWaterLiters={dietPlan.waterLiters}
        onUpdateWater={updateWaterCups}
        todayHabits={todayHabits}
        onToggleHabit={toggleHabit}
        currentWeightKg={profile.weightKg}
        onLogWeight={(w) => logWeightEntry(w, 'Registro rápido', selectedDateKey)}
      />

      {/* Lazy-Loaded Modals */}
      <Suspense fallback={null}>
        {isSettingsModalOpen && (
          <ApiKeyModal
            isOpen={isSettingsModalOpen}
            onClose={() => setIsSettingsModalOpen(false)}
            theme={theme}
            onChangeTheme={setTheme}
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
            onClose={() => {
              setIsAssistantOpen(false);
              setAssistantInitialPrompt(undefined);
            }}
            onOpenSettings={() => setIsSettingsModalOpen(true)}
            profile={profile}
            dietPlan={dietPlan}
            guidance={dailyGuidance}
            todayMeals={todayMeals}
            aiConfig={aiConfig}
            initialPrompt={assistantInitialPrompt}
            onLogMealFromChat={addMealLog}
          />
        )}
      </Suspense>
    </div>
  );
}
