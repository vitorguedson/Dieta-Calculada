import React, { useRef, useState } from 'react';
import {
  Bot,
  X,
  Send,
  Sparkles,
  CheckCircle2,
  Settings2,
  Loader2,
  Utensils,
} from 'lucide-react';
import { AiProviderConfig, DietPlan, MealLog, UserProfile } from '../types';
import { DailyBudgetGuidance } from '../engine/dietRecommendationEngine';
import {
  AssistantChatMessage,
  getActiveProviderStatus,
  sendDietAssistantMessage,
} from '../services/aiAssistantService';
import { evaluateAlignment } from '../services/geminiFoodAnalyzer';

interface DietAiAssistantModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenSettings: () => void;
  profile: UserProfile;
  dietPlan: DietPlan;
  guidance: DailyBudgetGuidance;
  todayMeals: MealLog[];
  aiConfig: AiProviderConfig;
  onLogMealFromChat: (meal: Omit<MealLog, 'id' | 'timestamp' | 'dateKey'>) => void;
}

const QUICK_PROMPTS = [
  'O que posso comer agora dentro das calorias que faltam?',
  'O que devo evitar hoje com base no meu consumo?',
  'Comi 2 ovos mexidos, 2 fatias de pão integral e 1 banana',
];

export const DietAiAssistantModal: React.FC<DietAiAssistantModalProps> = ({
  isOpen,
  onClose,
  onOpenSettings,
  profile,
  dietPlan,
  guidance,
  todayMeals,
  aiConfig,
  onLogMealFromChat,
}) => {
  const [messages, setMessages] = useState<AssistantChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      providerLabel: 'Assistente Dieta Calculada',
      text: `Olá, ${profile.name}! Estou acompanhando seu saldo em tempo real. Você pode me perguntar o que comer ou evitar hoje, tirar dúvidas da dieta ou dizer o que comeu para registrar em 1 clique.`,
    },
  ]);
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  if (!isOpen) return null;

  const status = getActiveProviderStatus(aiConfig);

  const handleSend = async (overrideText?: string) => {
    const query = (overrideText ?? input).trim();
    if (!query || isSending) return;

    const userMsg: AssistantChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: query,
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setIsSending(true);

    try {
      const reply = await sendDietAssistantMessage(query, messages, {
        profile,
        dietPlan,
        guidance,
        todayMeals,
        aiConfig,
      });
      setMessages((prev) => [...prev, reply]);
      setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 60);
    } finally {
      setIsSending(false);
    }
  };

  const handleLogDetected = (msgId: string) => {
    const target = messages.find((m) => m.id === msgId);
    if (!target?.detectedMeal || target.detectedMeal.logged) return;
    const dm = target.detectedMeal;
    const { alignment, feedback } = evaluateAlignment(dm.totalCalories, dm.totalProteinG, {
      profile,
      diet: dietPlan,
      consumedTodayKcal: guidance.consumedCalories,
      consumedTodayProtein: dietPlan.proteinG - guidance.remainingProteinG,
    });

    onLogMealFromChat({
      dishTitle: dm.title,
      mealType: dm.mealType,
      items: dm.items,
      totalCalories: dm.totalCalories,
      totalProteinG: dm.totalProteinG,
      totalCarbsG: dm.totalCarbsG,
      totalFatG: dm.totalFatG,
      aiFeedback: `${feedback} (Registrado via Assistente de Dieta.)`,
      goalAlignment: alignment,
      source: 'assistant',
    });

    setMessages((prev) =>
      prev.map((m) =>
        m.id === msgId && m.detectedMeal
          ? { ...m, detectedMeal: { ...m.detectedMeal, logged: true } }
          : m
      )
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-end bg-slate-950/45 p-3 backdrop-blur-xs sm:p-5">
      <div className="flex h-[82vh] max-h-[680px] w-full max-w-md flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 bg-slate-900 px-5 py-4 text-white">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-500/20 text-emerald-400">
              <Bot className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold">Assistente IA de Dieta</h3>
              <p className="text-[11px] text-slate-300">
                {status.label} · Saldo: <strong>{guidance.remainingCalories} kcal</strong>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenSettings();
              }}
              className="rounded-xl p-2 text-slate-300 transition hover:bg-white/10 hover:text-white"
              title="Trocar provedor (Gemini, Claude, OpenAI, Local)"
              aria-label="Configurar provedor de IA"
            >
              <Settings2 className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl p-2 text-slate-300 transition hover:bg-white/10 hover:text-white"
              aria-label="Fechar assistente"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50/70 p-4">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
            >
              <div
                className={`max-w-[88%] rounded-2xl px-4 py-3 text-xs leading-relaxed whitespace-pre-line shadow-2xs ${
                  msg.role === 'user'
                    ? 'bg-slate-900 text-white'
                    : 'border border-slate-200/80 bg-white text-slate-800'
                }`}
              >
                {msg.providerLabel && msg.role === 'assistant' && (
                  <p className="mb-1 flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide text-emerald-600">
                    <Sparkles className="h-3 w-3" /> {msg.providerLabel}
                  </p>
                )}
                {msg.text}

                {msg.detectedMeal && (
                  <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-slate-800">
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5 text-xs font-extrabold text-emerald-950">
                        <Utensils className="h-3.5 w-3.5 text-emerald-600" />
                        {msg.detectedMeal.title}
                      </span>
                      <span className="text-xs font-extrabold text-emerald-800">
                        {msg.detectedMeal.totalCalories} kcal
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-slate-600">
                      P {Math.round(msg.detectedMeal.totalProteinG)}g · C{' '}
                      {Math.round(msg.detectedMeal.totalCarbsG)}g · G{' '}
                      {Math.round(msg.detectedMeal.totalFatG)}g
                    </p>
                    <button
                      type="button"
                      disabled={msg.detectedMeal.logged}
                      onClick={() => handleLogDetected(msg.id)}
                      className={`mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition ${
                        msg.detectedMeal.logged
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-900 text-white hover:bg-slate-800'
                      }`}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {msg.detectedMeal.logged
                        ? 'Lançado no Diário!'
                        : 'Lançar esta refeição no Diário'}
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}

          {isSending && (
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
              <Loader2 className="h-4 w-4 animate-spin text-emerald-600" />
              Consultando {status.label}...
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* Quick Chips */}
        <div className="flex gap-1.5 overflow-x-auto border-t border-slate-100 bg-white px-3 py-2">
          {QUICK_PROMPTS.map((q) => (
            <button
              key={q}
              type="button"
              disabled={isSending}
              onClick={() => handleSend(q)}
              className="shrink-0 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-[11px] font-semibold text-slate-700 hover:border-emerald-300 hover:bg-emerald-50"
            >
              {q}
            </button>
          ))}
        </div>

        {/* Input Bar */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="flex items-center gap-2 border-t border-slate-100 bg-white p-3"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Pergunte sobre sua dieta ou digite o que comeu..."
            className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none"
          />
          <button
            type="submit"
            disabled={isSending || !input.trim()}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-xs transition hover:bg-emerald-700 disabled:opacity-50"
            aria-label="Enviar mensagem"
          >
            <Send className="h-4 w-4" />
          </button>
        </form>
      </div>
    </div>
  );
};
