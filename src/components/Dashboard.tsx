import React from 'react';
import {
  FileDown,
  FileSpreadsheet,
  MessageCircle
} from 'lucide-react';
import { Member, DuePayment, QuotaPeriod } from '../types';
import { formatCLP, formatPaymentDate } from '../lib/exportUtils';

interface DashboardProps {
  members: Member[];
  dues: DuePayment[];
  periods: QuotaPeriod[];
  selectedPeriodId: string;
  setSelectedPeriodId: (id: string) => void;
  openRemindersModal: () => void;
  exportPdfForCurrentPeriod: () => void;
  exportExcelCurrentPeriod: () => void;
  generateCurrentMonthDues: () => void;
  navigateToTab: (tab: string) => void;
}

export const Dashboard: React.FC<DashboardProps> = ({
  members,
  dues,
  periods,
  selectedPeriodId,
  setSelectedPeriodId,
  openRemindersModal,
  exportPdfForCurrentPeriod,
  exportExcelCurrentPeriod,
  navigateToTab
}) => {
  const currentPeriod = periods.find((p) => p.id === selectedPeriodId) || periods[periods.length - 1];
  const periodDues = dues.filter((d) => d.periodTitle === currentPeriod?.title || (d.year === currentPeriod?.year && d.month === currentPeriod?.month));

  const totalProjected = periodDues.reduce((acc, d) => d.status === 'Exento' ? acc : acc + d.amount, 0);
  const totalCollected = periodDues.reduce((acc, d) => acc + d.amountPaid, 0);
  const totalPending = Math.max(0, totalProjected - totalCollected);
  const collectionRate = totalProjected > 0 ? Math.round((totalCollected / totalProjected) * 100) : 0;

  const paidCount = periodDues.filter((d) => d.status === 'Pagado').length;
  const overdueDuesList = dues.filter((d) => d.status === 'Atrasado');

  const getStatusText = (status: string) => {
    switch (status) {
      case 'Pagado':
        return <span className="text-emerald-700 font-medium">Pagado</span>;
      case 'Atrasado':
        return <span className="text-rose-600 font-medium">Atrasado</span>;
      case 'Parcial':
        return <span className="text-indigo-600 font-medium">Parcial</span>;
      case 'Exento':
        return <span className="text-slate-400">Exento</span>;
      default:
        return <span className="text-amber-700 font-medium">Pendiente</span>;
    }
  };

  return (
    <div className="space-y-5">
      {/* Header & Exports */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <h1 className="text-xl font-semibold text-slate-900 tracking-tight">Resumen</h1>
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

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={exportPdfForCurrentPeriod}
            className="px-3 py-1.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200/90 rounded-lg text-xs font-medium transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <FileDown className="w-3.5 h-3.5 text-slate-500" />
            <span>PDF</span>
          </button>

          <button
            type="button"
            onClick={exportExcelCurrentPeriod}
            className="px-3 py-1.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200/90 rounded-lg text-xs font-medium transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-slate-500" />
            <span>Excel</span>
          </button>
        </div>
      </div>

      {/* Overdue Alert */}
      {overdueDuesList.length > 0 && (
        <div className="bg-amber-50/70 border border-amber-200/80 rounded-lg px-3.5 py-2 flex items-center justify-between text-xs text-amber-900">
          <span>{overdueDuesList.length} cuota(s) atrasada(s)</span>
          <button
            type="button"
            onClick={openRemindersModal}
            className="font-semibold text-amber-800 hover:underline cursor-pointer"
          >
            Cobrar por WhatsApp
          </button>
        </div>
      )}

      {/* Unified 3-Metric Strip */}
      <div className="bg-white rounded-xl border border-slate-200/80 grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-slate-100">
        <div className="p-4">
          <span className="text-xs text-slate-400 block">Recaudado</span>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="text-lg font-semibold text-slate-900 tabular-nums">{formatCLP(totalCollected)}</span>
            <span className="text-xs font-medium text-emerald-700 tabular-nums">{collectionRate}%</span>
          </div>
        </div>

        <div className="p-4">
          <span className="text-xs text-slate-400 block">Pendiente</span>
          <span className="text-lg font-semibold text-slate-900 tabular-nums block mt-1">{formatCLP(totalPending)}</span>
        </div>

        <div className="p-4">
          <span className="text-xs text-slate-400 block">Socios al día</span>
          <div className="flex items-baseline gap-1.5 mt-1">
            <span className="text-lg font-semibold text-slate-900 tabular-nums">{paidCount}</span>
            <span className="text-xs text-slate-400 tabular-nums">/ {periodDues.length || members.length}</span>
          </div>
        </div>
      </div>

      {/* Period Table */}
      <div className="bg-white rounded-xl border border-slate-200/80 overflow-hidden">
        {periodDues.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-100 text-slate-400 font-medium">
                  <th className="py-2.5 px-4">Socio</th>
                  <th className="py-2.5 px-4 text-right">Cuota</th>
                  <th className="py-2.5 px-4">Estado</th>
                  <th className="py-2.5 px-4 hidden sm:table-cell">Pago</th>
                  <th className="py-2.5 px-4 text-right">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {periodDues.map((d) => (
                  <tr key={d.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-4 font-medium text-slate-900">{d.memberName}</td>
                    <td className="py-3 px-4 text-right font-medium text-slate-800 tabular-nums">{formatCLP(d.amount)}</td>
                    <td className="py-3 px-4">{getStatusText(d.status)}</td>
                    <td className="py-3 px-4 text-slate-400 hidden sm:table-cell">
                      {d.status === 'Pagado' || d.amountPaid > 0
                        ? formatPaymentDate(d.paidAt, 'Pagado')
                        : '—'}
                    </td>
                    <td className="py-3 px-4 text-right">
                      {d.status !== 'Pagado' && d.status !== 'Exento' ? (
                        <button
                          type="button"
                          onClick={openRemindersModal}
                          className="text-slate-600 hover:text-slate-900 font-medium inline-flex items-center gap-1 cursor-pointer"
                        >
                          <MessageCircle className="w-3.5 h-3.5 text-amber-600" />
                          <span>Cobrar</span>
                        </button>
                      ) : (
                        <span className="text-slate-300">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="text-center py-12 px-4 space-y-2">
            <p className="text-xs text-slate-500">Sin cuotas registradas para {currentPeriod?.title || 'este período'}.</p>
            <button
              type="button"
              onClick={() => navigateToTab('dues')}
              className="text-xs font-medium text-slate-900 underline cursor-pointer"
            >
              Ir a Cuotas
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
