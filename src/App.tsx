import React, { useState } from 'react';
import {
  LayoutDashboard,
  Camera,
  Utensils,
  Dumbbell,
  TrendingUp,
  Sparkles,
  Flame,
  Settings2,
  Bot,
} from 'lucide-react';
import { ActiveTab, MealLog, MealType } from './types';
import { useAppState } from './hooks/useAppState';
import { GOAL_META } from './engine/nutritionEngine';
import { getActiveProviderStatus } from './services/aiAssistantService';
import { OverviewHub } from './components/OverviewHub';
import { PlateScannerView } from './components/PlateScannerView';
import { DietCalculatorView } from './components/DietCalculatorView';
import { TrainingStyleView } from './components/TrainingStyleView';
import { ProgressAnalyticsView } from './components/ProgressAnalyticsView';
import { ApiKeyModal } from './components/ApiKeyModal';
import { DietAiAssistantModal } from './components/DietAiAssistantModal';

const NAV_ITEMS: {
  id: ActiveTab;
  label: string;
  shortLabel: string;
  subtitle: string;
  icon: React.ReactNode;
  activeColor: string;
}[] = [
  {
    id: 'overview',
    label: 'Visão Geral',
    shortLabel: 'Hoje',
    subtitle: 'Modular · Diário',
    icon: <LayoutDashboard className="h-5 w-5" />,
    activeColor: 'bg-slate-900 text-white shadow-md',
  },
  {
    id: 'scanner',
    label: 'Foto & Registro',
    shortLabel: 'Registrar',
    subtitle: 'IA · Texto · TACO',
    icon: <Camera className="h-5 w-5" />,
    activeColor: 'bg-emerald-600 text-white shadow-md shadow-emerald-600/20',
  },
  {
    id: 'diet',
    label: 'Dieta Calculada',
    shortLabel: 'Dieta',
    subtitle: 'Macros & Cardápio',
    icon: <Utensils className="h-5 w-5" />,
    activeColor: 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20',
  },
  {
    id: 'training',
    label: 'Treino Ideal',
    shortLabel: 'Treino',
    subtitle: 'Relação com Dieta',
    icon: <Dumbbell className="h-5 w-5" />,
    activeColor: 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20',
  },
  {
    id: 'progress',
    label: 'Evolução',
    shortLabel: 'Gráficos',
    subtitle: 'Regressão & Peso',
    icon: <TrendingUp className="h-5 w-5" />,
    activeColor: 'bg-sky-600 text-white shadow-md shadow-sky-600/20',
  },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('overview');
  const [scannerMealType, setScannerMealType] = useState<MealType>('lunch');
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);
  const [isAssistantOpen, setIsAssistantOpen] = useState(false);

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

  const goalMeta = GOAL_META[profile.goal];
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
    setActiveTab('scanner');
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Desktop Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-72 flex-col border-r border-slate-200/80 bg-white px-5 py-6 lg:flex">
        {/* Brand */}
        <div className="flex items-center gap-3 px-1">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-900 text-emerald-400 shadow-md">
            <Flame className="h-6 w-6" />
          </div>
          <div>
            <span className="block text-base font-extrabold tracking-tight text-slate-900">
              Dieta Calculada
            </span>
            <span className="block text-[11px] font-semibold text-slate-400">
              Nutrição Inteligente & Guia
            </span>
          </div>
        </div>

        {/* Navigation */}
        <nav className="mt-7 flex-1 space-y-1.5">
          {NAV_ITEMS.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`flex w-full items-center gap-3.5 rounded-2xl px-4 py-2.5 text-left transition ${
                  active
                    ? item.activeColor
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                {item.icon}
                <div>
                  <span className="block text-sm font-bold leading-tight">{item.label}</span>
                  <span
                    className={`block text-[11px] ${
                      active ? 'opacity-85' : 'text-slate-400'
                    }`}
                  >
                    {item.subtitle}
                  </span>
                </div>
              </button>
            );
          })}
        </nav>

        {/* Live Daily Mini Summary Card in Sidebar */}
        <div className="space-y-2.5 rounded-2xl border border-slate-200/80 bg-slate-50 p-4">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wide text-slate-400">
              Meta Atual
            </span>
            <span
              className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${goalMeta.badgeClass}`}
            >
              {goalMeta.shortLabel}
            </span>
          </div>

          <div>
            <div className="flex items-baseline justify-between text-xs">
              <span className="font-bold text-slate-900">{todayTotals.calories} kcal</span>
              <span className="text-slate-500">/ {activeDailyCalorieTarget}</span>
            </div>
            <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-200">
              <div
                className="h-full rounded-full bg-emerald-500 transition-all duration-500"
                style={{ width: `${kcalPct}%` }}
              />
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsAssistantOpen(true)}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-3 py-2 text-xs font-bold text-white transition hover:bg-slate-800"
          >
            <Bot className="h-3.5 w-3.5 text-emerald-400" />
            Assistente IA de Dieta
          </button>

          <button
            onClick={() => setIsSettingsModalOpen(true)}
            className={`flex w-full items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition ${
              providerStatus.isConfigured
                ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                : 'bg-white text-slate-700 shadow-2xs ring-1 ring-slate-200 hover:bg-slate-100'
            }`}
          >
            {providerStatus.isConfigured ? (
              <>
                <Sparkles className="h-3.5 w-3.5" />
                {providerStatus.label}
              </>
            ) : (
              <>
                <Settings2 className="h-3.5 w-3.5" />
                Provedores IA & Backup
              </>
            )}
          </button>
        </div>
      </aside>

      {/* Mobile Top Header */}
      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-slate-200/80 bg-white/90 px-4 py-3 backdrop-blur-md lg:hidden">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-emerald-400">
            <Flame className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-extrabold leading-none text-slate-900">Dieta Calculada</p>
            <p className="mt-0.5 text-[11px] font-semibold text-slate-500">
              {goalMeta.shortLabel} · {todayTotals.calories}/{activeDailyCalorieTarget} kcal
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setIsAssistantOpen(true)}
            className="inline-flex items-center gap-1 rounded-xl bg-slate-900 px-2.5 py-1.5 text-xs font-bold text-white"
            aria-label="Abrir Assistente IA"
          >
            <Bot className="h-3.5 w-3.5 text-emerald-400" />
            IA
          </button>
          <button
            onClick={() => setIsSettingsModalOpen(true)}
            className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-bold ${
              providerStatus.isConfigured
                ? 'bg-emerald-100 text-emerald-800'
                : 'border border-slate-200 bg-slate-50 text-slate-700'
            }`}
          >
            <Settings2 className="h-3.5 w-3.5" />
            Config
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="mx-auto max-w-7xl px-4 pt-6 pb-28 sm:px-6 lg:pr-8 lg:pb-12 lg:pl-80">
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
            onOpenAssistant={() => setIsAssistantOpen(true)}
          />
        )}

        {activeTab === 'scanner' && (
          <PlateScannerView
            key={scannerMealType}
            profile={profile}
            dietPlan={dietPlan}
            selectedDateKey={selectedDateKey}
            initialMealType={scannerMealType}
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
      </main>

      {/* Floating Diet AI Assistant Button (Desktop) */}
      {!isAssistantOpen && (
        <button
          type="button"
          onClick={() => setIsAssistantOpen(true)}
          className="fixed right-6 bottom-6 z-40 hidden items-center gap-2 rounded-full bg-slate-900 px-5 py-3.5 text-xs font-extrabold text-white shadow-xl shadow-slate-900/25 transition hover:-translate-y-0.5 hover:bg-slate-800 lg:inline-flex"
        >
          <Bot className="h-4 w-4 text-emerald-400" />
          Assistente IA
        </button>
      )}

      {/* Mobile Bottom Navigation */}
      <nav className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-around border-t border-slate-200 bg-white/95 px-1.5 py-2 backdrop-blur-md lg:hidden">
        {NAV_ITEMS.map((item) => {
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`flex flex-col items-center gap-0.5 rounded-2xl px-2.5 py-1.5 text-[10px] font-bold transition ${
                active ? 'bg-slate-900 text-white' : 'text-slate-500'
              }`}
            >
              {item.icon}
              <span>{item.shortLabel}</span>
            </button>
          );
        })}
      </nav>

      {/* Multi-Provider AI Settings, Backup JSON & PWA Modal */}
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

      {/* Diet AI Assistant Chat Modal */}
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
    </div>
  );
}
