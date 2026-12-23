import React, { useState } from 'react';
import {
  Send,
  X,
  Copy,
  Check
} from 'lucide-react';
import { Member, DuePayment, BankAccountDetails } from '../types';
import { formatCLP } from '../lib/exportUtils';

interface RemindersModalProps {
  isOpen: boolean;
  onClose: () => void;
  dues: DuePayment[];
  members: Member[];
  bankDetails: BankAccountDetails;
  onTriggerRealtimePushAlert: (title: string, message: string) => void;
}

export const RemindersModal: React.FC<RemindersModalProps> = ({
  isOpen,
  onClose,
  dues,
  members,
  bankDetails,
}) => {
  const [selectedDueId, setSelectedDueId] = useState<string>(dues.find(d => d.status === 'Atrasado' || d.status === 'Pendiente')?.id || dues[0]?.id || '');
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const pendingDues = dues.filter((d) => d.status === 'Pendiente' || d.status === 'Atrasado' || d.status === 'Parcial');
  const selectedDue = dues.find((d) => d.id === selectedDueId) || pendingDues[0] || dues[0];
  const selectedMember = members.find((m) => m.id === selectedDue?.memberId);

  const generateWhatsAppText = () => {
    if (!selectedDue) return '';
    const pendingAmount = selectedDue.amount - selectedDue.amountPaid;

    return `🎭 *Carecueca Teatro*
*Recordatorio de Cuota*

Hola *${selectedDue.memberName}*, te recordamos la cuota de *${selectedDue.periodTitle}* por *${formatCLP(pendingAmount)}*.

*Datos de transferencia:*
• Banco: ${bankDetails.bankName}
• Cuenta: ${bankDetails.accountType} N° ${bankDetails.accountNumber}
• Titular: ${bankDetails.holderName} (${bankDetails.holderRut})
• Comprobante a: ${bankDetails.emailForReceipt}

¡Muchas gracias!`;
  };

  const whatsappMessage = generateWhatsAppText();

  const handleOpenWhatsApp = () => {
    if (!selectedMember) return;
    const cleanPhone = selectedMember.phone.replace(/[^\d+]/g, '');
    window.open(`https://wa.me/${cleanPhone}?text=${encodeURIComponent(whatsappMessage)}`, '_blank');
  };

  const handleCopyMessage = () => {
    navigator.clipboard.writeText(whatsappMessage);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 bg-slate-900/35 backdrop-blur-[1px] z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-xl max-w-xl w-full p-5 shadow-lg border border-slate-200 relative">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <h3 className="text-base font-semibold text-slate-900">Recordatorios de cobro</h3>
        <p className="text-xs text-slate-500 mt-0.5 mb-4">Envía un recordatorio directo por WhatsApp</p>

        {pendingDues.length > 0 && selectedDue ? (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-1 border border-slate-200/80 rounded-lg divide-y divide-slate-100 max-h-64 overflow-y-auto text-xs">
              {pendingDues.map((d, idx) => (
                <button
                  key={`${d.id}-${idx}`}
                  type="button"
                  onClick={() => setSelectedDueId(d.id)}
                  className={`w-full text-left px-3 py-2.5 transition-colors cursor-pointer ${
                    selectedDue.id === d.id
                      ? 'bg-slate-900 text-white'
                      : 'bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <div className="truncate font-medium">{d.memberName}</div>
                  <div className={`text-[11px] tabular-nums mt-0.5 ${selectedDue.id === d.id ? 'text-slate-300' : 'text-slate-400'}`}>
                    {d.periodTitle} · {formatCLP(d.amount - d.amountPaid)}
                  </div>
                </button>
              ))}
            </div>

            <div className="sm:col-span-2 space-y-3 text-xs">
              <textarea
                readOnly
                rows={7}
                value={whatsappMessage}
                className="w-full p-3 bg-slate-50 border border-slate-200/80 rounded-lg font-mono text-[11px] text-slate-700 focus:outline-none"
              />

              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={handleCopyMessage}
                  className="px-3 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 font-medium rounded-lg text-xs inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? 'Copiado' : 'Copiar'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleOpenWhatsApp}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-medium rounded-lg text-xs inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>WhatsApp</span>
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="text-center py-8 text-xs text-slate-400">
            No hay cuotas pendientes.
          </div>
        )}
      </div>
    </div>
  );
};
