import React, { useRef, useState } from 'react';
import {
  KeyRound,
  Sparkles,
  ShieldCheck,
  X,
  ExternalLink,
  Trash2,
  Download,
  Upload,
  CheckCircle2,
  AlertCircle,
  Smartphone,
} from 'lucide-react';

interface ApiKeyModalProps {
  isOpen: boolean;
  onClose: () => void;
  apiKey: string;
  onSave: (key: string) => void;
  hasEnvKey: boolean;
  onExportBackup: () => void;
  onImportBackup: (rawJson: string) => { ok: true; summary: string } | { ok: false; error: string };
  canInstallPwa: boolean;
  onInstallPwa: () => Promise<boolean>;
}

export const ApiKeyModal: React.FC<ApiKeyModalProps> = ({
  isOpen,
  onClose,
  apiKey,
  onSave,
  hasEnvKey,
  onExportBackup,
  onImportBackup,
  canInstallPwa,
  onInstallPwa,
}) => {
  const [draft, setDraft] = useState(apiKey);
  const [activeSection, setActiveSection] = useState<'ai' | 'backup'>('ai');
  const [importFeedback, setImportFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(draft);
    onClose();
  };

  const handleBackupFile = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = String(reader.result || '');
      const res = onImportBackup(content);
      if (res.ok) {
        setImportFeedback({ ok: true, text: res.summary });
      } else {
        setImportFeedback({ ok: false, text: res.error });
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900">
                Configurações, IA & Backup JSON
              </h3>
              <p className="text-xs text-slate-500">
                Gemini Vision (<code className="rounded bg-slate-100 px-1 font-mono">gemini-4-hydrogen</code>) · Validação Zod · PWA
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
            aria-label="Fechar modal"
          >
            <X className="h-5 w-5" />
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
            Chave Gemini AI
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
          <>
            <p className="mt-4 text-sm leading-relaxed text-slate-600">
              Conecte sua chave da API do Google Gemini para analisar <strong>fotos reais de pratos</strong> e <strong>descrições em texto natural</strong> com saída validada em Zod.
            </p>

            {hasEnvKey && !apiKey && (
              <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800">
                Uma chave já está configurada via variável de ambiente (<code>VITE_GEMINI_API_KEY</code>). Você pode sobrescrevê-la abaixo se desejar.
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Gemini API Key
                </label>
                <div className="relative">
                  <KeyRound className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="password"
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    placeholder="AIzaSy..."
                    className="w-full rounded-xl border border-slate-300 bg-slate-50 py-2.5 pr-4 pl-10 text-sm text-slate-900 transition focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                  />
                </div>
              </div>

              <div className="flex items-start gap-2.5 rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                <span>
                  Sua chave fica salva apenas localmente no navegador (<code>localStorage</code>). Sem ela, você ainda usa TACO, Open Food Facts, Parser de Texto Local e pratos de exemplo!
                </span>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <a
                  href="https://aistudio.google.com/apikey"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 hover:text-emerald-800 hover:underline"
                >
                  Criar chave no Google AI Studio
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>

                <div className="flex items-center gap-2">
                  {apiKey && (
                    <button
                      type="button"
                      onClick={() => {
                        setDraft('');
                        onSave('');
                        onClose();
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-600 transition hover:bg-rose-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Remover
                    </button>
                  )}
                  <button
                    type="submit"
                    className="rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800"
                  >
                    Salvar chave
                  </button>
                </div>
              </div>
            </form>
          </>
        ) : (
          <div className="mt-4 space-y-4">
            <p className="text-xs leading-relaxed text-slate-600">
              Todos os seus dados (perfil, histórico de refeições, pratos favoritos, evolução de peso e cargas de treino) são validados com <strong>Zod</strong> e podem ser exportados ou restaurados entre dispositivos em 1 arquivo JSON.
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

            {/* PWA Install Card */}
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
                    O app possui <code>manifest.webmanifest</code> e Service Worker para abrir em tela cheia como aplicativo nativo. No Chrome/Edge clique no botão abaixo (ou use <em>Adicionar à Tela Inicial</em> no iOS/Android).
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
