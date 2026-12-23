import React, { useState } from 'react';
import { X, Loader2 } from 'lucide-react';

interface ResetNonMemberDataModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => Promise<void>;
  membersCount: number;
  duesCount: number;
}

export const ResetNonMemberDataModal: React.FC<ResetNonMemberDataModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  membersCount,
  duesCount
}) => {
  const [confirmWord, setConfirmWord] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);

  if (!isOpen) return null;

  const handleExecute = async () => {
    if (confirmWord.trim().toLowerCase() !== 'reiniciar') return;
    try {
      setIsProcessing(true);
      await onConfirm();
    } finally {
      setIsProcessing(false);
      setConfirmWord('');
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/35 backdrop-blur-[1px] z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-xl max-w-sm w-full p-5 shadow-lg border border-slate-200 relative">
        <button
          type="button"
          onClick={onClose}
          disabled={isProcessing}
          className="absolute top-4 right-4 p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <h3 className="text-base font-semibold text-slate-900 mb-1">
          Reiniciar pagos y cuotas
        </h3>
        <p className="text-xs text-slate-500 mb-4 leading-relaxed">
          Se eliminarán {duesCount} cuota(s) y todos los registros de pago. Se conservarán los <strong>{membersCount} socios</strong>.
        </p>

        <div className="mb-4">
          <label className="block text-xs text-slate-600 mb-1.5">
            Escribe <strong className="text-rose-600">reiniciar</strong> para confirmar:
          </label>
          <input
            type="text"
            value={confirmWord}
            onChange={(e) => setConfirmWord(e.target.value)}
            placeholder="reiniciar"
            disabled={isProcessing}
            className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-900 focus:outline-none focus:border-slate-400 focus:bg-white"
          />
        </div>

        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            disabled={isProcessing}
            className="px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-100 rounded-lg font-medium cursor-pointer"
          >
            Cancelar
          </button>

          <button
            type="button"
            onClick={handleExecute}
            disabled={confirmWord.trim().toLowerCase() !== 'reiniciar' || isProcessing}
            className={`px-3.5 py-1.5 rounded-lg font-medium text-xs inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
              confirmWord.trim().toLowerCase() === 'reiniciar' && !isProcessing
                ? 'bg-rose-600 hover:bg-rose-700 text-white'
                : 'bg-slate-100 text-slate-400 cursor-not-allowed'
            }`}
          >
            {isProcessing && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            <span>{isProcessing ? 'Borrando...' : 'Confirmar'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
