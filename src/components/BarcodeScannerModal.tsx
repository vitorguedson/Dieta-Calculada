import React, { useEffect, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { ScanBarcode, X, AlertCircle } from 'lucide-react';
import { useModalBehavior } from '../hooks/useModalBehavior';

interface BarcodeScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onDetected: (barcode: string) => void;
}

export const BarcodeScannerModal: React.FC<BarcodeScannerModalProps> = ({
  isOpen,
  onClose,
  onDetected,
}) => {
  const [cameraError, setCameraError] = useState<string | null>(null);
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const containerId = 'dieta-calculada-barcode-reader';

  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    setCameraError(null);

    const startScanner = async () => {
      try {
        const html5QrCode = new Html5Qrcode(containerId);
        scannerRef.current = html5QrCode;
        await html5QrCode.start(
          { facingMode: 'environment' },
          {
            fps: 10,
            qrbox: { width: 260, height: 140 },
          },
          (decodedText) => {
            if (cancelled) return;
            const digits = decodedText.replace(/\D/g, '');
            if (digits.length >= 8) {
              cancelled = true;
              html5QrCode
                .stop()
                .catch(() => {})
                .finally(() => {
                  onDetected(digits);
                  onClose();
                });
            }
          },
          () => {
            // ignore frame-by-frame scan misses
          }
        );
      } catch (err) {
        if (!cancelled) {
          setCameraError(
            err instanceof Error
              ? `Não foi possível acessar a câmera (${err.message}). Você pode digitar o código EAN manualmente.`
              : 'Câmera indisponível neste dispositivo. Digite o código de barras manualmente.'
          );
        }
      }
    };

    const timer = setTimeout(startScanner, 120);

    return () => {
      cancelled = true;
      clearTimeout(timer);
      const inst = scannerRef.current;
      scannerRef.current = null;
      if (inst && inst.isScanning) {
        inst.stop().catch(() => {});
      }
    };
  }, [isOpen, onClose, onDetected]);

  useModalBehavior(isOpen, onClose);

  if (!isOpen) return null;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bevel-card w-full max-w-md rounded-3xl p-5 shadow-2xl"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-500">
              <ScanBarcode className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
                Leitor de Código de Barras
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Aponte para o código EAN da embalagem
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-white/10 dark:hover:text-slate-200"
            aria-label="Fechar leitor"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 overflow-hidden rounded-2xl bg-black">
          <div id={containerId} className="min-h-[240px] w-full" />
        </div>

        {cameraError && (
          <div className="mt-3 flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-700 dark:text-amber-300">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{cameraError}</span>
          </div>
        )}

        <div className="mt-4 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-slate-100 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-200 dark:bg-white/8 dark:text-slate-200 dark:hover:bg-white/14"
          >
            Fechar câmera
          </button>
        </div>
      </div>
    </div>
  );
};
