import React from 'react';
import {
  Camera,
  Image as ImageIcon,
  ScanBarcode,
  MessageSquareText,
  X,
  KeyRound,
} from 'lucide-react';

export type QuickLogAction = 'camera' | 'gallery' | 'taco' | 'text';

interface QuickLogSheetProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectAction: (action: QuickLogAction) => void;
  hasGeminiKey: boolean;
  onOpenGeminiSetup: () => void;
}

export const QuickLogSheet: React.FC<QuickLogSheetProps> = ({
  isOpen,
  onClose,
  onSelectAction,
  hasGeminiKey,
  onOpenGeminiSetup,
}) => {
  if (!isOpen) return null;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 p-3 backdrop-blur-xs sm:items-center sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-[32px] bg-white p-5 shadow-2xl"
      >
        <div className="flex items-center justify-between px-1">
          <div>
            <h3 className="text-base font-extrabold text-slate-950">Registrar Refeição</h3>
            <p className="text-xs text-slate-400">Escolha como deseja calcular as calorias</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200"
            aria-label="Fechar"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {!hasGeminiKey && (
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenGeminiSetup();
            }}
            className="mt-3 flex w-full items-center justify-between rounded-2xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-left text-xs font-semibold text-amber-900"
          >
            <span className="inline-flex items-center gap-2">
              <KeyRound className="h-4 w-4 shrink-0 text-amber-600" />
              Conecte sua chave Gemini para ativar IA real nas fotos
            </span>
            <span className="font-extrabold underline">Colar</span>
          </button>
        )}

        {/* Signature Cal AI 2x2 Big Action Tiles */}
        <div className="mt-4 grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => {
              onClose();
              onSelectAction('camera');
            }}
            className="flex flex-col items-start justify-between rounded-[24px] bg-slate-950 p-4 text-left text-white transition hover:bg-slate-800 active:scale-[0.98]"
          >
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/15">
              <Camera className="h-5 w-5" />
            </div>
            <div className="mt-5">
              <p className="text-sm font-extrabold">Tirar Foto</p>
              <p className="text-[11px] text-slate-300">Abrir câmera agora</p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              onClose();
              onSelectAction('gallery');
            }}
            className="flex flex-col items-start justify-between rounded-[24px] border border-slate-200 bg-slate-50 p-4 text-left text-slate-950 transition hover:border-slate-900 hover:bg-white active:scale-[0.98]"
          >
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white shadow-2xs">
              <ImageIcon className="h-5 w-5 text-slate-900" />
            </div>
            <div className="mt-5">
              <p className="text-sm font-extrabold">Da Galeria</p>
              <p className="text-[11px] text-slate-500">Escolher foto salva</p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              onClose();
              onSelectAction('taco');
            }}
            className="flex flex-col items-start justify-between rounded-[24px] border border-slate-200 bg-slate-50 p-4 text-left text-slate-950 transition hover:border-slate-900 hover:bg-white active:scale-[0.98]"
          >
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white shadow-2xs">
              <ScanBarcode className="h-5 w-5 text-slate-900" />
            </div>
            <div className="mt-5">
              <p className="text-sm font-extrabold">TACO & Barras</p>
              <p className="text-[11px] text-slate-500">597 alimentos + EAN</p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              onClose();
              onSelectAction('text');
            }}
            className="flex flex-col items-start justify-between rounded-[24px] border border-slate-200 bg-slate-50 p-4 text-left text-slate-950 transition hover:border-slate-900 hover:bg-white active:scale-[0.98]"
          >
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white shadow-2xs">
              <MessageSquareText className="h-5 w-5 text-slate-900" />
            </div>
            <div className="mt-5">
              <p className="text-sm font-extrabold">Descrever</p>
              <p className="text-[11px] text-slate-500">Digitar o que comeu</p>
            </div>
          </button>
        </div>
      </div>
    </div>
  );
};
