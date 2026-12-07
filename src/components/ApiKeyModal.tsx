import React, { useEffect, useRef, useState } from 'react';
import {
  KeyRound,
  Sparkles,
  ShieldCheck,
  X,
  ExternalLink,
  Download,
  Upload,
  CheckCircle2,
  AlertCircle,
  Smartphone,
  Cpu,
  Moon,
  Sun,
} from 'lucide-react';
import { AiProviderConfig, AiProviderId, ThemeMode } from '../types';
import { useModalBehavior } from '../hooks/useModalBehavior';

interface ApiKeyModalProps {
  isOpen: boolean;
  onClose: () => void;
  theme: ThemeMode;
  onChangeTheme: (theme: ThemeMode) => void;
  aiConfig: AiProviderConfig;
  onSaveAiConfig: (patch: Partial<AiProviderConfig>) => void;
  hasEnvKey: boolean;
  onExportBackup: () => void;
  onImportBackup: (rawJson: string) => { ok: true; summary: string } | { ok: false; error: string };
  canInstallPwa: boolean;
  onInstallPwa: () => Promise<boolean>;
}

const PROVIDERS: { id: AiProviderId; label: string; hint: string }[] = [
  { id: 'gemini', label: 'Google Gemini', hint: 'Foto + Texto + Chat (recomendado)' },
  { id: 'openai', label: 'OpenAI', hint: 'Chat GPT-4o mini / GPT-4.1' },
  { id: 'claude', label: 'Claude', hint: 'Anthropic Sonnet / Haiku' },
  { id: 'local', label: 'Modelo Local', hint: 'Ollama / LM Studio (sem chave)' },
];

export const ApiKeyModal: React.FC<ApiKeyModalProps> = ({
  isOpen,
  onClose,
  theme,
  onChangeTheme,
  aiConfig,
  onSaveAiConfig,
  hasEnvKey,
  onExportBackup,
  onImportBackup,
  canInstallPwa,
  onInstallPwa,
}) => {
  const [draft, setDraft] = useState<AiProviderConfig>(aiConfig);
  const [activeSection, setActiveSection] = useState<'ai' | 'backup'>('ai');
  const [importFeedback, setImportFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (isOpen) setDraft(aiConfig);
  }, [isOpen, aiConfig]);

  useModalBehavior(isOpen, onClose);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveAiConfig({
      ...draft,
      geminiKey: draft.geminiKey.trim(),
      openaiKey: draft.openaiKey.trim(),
      claudeKey: draft.claudeKey.trim(),
      localBaseUrl: draft.localBaseUrl.trim() || 'http://localhost:11434/v1',
      localModel: draft.localModel.trim() || 'llama3.2',
    });
    onClose();
  };

  const handleBackupFile = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = String(reader.result || '');
      const res = onImportBackup(content);
      setImportFeedback({ ok: res.ok, text: res.ok ? res.summary : res.error });
    };
    reader.readAsText(file);
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bevel-card max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-[28px] p-6 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-500 text-slate-950 shadow-sm shadow-emerald-500/20">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-lg font-extrabold tracking-tight text-slate-950 dark:text-slate-50">
                Configurações & IA
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Tema Dark/Light, IA Multi-Provedor e Backup JSON
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full bg-slate-100 p-2 text-slate-500 transition hover:bg-slate-200 hover:text-slate-900 dark:bg-white/8 dark:text-slate-300 dark:hover:bg-white/14"
            aria-label="Fechar modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Appearance Selector (Dark First / Technical Light) */}
        <div className="bevel-card-elevated mt-4 flex items-center justify-between gap-3 rounded-2xl px-3.5 py-2.5">
          <div>
            <p className="text-xs font-extrabold text-slate-900 dark:text-slate-100">Aparência</p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Dark Mode profundo ou Light Mode técnico
            </p>
          </div>
          <div className="inline-flex rounded-xl bg-slate-200/80 p-0.5 dark:bg-white/8">
            <button
              type="button"
              onClick={() => onChangeTheme('dark')}
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition ${
                theme === 'dark'
                  ? 'bg-emerald-500 text-slate-950 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <Moon className="h-3.5 w-3.5" />
              Dark
            </button>
            <button
              type="button"
              onClick={() => onChangeTheme('light')}
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition ${
                theme === 'light'
                  ? 'bg-emerald-500 text-slate-950 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <Sun className="h-3.5 w-3.5" />
              Light
            </button>
          </div>
        </div>

        {/* Section Tabs */}
        <div className="mt-4 grid grid-cols-2 gap-1.5 rounded-2xl bg-slate-100 p-1 dark:bg-white/6">
          <button
            type="button"
            onClick={() => setActiveSection('ai')}
            className={`rounded-xl py-2 text-xs font-bold transition ${
              activeSection === 'ai'
                ? 'bg-white text-slate-900 shadow-2xs dark:bg-white/12 dark:text-white'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
            }`}
          >
            Provedores de IA
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveSection('backup');
              setImportFeedback(null);
            }}
            className={`rounded-xl py-2 text-xs font-bold transition ${
              activeSection === 'backup'
                ? 'bg-white text-slate-900 shadow-2xs dark:bg-white/12 dark:text-white'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
            }`}
          >
            Backup JSON & App PWA
          </button>
        </div>

        {activeSection === 'ai' ? (
          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Provedor Ativo do Assistente de Dieta
              </label>
              <div className="grid grid-cols-2 gap-2">
                {PROVIDERS.map((p) => {
                  const active = draft.provider === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setDraft((prev) => ({ ...prev, provider: p.id }))}
                      className={`rounded-2xl border p-3 text-left transition ${
                        active
                          ? 'border-emerald-500 bg-emerald-500/15 text-slate-950 shadow-sm dark:text-white'
                          : 'border-slate-200 bg-slate-50 text-slate-800 hover:border-slate-300 dark:border-white/8 dark:bg-white/4 dark:text-slate-200 dark:hover:bg-white/8'
                      }`}
                    >
                      <p className="text-xs font-extrabold">{p.label}</p>
                      <p className="mt-0.5 text-[10px] text-slate-500 dark:text-slate-400">
                        {p.hint}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {draft.provider === 'gemini' && (
              <div className="space-y-3">
                {hasEnvKey && !draft.geminiKey && (
                  <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-700 dark:text-emerald-300">
                    Chave ativa via <code>VITE_GEMINI_API_KEY</code>.
                  </div>
                )}
                <div className="bevel-card-elevated rounded-2xl p-3.5">
                  <p className="text-xs font-extrabold text-slate-900 dark:text-slate-100">
                    Passo a passo rápido (gratuito):
                  </p>
                  <ol className="mt-1.5 list-inside list-decimal space-y-1 text-[11px] text-slate-600 dark:text-slate-400">
                    <li>
                      Abra o{' '}
                      <a
                        href="https://aistudio.google.com/apikey"
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 font-bold text-emerald-600 underline dark:text-emerald-400"
                      >
                        Google AI Studio <ExternalLink className="h-3 w-3" />
                      </a>
                    </li>
                    <li>
                      Toque em <strong>Create API key</strong> e copie o código (<code>AIzaSy...</code>)
                    </li>
                    <li>Cole abaixo e clique em <strong>Salvar Configuração IA</strong></li>
                  </ol>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                    Sua Chave Google Gemini (<code>gemini-4-hydrogen</code>)
                  </label>
                  <div className="relative">
                    <KeyRound className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="password"
                      autoComplete="off"
                      value={draft.geminiKey}
                      onChange={(e) => setDraft((prev) => ({ ...prev, geminiKey: e.target.value }))}
                      placeholder="Cole aqui: AIzaSy..."
                      className="w-full rounded-2xl border border-slate-300 bg-slate-50 py-3 pr-4 pl-10 text-sm font-medium text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none dark:border-white/12 dark:bg-[#0B0D10] dark:text-slate-100 dark:focus:bg-[#0B0D10]"
                    />
                  </div>
                </div>
              </div>
            )}

            {draft.provider === 'openai' && (
              <div className="space-y-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                    OpenAI API Key
                  </label>
                  <input
                    type="password"
                    value={draft.openaiKey}
                    onChange={(e) => setDraft((prev) => ({ ...prev, openaiKey: e.target.value }))}
                    placeholder="sk-..."
                    className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none dark:border-white/12 dark:bg-[#0B0D10] dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Modelo
                  </label>
                  <input
                    type="text"
                    value={draft.openaiModel}
                    onChange={(e) => setDraft((prev) => ({ ...prev, openaiModel: e.target.value }))}
                    placeholder="gpt-4o-mini"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 font-mono text-xs text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none dark:border-white/12 dark:bg-[#0B0D10] dark:text-slate-100"
                  />
                </div>
              </div>
            )}

            {draft.provider === 'claude' && (
              <div className="space-y-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Anthropic Claude API Key
                  </label>
                  <input
                    type="password"
                    value={draft.claudeKey}
                    onChange={(e) => setDraft((prev) => ({ ...prev, claudeKey: e.target.value }))}
                    placeholder="sk-ant-..."
                    className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none dark:border-white/12 dark:bg-[#0B0D10] dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Modelo
                  </label>
                  <input
                    type="text"
                    value={draft.claudeModel}
                    onChange={(e) => setDraft((prev) => ({ ...prev, claudeModel: e.target.value }))}
                    placeholder="claude-sonnet-4-20250514"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 font-mono text-xs text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none dark:border-white/12 dark:bg-[#0B0D10] dark:text-slate-100"
                  />
                </div>
              </div>
            )}

            {draft.provider === 'local' && (
              <div className="space-y-3 rounded-2xl border border-indigo-500/25 bg-indigo-500/8 p-3.5">
                <p className="flex items-center gap-1.5 text-xs font-bold text-indigo-700 dark:text-indigo-300">
                  <Cpu className="h-4 w-4 text-indigo-500" />
                  Ollama / LM Studio / LocalAI (endpoint compatível com OpenAI)
                </p>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                    URL Base Local
                  </label>
                  <input
                    type="url"
                    value={draft.localBaseUrl}
                    onChange={(e) => setDraft((prev) => ({ ...prev, localBaseUrl: e.target.value }))}
                    placeholder="http://localhost:11434/v1"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-xs text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-white/12 dark:bg-[#0B0D10] dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                    Nome do Modelo Local
                  </label>
                  <input
                    type="text"
                    value={draft.localModel}
                    onChange={(e) => setDraft((prev) => ({ ...prev, localModel: e.target.value }))}
                    placeholder="llama3.2"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-xs text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-white/12 dark:bg-[#0B0D10] dark:text-slate-100"
                  />
                </div>
              </div>
            )}

            <div className="bevel-card-elevated flex items-start gap-2.5 rounded-xl p-3 text-xs text-slate-600 dark:text-slate-300">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
              <span>
                Suas chaves ficam salvas apenas no navegador (<code>localStorage</code>). Sem chave, o Assistente continua funcionando no modo <strong>Local TACO + OMS</strong>!
              </span>
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-50 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/6"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="rounded-xl bg-emerald-500 px-5 py-2.5 text-xs font-extrabold text-slate-950 shadow-sm transition hover:bg-emerald-400"
              >
                Salvar Configuração IA
              </button>
            </div>
          </form>
        ) : (
          <div className="mt-4 space-y-4">
            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              Todos os seus dados (perfil, layout modular, diário alimentar, hábitos, favoritos e evolução de peso) são validados com <strong>Zod</strong> e podem ser exportados ou restaurados em 1 arquivo JSON.
            </p>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={onExportBackup}
                className="flex items-center justify-center gap-2 rounded-2xl bg-emerald-500 px-4 py-3 text-xs font-extrabold text-slate-950 shadow-sm transition hover:bg-emerald-400"
              >
                <Download className="h-4 w-4" />
                Exportar Backup (.json)
              </button>

              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="bevel-card-elevated flex items-center justify-center gap-2 rounded-2xl px-4 py-3 text-xs font-bold text-slate-800 transition hover:border-emerald-500/40 dark:text-slate-100"
              >
                <Upload className="h-4 w-4 text-emerald-500" />
                Importar Backup (.json)
              </button>

              <input
                ref={fileRef}
                type="file"
                accept="application/json,.json"
                className="hidden"
                onChange={(e) => {
                  handleBackupFile(e.target.files?.[0]);
                  e.target.value = '';
                }}
              />
            </div>

            {importFeedback && (
              <div
                className={`flex items-start gap-2 rounded-xl border p-3 text-xs font-medium ${
                  importFeedback.ok
                    ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                    : 'border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300'
                }`}
              >
                {importFeedback.ok ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                ) : (
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                )}
                <span>{importFeedback.text}</span>
              </div>
            )}

            <div className="rounded-2xl border border-indigo-500/25 bg-indigo-500/8 p-4">
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-500">
                  <Smartphone className="h-5 w-5" />
                </div>
                <div className="flex-1">
                  <h4 className="text-xs font-extrabold text-slate-900 dark:text-slate-100">
                    Instalar no Celular / Desktop (PWA)
                  </h4>
                  <p className="mt-1 text-[11px] leading-relaxed text-slate-600 dark:text-slate-400">
                    O app possui <code>manifest.webmanifest</code> e Service Worker para abrir em tela cheia como aplicativo nativo.
                  </p>
                  {canInstallPwa && (
                    <button
                      type="button"
                      onClick={() => onInstallPwa()}
                      className="mt-3 rounded-xl bg-indigo-500 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-indigo-400"
                    >
                      Instalar Dieta Calculada agora
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
