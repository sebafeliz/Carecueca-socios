import React, { useState } from 'react';
import {
  Search,
  Plus,
  Send,
  X,
  Calendar,
  Trash2,
  RotateCcw,
  MessageSquare,
  Mail,
  Copy,
  Check
} from 'lucide-react';
import { Member, DuePayment, QuotaPeriod, PaymentStatus, PaymentMethod } from '../types';
import { formatCLP } from '../lib/exportUtils';

interface DuesManagementProps {
  members: Member[];
  dues: DuePayment[];
  periods: QuotaPeriod[];
  selectedPeriodId: string;
  setSelectedPeriodId: (id: string) => void;
  onUpdateDue: (due: DuePayment) => void;
  onDeleteDue?: (dueId: string) => void;
  onCreatePeriod: (title: string, year: number, month: number, dueDate: string, baseAmount: number) => void;
  onSendWhatsAppReminder: (due: DuePayment) => void;
  bankDetails: any;
  onOpenWipeModal?: () => void;
  onGenerateDuesForCurrentPeriod?: () => void;
}

export const DuesManagement: React.FC<DuesManagementProps> = ({
  members,
  dues,
  periods,
  selectedPeriodId,
  setSelectedPeriodId,
  onUpdateDue,
  onDeleteDue,
  onCreatePeriod,
  onSendWhatsAppReminder,
  onOpenWipeModal,
  onGenerateDuesForCurrentPeriod,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('Todos');

  // Modal: Register/Edit Payment
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [selectedDue, setSelectedDue] = useState<DuePayment | null>(null);
  const [amountToPay, setAmountToPay] = useState<number>(5000);
  const [payMethod, setPayMethod] = useState<PaymentMethod>('Transferencia Bancaria');
  const [receiptNo, setReceiptNo] = useState<string>('');
  const [payNotes, setPayNotes] = useState<string>('');

  // Modal: Delete confirmation
  const [paymentToDelete, setPaymentToDelete] = useState<DuePayment | null>(null);
  const [dueToDelete, setDueToDelete] = useState<DuePayment | null>(null);

  // Modal: New Period
  const [periodModalOpen, setPeriodModalOpen] = useState(false);
  const [newPeriodMonth, setNewPeriodMonth] = useState<number>(new Date().getMonth() + 1);
  const [newPeriodYear, setNewPeriodYear] = useState<number>(new Date().getFullYear());
  const [newPeriodDueDate, setNewPeriodDueDate] = useState<string>(
    `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}-10`
  );
  const [newPeriodBaseAmount, setNewPeriodBaseAmount] = useState<number>(5000);

  // Modal: Reset period payments
  const [resetModalOpen, setResetModalOpen] = useState(false);

  // Modal: Payment Confirmation Message
  const [confirmModalOpen, setConfirmModalOpen] = useState(false);
  const [confirmDue, setConfirmDue] = useState<DuePayment | null>(null);
  const [copiedSuccess, setCopiedSuccess] = useState(false);

  const currentPeriod = periods.find((p) => p.id === selectedPeriodId) || periods[periods.length - 1];

  const getConfirmationText = (due: DuePayment) => {
    const dateStr = due.paidAt ? due.paidAt.split(' ')[0] : new Date().toISOString().split('T')[0];
    return `🎭 *Carecueca Teatro*
*Comprobante de Pago*

Hola *${due.memberName}*, confirmamos tu pago:
• *Período:* ${due.periodTitle}
• *Monto:* ${formatCLP(due.amountPaid)}
• *Método:* ${due.paymentMethod || 'Transferencia'}
• *Comprobante:* ${due.receiptNumber || 'REC-CONFIRMED'}
• *Fecha:* ${dateStr}

¡Muchas gracias por tu aporte!`;
  };

  const handleOpenConfirmModal = (due: DuePayment) => {
    setConfirmDue(due);
    setConfirmModalOpen(true);
    setCopiedSuccess(false);
  };

  const handleSendWhatsAppConfirmation = (due: DuePayment) => {
    const member = members.find((m) => m.id === due.memberId);
    const rawPhone = member?.phone || '';
    const cleanPhone = rawPhone.replace(/[^\d]/g, '');
    const formattedPhone = cleanPhone.length === 9 && cleanPhone.startsWith('9') ? `56${cleanPhone}` : cleanPhone;
    const msg = getConfirmationText(due);
    window.open(`https://wa.me/${formattedPhone}?text=${encodeURIComponent(msg)}`, '_blank');
  };

  const handleSendEmailConfirmation = (due: DuePayment) => {
    const member = members.find((m) => m.id === due.memberId);
    const email = member?.email || '';
    const subject = `Confirmación de Pago - Cuota ${due.periodTitle} - Carecueca Teatro`;
    const msg = getConfirmationText(due);
    window.open(`mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(msg)}`, '_blank');
  };

  const handleCopyConfirmationText = (due: DuePayment) => {
    navigator.clipboard.writeText(getConfirmationText(due));
    setCopiedSuccess(true);
    setTimeout(() => setCopiedSuccess(false), 2500);
  };

  const periodDues = dues.filter((d) => d.periodTitle === currentPeriod?.title || d.month === currentPeriod?.month);
  const paidPeriodDues = periodDues.filter((d) => d.amountPaid > 0 || d.status === 'Pagado' || d.status === 'Parcial');

  const handleResetSingleDue = (due: DuePayment) => {
    const todayStr = new Date().toISOString().split('T')[0];
    const isOverdue = due.dueDate && due.dueDate < todayStr;
    const isExempt = due.status === 'Exento';

    onUpdateDue({
      ...due,
      amountPaid: 0,
      status: isExempt ? 'Exento' : (isOverdue ? 'Atrasado' : 'Pendiente'),
      paidAt: undefined,
      paymentMethod: undefined,
      receiptNumber: undefined,
      notes: '',
      updatedAt: new Date().toISOString()
    });
  };

  const handleResetAllPeriodPayments = () => {
    if (paidPeriodDues.length === 0) return;
    const todayStr = new Date().toISOString().split('T')[0];

    paidPeriodDues.forEach((due) => {
      const isOverdue = due.dueDate && due.dueDate < todayStr;
      const isExempt = due.status === 'Exento';

      onUpdateDue({
        ...due,
        amountPaid: 0,
        status: isExempt ? 'Exento' : (isOverdue ? 'Atrasado' : 'Pendiente'),
        paidAt: undefined,
        paymentMethod: undefined,
        receiptNumber: undefined,
        notes: '',
        updatedAt: new Date().toISOString()
      });
    });

    setResetModalOpen(false);
  };

  const filteredDues = periodDues.filter((d) => {
    const matchesSearch =
      d.memberName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      d.notes?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'Todos' || d.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const openPaymentModal = (due: DuePayment) => {
    setSelectedDue(due);
    setAmountToPay(due.amountPaid > 0 ? due.amountPaid : due.amount);
    setPayMethod(due.paymentMethod || 'Transferencia Bancaria');
    setReceiptNo(due.receiptNumber || `REC-${due.year}${String(due.month).padStart(2, '0')}-${Math.floor(Math.random() * 89 + 10)}`);
    setPayNotes(due.notes || '');
    setPaymentModalOpen(true);
  };

  const handleRegisterPaymentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDue) return;

    const newAmountPaid = Number(amountToPay);
    let newStatus: PaymentStatus = 'Parcial';

    if (newAmountPaid >= selectedDue.amount) {
      newStatus = 'Pagado';
    } else if (newAmountPaid <= 0) {
      const todayStr = new Date().toISOString().split('T')[0];
      const isOverdue = selectedDue.dueDate && selectedDue.dueDate < todayStr;
      newStatus = selectedDue.status === 'Exento' ? 'Exento' : (isOverdue ? 'Atrasado' : 'Pendiente');
    }

    const updated: DuePayment = {
      ...selectedDue,
      amountPaid: Math.max(0, newAmountPaid),
      status: newStatus,
      paidAt: newAmountPaid > 0
        ? (selectedDue.paidAt || new Date().toISOString().replace('T', ' ').substring(0, 16))
        : undefined,
      paymentMethod: newAmountPaid > 0 ? payMethod : undefined,
      receiptNumber: newAmountPaid > 0 ? receiptNo : undefined,
      notes: payNotes,
      updatedAt: new Date().toISOString()
    };

    onUpdateDue(updated);
    setPaymentModalOpen(false);

    if (newAmountPaid > 0) {
      setConfirmDue(updated);
      setConfirmModalOpen(true);
      setCopiedSuccess(false);
    }
  };

  const confirmDeletePayment = (due: DuePayment) => {
    const todayStr = new Date().toISOString().split('T')[0];
    const isOverdue = due.dueDate && due.dueDate < todayStr;
    const isExempt = due.status === 'Exento';

    onUpdateDue({
      ...due,
      amountPaid: 0,
      status: isExempt ? 'Exento' : (isOverdue ? 'Atrasado' : 'Pendiente'),
      paidAt: undefined,
      paymentMethod: undefined,
      receiptNumber: undefined,
      notes: '',
      updatedAt: new Date().toISOString()
    });
    setPaymentToDelete(null);
    setPaymentModalOpen(false);
  };

  const confirmDeleteDue = (due: DuePayment) => {
    if (onDeleteDue) {
      onDeleteDue(due.id);
    }
    setDueToDelete(null);
    setPaymentToDelete(null);
    setPaymentModalOpen(false);
  };

  const handleCreatePeriodSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const monthNames = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];
    const title = `${monthNames[newPeriodMonth - 1]} ${newPeriodYear}`;
    onCreatePeriod(title, newPeriodYear, newPeriodMonth, newPeriodDueDate, newPeriodBaseAmount);
    setPeriodModalOpen(false);
  };

  const getStatusText = (status: PaymentStatus) => {
    switch (status) {
      case 'Pagado':
        return <span className="text-emerald-700 font-medium">Pagado</span>;
      case 'Atrasado':
        return <span className="text-rose-600 font-medium">Atrasado</span>;
      case 'Pendiente':
        return <span className="text-amber-700 font-medium">Pendiente</span>;
      case 'Parcial':
        return <span className="text-indigo-600 font-medium">Parcial</span>;
      case 'Exento':
        return <span className="text-slate-400">Exento</span>;
    }
  };

  const totalCollected = periodDues.reduce((sum, d) => sum + (d.amountPaid || 0), 0);
  const totalExpected = periodDues.reduce((sum, d) => d.status === 'Exento' ? sum : sum + (d.amount || 0), 0);
  const paidCount = periodDues.filter((d) => d.status === 'Pagado').length;
  const pendingBalance = Math.max(0, totalExpected - totalCollected);
  const percentCollected = totalExpected > 0 ? Math.min(100, Math.round((totalCollected / totalExpected) * 100)) : 0;

  return (
    <div className="space-y-5">
      {/* Header & Period */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <h1 className="text-xl font-semibold text-slate-900 tracking-tight">Cuotas</h1>
          <select
            value={selectedPeriodId}
            onChange={(e) => setSelectedPeriodId(e.target.value)}
            className="px-2.5 py-1.5 bg-white border border-slate-200/90 rounded-lg text-xs font-medium text-slate-800 cursor-pointer focus:outline-none focus:border-slate-400"
          >
            {periods.map((p, idx) => (
              <option key={`${p.id}-${idx}`} value={p.id}>
                {p.title}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={() => setPeriodModalOpen(true)}
          className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white font-medium rounded-lg text-xs transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Nuevo mes</span>
        </button>
      </div>

      {/* Unified 3-Metric Strip */}
      <div className="bg-white rounded-xl border border-slate-200/80 grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-slate-100">
        <div className="p-4">
          <span className="text-xs text-slate-400 block">Recaudado</span>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="text-lg font-semibold text-slate-900 tabular-nums">{formatCLP(totalCollected)}</span>
            <span className="text-xs font-medium text-emerald-700 tabular-nums">{percentCollected}%</span>
          </div>
        </div>

        <div className="p-4">
          <span className="text-xs text-slate-400 block">Pendiente</span>
          <span className="text-lg font-semibold text-slate-900 tabular-nums block mt-1">{formatCLP(pendingBalance)}</span>
        </div>

        <div className="p-4">
          <span className="text-xs text-slate-400 block">Al día</span>
          <div className="flex items-baseline gap-1.5 mt-1">
            <span className="text-lg font-semibold text-slate-900 tabular-nums">{paidCount}</span>
            <span className="text-xs text-slate-400 tabular-nums">/ {periodDues.length}</span>
          </div>
        </div>
      </div>

      {/* Inline Search & Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative w-full sm:w-64">
          <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            placeholder="Buscar socio..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-8 pr-3 py-1.5 bg-white border border-slate-200/90 rounded-lg text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-slate-400"
          />
        </div>

        <div className="flex items-center gap-1 overflow-x-auto text-xs">
          {['Todos', 'Pagado', 'Pendiente', 'Atrasado', 'Exento'].map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={`px-2.5 py-1 rounded-md font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                statusFilter === status
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      {/* Minimalist Dues List */}
      <div className="bg-white rounded-xl border border-slate-200/80 overflow-hidden">
        {filteredDues.length > 0 ? (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 text-slate-400 font-medium">
                    <th className="py-2.5 px-4">Socio</th>
                    <th className="py-2.5 px-4 text-right">Cuota</th>
                    <th className="py-2.5 px-4 text-right">Pagado</th>
                    <th className="py-2.5 px-4">Estado</th>
                    <th className="py-2.5 px-4 text-right">Acción</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredDues.map((due, idx) => {
                    const isPaid = due.amountPaid > 0 || due.status === 'Pagado' || due.status === 'Parcial';
                    return (
                      <tr key={`${due.id}-${idx}`} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3 px-4 font-medium text-slate-900">{due.memberName}</td>
                        <td className="py-3 px-4 text-right text-slate-600 tabular-nums">{formatCLP(due.amount)}</td>
                        <td className="py-3 px-4 text-right font-semibold text-slate-900 tabular-nums">
                          {formatCLP(due.amountPaid)}
                        </td>
                        <td className="py-3 px-4">{getStatusText(due.status)}</td>
                        <td className="py-3 px-4 text-right">
                          <div className="inline-flex items-center justify-end gap-2">
                            {isPaid ? (
                              <button
                                type="button"
                                onClick={() => handleOpenConfirmModal(due)}
                                title="Enviar confirmación"
                                className="p-1.5 text-emerald-700 hover:bg-emerald-50 rounded-md transition-colors cursor-pointer"
                              >
                                <MessageSquare className="w-3.5 h-3.5" />
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => onSendWhatsAppReminder(due)}
                                title="Enviar recordatorio por WhatsApp"
                                className="p-1.5 text-amber-600 hover:bg-amber-50 rounded-md transition-colors cursor-pointer"
                              >
                                <Send className="w-3.5 h-3.5" />
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() => openPaymentModal(due)}
                              className={`px-3 py-1 rounded-md font-medium text-xs transition-colors cursor-pointer whitespace-nowrap ${
                                due.status === 'Pagado'
                                  ? 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                                  : 'bg-slate-900 hover:bg-slate-800 text-white'
                              }`}
                            >
                              {due.status === 'Pagado' ? 'Editar' : 'Pagar'}
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Clean List */}
            <div className="md:hidden divide-y divide-slate-100">
              {filteredDues.map((due, idx) => {
                const isPaid = due.amountPaid > 0 || due.status === 'Pagado' || due.status === 'Parcial';
                return (
                  <div key={`${due.id}-${idx}`} className="p-4 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="font-medium text-slate-900 text-sm truncate">{due.memberName}</div>
                      <div className="text-xs text-slate-500 mt-0.5 flex items-center gap-2 tabular-nums">
                        <span>{formatCLP(due.amountPaid)} / {formatCLP(due.amount)}</span>
                        <span>·</span>
                        {getStatusText(due.status)}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {isPaid ? (
                        <button
                          type="button"
                          onClick={() => handleOpenConfirmModal(due)}
                          title="Enviar confirmación"
                          className="p-2 text-emerald-700 hover:bg-emerald-50 rounded-md cursor-pointer"
                        >
                          <MessageSquare className="w-4 h-4" />
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onSendWhatsAppReminder(due)}
                          title="Enviar recordatorio"
                          className="p-2 text-amber-600 hover:bg-amber-50 rounded-md cursor-pointer"
                        >
                          <Send className="w-4 h-4" />
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => openPaymentModal(due)}
                        className={`px-3 py-1.5 rounded-md font-medium text-xs cursor-pointer whitespace-nowrap ${
                          due.status === 'Pagado'
                            ? 'text-slate-600 border border-slate-200 hover:bg-slate-50'
                            : 'bg-slate-900 hover:bg-slate-800 text-white'
                        }`}
                      >
                        {due.status === 'Pagado' ? 'Editar' : 'Pagar'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        ) : (
          <div className="text-center py-12 px-4 space-y-3">
            {periodDues.length === 0 ? (
              <>
                <p className="text-xs text-slate-500">
                  No hay cuotas generadas para <strong>{currentPeriod?.title || 'este período'}</strong>.
                </p>
                {onGenerateDuesForCurrentPeriod && members.length > 0 && (
                  <button
                    type="button"
                    onClick={onGenerateDuesForCurrentPeriod}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-medium transition-colors cursor-pointer"
                  >
                    <Calendar className="w-3.5 h-3.5" />
                    <span>Generar cuotas ({members.length} socios)</span>
                  </button>
                )}
              </>
            ) : (
              <p className="text-xs text-slate-400">No hay cuotas para este filtro.</p>
            )}
          </div>
        )}

        {/* Quiet Footer Actions */}
        {periodDues.length > 0 && (
          <div className="px-4 py-2.5 border-t border-slate-100 flex items-center justify-between text-xs text-slate-400">
            <button
              type="button"
              onClick={() => setResetModalOpen(true)}
              className="hover:text-rose-600 transition-colors cursor-pointer inline-flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reiniciar pagos</span>
            </button>
            <span className="tabular-nums">{filteredDues.length} de {periodDues.length}</span>
          </div>
        )}
      </div>

      {/* Modal: Register / Edit Payment */}
      {paymentModalOpen && selectedDue && (
        <div className="fixed inset-0 bg-slate-900/35 backdrop-blur-[1px] z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-md w-full p-5 shadow-lg border border-slate-200 relative">
            <button
              type="button"
              onClick={() => setPaymentModalOpen(false)}
              className="absolute top-4 right-4 p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="mb-4">
              <h3 className="text-base font-semibold text-slate-900">
                {selectedDue.amountPaid > 0 ? 'Editar pago' : 'Registrar pago'}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {selectedDue.memberName} · {selectedDue.periodTitle} · Cuota {formatCLP(selectedDue.amount)}
              </p>
            </div>

            <form onSubmit={handleRegisterPaymentSubmit} className="space-y-3 text-xs">
              <div>
                <label className="block font-medium text-slate-700 mb-1">Monto pagado ($ CLP)</label>
                <input
                  type="number"
                  required
                  min="0"
                  max="1000000"
                  value={amountToPay}
                  onChange={(e) => setAmountToPay(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm font-semibold text-slate-900 tabular-nums focus:outline-none focus:border-slate-400 focus:bg-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Método</label>
                  <select
                    value={payMethod}
                    onChange={(e) => setPayMethod(e.target.value as PaymentMethod)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-900 focus:outline-none focus:border-slate-400 focus:bg-white cursor-pointer"
                  >
                    <option value="Transferencia Bancaria">Transferencia</option>
                    <option value="Efectivo">Efectivo</option>
                    <option value="MercadoPago">MercadoPago</option>
                    <option value="Tarjeta Débito/Crédito">Tarjeta</option>
                    <option value="Otro">Otro</option>
                  </select>
                </div>

                <div>
                  <label className="block font-medium text-slate-700 mb-1">Comprobante</label>
                  <input
                    type="text"
                    placeholder="REC-001"
                    value={receiptNo}
                    onChange={(e) => setReceiptNo(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg font-mono text-xs text-slate-900 focus:outline-none focus:border-slate-400 focus:bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Notas</label>
                <input
                  type="text"
                  placeholder="Opcional"
                  value={payNotes}
                  onChange={(e) => setPayNotes(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-900 focus:outline-none focus:border-slate-400 focus:bg-white"
                />
              </div>

              <div className="pt-3 flex items-center justify-between border-t border-slate-100 mt-2">
                {selectedDue.amountPaid > 0 || selectedDue.status === 'Pagado' || selectedDue.status === 'Parcial' ? (
                  <button
                    type="button"
                    onClick={() => setPaymentToDelete(selectedDue)}
                    className="text-xs font-medium text-rose-600 hover:underline cursor-pointer"
                  >
                    Anular pago
                  </button>
                ) : onDeleteDue ? (
                  <button
                    type="button"
                    onClick={() => setDueToDelete(selectedDue)}
                    className="text-xs font-medium text-slate-400 hover:text-rose-600 cursor-pointer"
                  >
                    Quitar cuota
                  </button>
                ) : <div />}

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPaymentModalOpen(false)}
                    className="px-3 py-2 text-slate-600 hover:bg-slate-100 rounded-lg font-medium cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg font-medium cursor-pointer"
                  >
                    Guardar
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: New Period */}
      {periodModalOpen && (
        <div className="fixed inset-0 bg-slate-900/35 backdrop-blur-[1px] z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-sm w-full p-5 shadow-lg border border-slate-200 relative">
            <button
              type="button"
              onClick={() => setPeriodModalOpen(false)}
              className="absolute top-4 right-4 p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <h3 className="text-base font-semibold text-slate-900 mb-4">Nuevo mes</h3>

            <form onSubmit={handleCreatePeriodSubmit} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Mes</label>
                  <select
                    value={newPeriodMonth}
                    onChange={(e) => setNewPeriodMonth(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-900 cursor-pointer focus:outline-none focus:border-slate-400"
                  >
                    {["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"].map((m, idx) => (
                      <option key={m} value={idx + 1}>{m}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-medium text-slate-700 mb-1">Año</label>
                  <input
                    type="number"
                    value={newPeriodYear}
                    onChange={(e) => setNewPeriodYear(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-900 tabular-nums focus:outline-none focus:border-slate-400"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Vencimiento</label>
                  <input
                    type="date"
                    required
                    value={newPeriodDueDate}
                    onChange={(e) => setNewPeriodDueDate(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-900 focus:outline-none focus:border-slate-400"
                  />
                </div>

                <div>
                  <label className="block font-medium text-slate-700 mb-1">Cuota base ($)</label>
                  <input
                    type="number"
                    required
                    value={newPeriodBaseAmount}
                    onChange={(e) => setNewPeriodBaseAmount(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-900 tabular-nums focus:outline-none focus:border-slate-400"
                  />
                </div>
              </div>

              <div className="pt-3 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setPeriodModalOpen(false)}
                  className="px-3 py-2 text-slate-600 hover:bg-slate-100 rounded-lg font-medium cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg font-medium cursor-pointer"
                >
                  Generar cuotas
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Reset Period Payments */}
      {resetModalOpen && (
        <div className="fixed inset-0 bg-slate-900/35 backdrop-blur-[1px] z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-md w-full p-5 shadow-lg border border-slate-200 relative max-h-[85vh] flex flex-col">
            <button
              type="button"
              onClick={() => setResetModalOpen(false)}
              className="absolute top-4 right-4 p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <h3 className="text-base font-semibold text-slate-900">Reiniciar pagos</h3>
            <p className="text-xs text-slate-500 mt-0.5 mb-3">
              {currentPeriod?.title} · {paidPeriodDues.length} pagado(s)
            </p>

            <div className="flex-1 overflow-y-auto divide-y divide-slate-100 border-y border-slate-100 my-1">
              {paidPeriodDues.length > 0 ? (
                paidPeriodDues.map((due) => (
                  <div key={due.id} className="py-2.5 flex items-center justify-between text-xs">
                    <div>
                      <span className="font-medium text-slate-900 block">{due.memberName}</span>
                      <span className="text-slate-400 tabular-nums">{formatCLP(due.amountPaid)}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleResetSingleDue(due)}
                      className="text-rose-600 hover:underline font-medium cursor-pointer"
                    >
                      Reiniciar
                    </button>
                  </div>
                ))
              ) : (
                <div className="py-8 text-center text-xs text-slate-400">
                  No hay pagos registrados en este período.
                </div>
              )}
            </div>

            <div className="pt-4 flex flex-wrap items-center justify-between gap-2">
              {onOpenWipeModal ? (
                <button
                  type="button"
                  onClick={() => {
                    setResetModalOpen(false);
                    onOpenWipeModal();
                  }}
                  className="text-xs font-medium text-rose-600 hover:underline cursor-pointer"
                >
                  Borrar todo excepto socios
                </button>
              ) : <div />}

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setResetModalOpen(false)}
                  className="px-3 py-1.5 text-slate-600 hover:bg-slate-100 rounded-lg text-xs font-medium cursor-pointer"
                >
                  Cerrar
                </button>
                {paidPeriodDues.length > 0 && (
                  <button
                    type="button"
                    onClick={handleResetAllPeriodPayments}
                    className="px-3.5 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-medium cursor-pointer"
                  >
                    Reiniciar todos
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Payment Confirmation */}
      {confirmModalOpen && confirmDue && (
        <div className="fixed inset-0 bg-slate-900/35 backdrop-blur-[1px] z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-md w-full p-5 shadow-lg border border-slate-200 relative">
            <button
              type="button"
              onClick={() => setConfirmModalOpen(false)}
              className="absolute top-4 right-4 p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <h3 className="text-base font-semibold text-slate-900">Confirmación de pago</h3>
            <p className="text-xs text-slate-500 mt-0.5 mb-3">
              {confirmDue.memberName} · {confirmDue.periodTitle}
            </p>

            <div className="mb-4 bg-slate-50 border border-slate-200/80 p-3 rounded-lg text-xs font-mono text-slate-700 whitespace-pre-line leading-relaxed max-h-48 overflow-y-auto">
              {getConfirmationText(confirmDue)}
            </div>

            <div className="space-y-2">
              <button
                type="button"
                onClick={() => handleSendWhatsAppConfirmation(confirmDue)}
                className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-medium text-xs flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Enviar por WhatsApp</span>
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handleSendEmailConfirmation(confirmDue)}
                  className="py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-lg font-medium text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Mail className="w-3.5 h-3.5" />
                  <span>Correo</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleCopyConfirmationText(confirmDue)}
                  className="py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-lg font-medium text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  {copiedSuccess ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedSuccess ? 'Copiado' : 'Copiar'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Delete Payment Confirmation */}
      {paymentToDelete && (
        <div className="fixed inset-0 bg-slate-900/35 backdrop-blur-[1px] z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-sm w-full p-5 shadow-lg border border-slate-200 space-y-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">¿Anular este pago?</h3>
              <p className="text-xs text-slate-500 mt-1">
                El pago de <strong>{formatCLP(paymentToDelete.amountPaid)}</strong> de <strong>{paymentToDelete.memberName}</strong> volverá a estado pendiente.
              </p>
            </div>

            <div className="flex items-center justify-between pt-2">
              {onDeleteDue ? (
                <button
                  type="button"
                  onClick={() => confirmDeleteDue(paymentToDelete)}
                  className="text-xs text-rose-600 hover:underline cursor-pointer"
                >
                  Eliminar cuota
                </button>
              ) : <div />}

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPaymentToDelete(null)}
                  className="px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-100 rounded-lg font-medium cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={() => confirmDeletePayment(paymentToDelete)}
                  className="px-3.5 py-1.5 text-xs bg-rose-600 hover:bg-rose-700 text-white rounded-lg font-medium cursor-pointer"
                >
                  Anular pago
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Delete Due Confirmation */}
      {dueToDelete && (
        <div className="fixed inset-0 bg-slate-900/35 backdrop-blur-[1px] z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-sm w-full p-5 shadow-lg border border-slate-200 space-y-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">¿Eliminar cuota?</h3>
              <p className="text-xs text-slate-500 mt-1">
                Se quitará la cuota de <strong>{dueToDelete.memberName}</strong> para {dueToDelete.periodTitle}.
              </p>
            </div>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setDueToDelete(null)}
                className="px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-100 rounded-lg font-medium cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => confirmDeleteDue(dueToDelete)}
                className="px-3.5 py-1.5 text-xs bg-rose-600 hover:bg-rose-700 text-white rounded-lg font-medium cursor-pointer inline-flex items-center gap-1"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Eliminar</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
