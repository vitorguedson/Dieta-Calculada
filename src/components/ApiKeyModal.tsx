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
} from 'lucide-react';
import { AiProviderConfig, AiProviderId } from '../types';

interface ApiKeyModalProps {
  isOpen: boolean;
  onClose: () => void;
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
      <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-[28px] border border-slate-200/80 bg-white p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-950 text-white">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-lg font-extrabold tracking-tight text-slate-950">
                Chave Gemini & Configurações
              </h3>
              <p className="text-xs text-slate-500">
                IA para Fotos (Cal AI), Chat Multi-Provedor e Backup
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-full bg-slate-100 p-2 text-slate-500 transition hover:bg-slate-200 hover:text-slate-900"
            aria-label="Fechar modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Section Tabs */}
        <div className="mt-4 grid grid-cols-2 gap-1.5 rounded-2xl bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => setActiveSection('ai')}
            className={`rounded-xl py-2 text-xs font-bold transition ${
              activeSection === 'ai'
                ? 'bg-white text-slate-900 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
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
                ? 'bg-white text-slate-900 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Backup JSON & App PWA
          </button>
        </div>

        {activeSection === 'ai' ? (
          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            {/* Provider Selector Grid */}
            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-500">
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
                          ? 'border-slate-900 bg-slate-900 text-white shadow-sm'
                          : 'border-slate-200 bg-slate-50 text-slate-800 hover:border-slate-300'
                      }`}
                    >
                      <p className="text-xs font-extrabold">{p.label}</p>
                      <p
                        className={`mt-0.5 text-[10px] ${
                          active ? 'text-slate-300' : 'text-slate-500'
                        }`}
                      >
                        {p.hint}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Provider Specific Fields */}
            {draft.provider === 'gemini' && (
              <div className="space-y-3">
                {hasEnvKey && !draft.geminiKey && (
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
                    Chave ativa via <code>VITE_GEMINI_API_KEY</code>.
                  </div>
                )}
                <div className="rounded-2xl border border-slate-200/80 bg-[#F6F6F8] p-3.5">
                  <p className="text-xs font-extrabold text-slate-900">
                    Passo a passo rápido (gratuito):
                  </p>
                  <ol className="mt-1.5 list-inside list-decimal space-y-1 text-[11px] text-slate-600">
                    <li>
                      Toque no botão abaixo para abrir o{' '}
                      <a
                        href="https://aistudio.google.com/apikey"
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 font-bold text-slate-950 underline"
                      >
                        Google AI Studio <ExternalLink className="h-3 w-3" />
                      </a>
                    </li>
                    <li>
                      Toque em <strong>Create API key</strong> e copie o código (começa com <code>AIzaSy...</code>)
                    </li>
                    <li>Cole no campo abaixo e toque em <strong>Salvar Configuração IA</strong></li>
                  </ol>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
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
                      className="w-full rounded-2xl border border-slate-300 bg-slate-50 py-3 pr-4 pl-10 text-sm font-medium text-slate-900 focus:border-slate-950 focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            )}

            {draft.provider === 'openai' && (
              <div className="space-y-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    OpenAI API Key
                  </label>
                  <input
                    type="password"
                    value={draft.openaiKey}
                    onChange={(e) => setDraft((prev) => ({ ...prev, openaiKey: e.target.value }))}
                    placeholder="sk-..."
                    className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Modelo</label>
                  <input
                    type="text"
                    value={draft.openaiModel}
                    onChange={(e) => setDraft((prev) => ({ ...prev, openaiModel: e.target.value }))}
                    placeholder="gpt-4o-mini"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-mono text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>
            )}

            {draft.provider === 'claude' && (
              <div className="space-y-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Anthropic Claude API Key
                  </label>
                  <input
                    type="password"
                    value={draft.claudeKey}
                    onChange={(e) => setDraft((prev) => ({ ...prev, claudeKey: e.target.value }))}
                    placeholder="sk-ant-..."
                    className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Modelo</label>
                  <input
                    type="text"
                    value={draft.claudeModel}
                    onChange={(e) => setDraft((prev) => ({ ...prev, claudeModel: e.target.value }))}
                    placeholder="claude-sonnet-4-20250514"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-mono text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>
            )}

            {draft.provider === 'local' && (
              <div className="space-y-3 rounded-2xl border border-indigo-100 bg-indigo-50/50 p-3.5">
                <p className="flex items-center gap-1.5 text-xs font-bold text-indigo-900">
                  <Cpu className="h-4 w-4 text-indigo-600" />
                  Ollama / LM Studio / LocalAI (endpoint compatível com OpenAI)
                </p>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                    URL Base Local
                  </label>
                  <input
                    type="url"
                    value={draft.localBaseUrl}
                    onChange={(e) => setDraft((prev) => ({ ...prev, localBaseUrl: e.target.value }))}
                    placeholder="http://localhost:11434/v1"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-mono text-slate-900 focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                    Nome do Modelo Local
                  </label>
                  <input
                    type="text"
                    value={draft.localModel}
                    onChange={(e) => setDraft((prev) => ({ ...prev, localModel: e.target.value }))}
                    placeholder="llama3.2"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-mono text-slate-900 focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              </div>
            )}

            <div className="flex items-start gap-2.5 rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              <span>
                Suas chaves ficam salvas apenas no navegador (<code>localStorage</code>). Sem chave, o Assistente de Dieta continua funcionando no modo <strong>Local TACO + OMS</strong>!
              </span>
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-50"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="rounded-xl bg-slate-900 px-5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-slate-800"
              >
                Salvar Configuração IA
              </button>
            </div>
          </form>
        ) : (
          <div className="mt-4 space-y-4">
            <p className="text-xs leading-relaxed text-slate-600">
              Todos os seus dados (perfil, layout modular, diário alimentar, favoritos e evolução de peso) são validados com <strong>Zod</strong> e podem ser exportados ou restaurados em 1 arquivo JSON.
            </p>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={onExportBackup}
                className="flex items-center justify-center gap-2 rounded-2xl bg-slate-900 px-4 py-3 text-xs font-bold text-white shadow-sm transition hover:bg-slate-800"
              >
                <Download className="h-4 w-4 text-emerald-400" />
                Exportar Backup (.json)
              </button>

              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs font-bold text-slate-800 transition hover:bg-slate-100"
              >
                <Upload className="h-4 w-4 text-indigo-600" />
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
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                    : 'border-rose-200 bg-rose-50 text-rose-700'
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

            <div className="rounded-2xl border border-indigo-100 bg-indigo-50/60 p-4">
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-100 text-indigo-700">
                  <Smartphone className="h-5 w-5" />
                </div>
                <div className="flex-1">
                  <h4 className="text-xs font-extrabold text-slate-900">
                    Instalar no Celular / Desktop (PWA)
                  </h4>
                  <p className="mt-1 text-[11px] leading-relaxed text-slate-600">
                    O app possui <code>manifest.webmanifest</code> e Service Worker para abrir em tela cheia como aplicativo nativo.
                  </p>
                  {canInstallPwa && (
                    <button
                      type="button"
                      onClick={() => onInstallPwa()}
                      className="mt-3 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-indigo-700"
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
