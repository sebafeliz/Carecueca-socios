import React, { useState } from 'react';
import {
  UserPlus,
  Phone,
  Mail,
  X,
  Trash2,
  Edit3,
  RotateCcw,
  RefreshCw,
  Search,
  ChevronDown
} from 'lucide-react';
import { Member, MemberStatus, UserRole, TroupeRole, DuePayment } from '../types';
import { formatCLP } from '../lib/exportUtils';
import {
  saveFormDraft,
  loadFormDraft,
  clearFormDraft
} from '../lib/recoveryService';

interface MembersListProps {
  members: Member[];
  dues?: DuePayment[];
  currentUserRole: UserRole;
  onSaveMember: (member: Member) => Promise<void> | void;
  onDeleteMember: (id: string, isErroneousEntry?: boolean) => Promise<void> | void;
  openRolesModal: () => void;
  openRecoveryModal: () => void;
  recoverableCount: number;
  onQuickRestoreAll?: () => Promise<void>;
  onDeduplicateMembers?: () => Promise<void>;
  isDeduplicating?: boolean;
}

export function formatRUT(value: string): string {
  const clean = value.replace(/[^0-9kK]/g, '').toUpperCase();
  if (clean.length <= 1) return clean;
  const dv = clean.slice(-1);
  let body = clean.slice(0, -1);
  let formatted = '';
  while (body.length > 3) {
    formatted = '.' + body.slice(-3) + formatted;
    body = body.slice(0, -3);
  }
  return (body + formatted + '-' + dv).slice(0, 12);
}

export const MembersList: React.FC<MembersListProps> = ({
  members,
  currentUserRole,
  onSaveMember,
  onDeleteMember,
  openRecoveryModal,
  recoverableCount,
  onQuickRestoreAll,
  onDeduplicateMembers,
  isDeduplicating = false
}) => {
  const [memberModalOpen, setMemberModalOpen] = useState(false);
  const [editingMember, setEditingMember] = useState<Member | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('Todos');
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());

  const [memberToDelete, setMemberToDelete] = useState<Member | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [rut, setRut] = useState('');
  const [troupeRole, setTroupeRole] = useState<TroupeRole>('Actor/Actriz');
  const [memberStatus, setMemberStatus] = useState<MemberStatus>('Activo');
  const [userRole, setUserRole] = useState<UserRole>('Socio');
  const [customQuota, setCustomQuota] = useState<number>(5000);
  const [notes, setNotes] = useState('');
  const [hasDraft, setHasDraft] = useState(false);

  const handleToggleExpand = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const checkDraftOnOpen = () => {
    const draft = loadFormDraft();
    setHasDraft(Boolean(draft && draft.name));
  };

  const applyDraft = () => {
    const draft = loadFormDraft();
    if (draft) {
      if (draft.name) setName(draft.name);
      if (draft.email) setEmail(draft.email);
      if (draft.phone) setPhone(draft.phone);
      if (draft.rut) setRut(draft.rut);
      if (draft.troupeRole) setTroupeRole(draft.troupeRole);
      if (draft.memberStatus) setMemberStatus(draft.memberStatus);
      if (draft.userRole) setUserRole(draft.userRole);
      if (typeof draft.customQuota === 'number') setCustomQuota(draft.customQuota);
      if (draft.notes) setNotes(draft.notes);
      setHasDraft(false);
    }
  };

  const openAddModal = () => {
    setEditingMember(null);
    setName('');
    setEmail('');
    setPhone('');
    setRut('');
    setTroupeRole('Actor/Actriz');
    setMemberStatus('Activo');
    setUserRole('Socio');
    setCustomQuota(5000);
    setNotes('');
    checkDraftOnOpen();
    setMemberModalOpen(true);
  };

  const openEditModal = (member: Member) => {
    setEditingMember(member);
    setName(member.name);
    setEmail(member.email);
    setPhone(member.phone);
    setRut(member.rut);
    setTroupeRole(member.troupeRole);
    setMemberStatus(member.memberStatus);
    setUserRole(member.userRole);
    setCustomQuota(member.customQuota);
    setNotes(member.notes || '');
    setHasDraft(false);
    setMemberModalOpen(true);
  };

  const handleFieldChange = (field: string, val: any) => {
    if (!editingMember) {
      saveFormDraft({
        name: field === 'name' ? val : name,
        email: field === 'email' ? val : email,
        phone: field === 'phone' ? val : phone,
        rut: field === 'rut' ? val : rut,
        troupeRole: field === 'troupeRole' ? val : troupeRole,
        memberStatus: field === 'memberStatus' ? val : memberStatus,
        userRole: field === 'userRole' ? val : userRole,
        customQuota: field === 'customQuota' ? val : customQuota,
        notes: field === 'notes' ? val : notes
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    setIsSubmitting(true);
    const memberToSave: Member = {
      id: editingMember ? editingMember.id : `mem-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      name: name.trim(),
      email: email.trim(),
      phone: phone.trim(),
      rut: rut.trim(),
      troupeRole,
      memberStatus,
      userRole,
      customQuota: Number(customQuota) || 0,
      notes: notes.trim(),
      joinDate: editingMember?.joinDate || new Date().toISOString().split('T')[0],
      createdAt: editingMember?.createdAt || new Date().toISOString()
    };

    try {
      await onSaveMember(memberToSave);
      clearFormDraft();
      setMemberModalOpen(false);
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmDelete = async (isErroneousEntry = true) => {
    if (!memberToDelete) return;
    setIsDeleting(true);
    try {
      await onDeleteMember(memberToDelete.id, isErroneousEntry);
      setMemberToDelete(null);
    } catch (err) {
      console.error(err);
    } finally {
      setIsDeleting(false);
    }
  };

  const filteredMembers = members.filter((m) => {
    const q = searchQuery.toLowerCase().trim();
    const matchesSearch = !q ||
      m.name.toLowerCase().includes(q) ||
      m.rut.toLowerCase().includes(q) ||
      m.troupeRole.toLowerCase().includes(q) ||
      m.phone.includes(q);
    const matchesStatus = statusFilter === 'Todos' || m.memberStatus === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const getStatusText = (status: MemberStatus) => {
    switch (status) {
      case 'Activo':
        return <span className="text-emerald-700 font-medium">Activo</span>;
      case 'Moroso':
        return <span className="text-rose-600 font-medium">Moroso</span>;
      case 'Exento':
        return <span className="text-slate-600 font-medium">Exento</span>;
      case 'Honorario':
        return <span className="text-amber-700 font-medium">Honorario</span>;
      case 'Inactivo':
        return <span className="text-slate-400 font-medium">Inactivo</span>;
    }
  };

  return (
    <div className="space-y-5">
      {/* Quiet Recovery Notice */}
      {recoverableCount > 0 && (
        <div className="bg-amber-50/60 border border-amber-200/80 rounded-lg px-3.5 py-2 flex items-center justify-between text-xs text-amber-900">
          <div className="flex items-center gap-2">
            <RotateCcw className="w-3.5 h-3.5 text-amber-600 shrink-0" />
            <span>{recoverableCount} socio(s) recuperable(s)</span>
          </div>
          <div className="flex items-center gap-3">
            {onQuickRestoreAll && (
              <button
                type="button"
                onClick={onQuickRestoreAll}
                className="font-semibold text-emerald-700 hover:underline cursor-pointer"
              >
                Restaurar
              </button>
            )}
            <button
              type="button"
              onClick={openRecoveryModal}
              className="text-slate-600 hover:text-slate-900 underline cursor-pointer"
            >
              Ver
            </button>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-baseline gap-2.5">
          <h1 className="text-xl font-semibold text-slate-900 tracking-tight">Socios</h1>
          <span className="text-xs text-slate-400 tabular-nums">{members.length}</span>
        </div>

        <div className="flex items-center gap-2">
          {onDeduplicateMembers && (
            <button
              type="button"
              onClick={onDeduplicateMembers}
              disabled={isDeduplicating}
              className="px-2.5 py-2 text-xs font-medium text-slate-500 hover:text-slate-900 rounded-lg transition-colors cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
              title="Depurar socios repetidos"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isDeduplicating ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">{isDeduplicating ? 'Depurando...' : 'Depurar'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={openAddModal}
            className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white font-medium rounded-lg text-xs transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>Nuevo socio</span>
          </button>
        </div>
      </div>

      {/* Inline Search & Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative w-full sm:w-64">
          <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            placeholder="Buscar socio..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-8 pr-3 py-1.5 bg-white border border-slate-200/90 rounded-lg text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-slate-400"
          />
        </div>

        <div className="flex items-center gap-1 text-xs overflow-x-auto">
          {['Todos', 'Activo', 'Moroso', 'Exento'].map((status) => (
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

      {/* Names-Only Expandable List */}
      <div className="bg-white rounded-xl border border-slate-200/80 divide-y divide-slate-100 overflow-hidden">
        {filteredMembers.length > 0 ? (
          filteredMembers.map((member) => {
            const isExpanded = expandedIds.has(member.id);
            return (
              <div key={member.id}>
                <button
                  type="button"
                  onClick={() => handleToggleExpand(member.id)}
                  className="w-full text-left px-4 py-3.5 flex items-center justify-between hover:bg-slate-50/80 transition-colors cursor-pointer select-none"
                >
                  <span className="font-medium text-slate-900 text-sm">{member.name}</span>
                  <ChevronDown
                    className={`w-4 h-4 text-slate-400 transition-transform duration-150 ${
                      isExpanded ? 'rotate-180 text-slate-700' : ''
                    }`}
                  />
                </button>

                {isExpanded && (
                  <div className="px-4 pb-4 pt-2 border-t border-slate-100 bg-slate-50/40 text-xs">
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-3 py-2">
                      <div>
                        <span className="text-slate-400 block">RUT</span>
                        <span className="font-mono text-slate-800 tabular-nums">{member.rut || '—'}</span>
                      </div>

                      <div>
                        <span className="text-slate-400 block">Rol</span>
                        <span className="text-slate-800">{member.troupeRole || 'Actor/Actriz'}</span>
                      </div>

                      <div>
                        <span className="text-slate-400 block">Estado</span>
                        {getStatusText(member.memberStatus)}
                      </div>

                      <div>
                        <span className="text-slate-400 block">Teléfono</span>
                        {member.phone ? (
                          <a
                            href={`https://wa.me/${member.phone.replace(/[^\d+]/g, '')}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-emerald-700 hover:underline inline-flex items-center gap-1"
                          >
                            <Phone className="w-3 h-3 shrink-0" />
                            <span>{member.phone}</span>
                          </a>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </div>

                      <div>
                        <span className="text-slate-400 block">Correo</span>
                        {member.email ? (
                          <a
                            href={`mailto:${member.email}`}
                            className="text-slate-700 hover:underline inline-flex items-center gap-1 max-w-full truncate"
                          >
                            <Mail className="w-3 h-3 shrink-0 text-slate-400" />
                            <span className="truncate">{member.email}</span>
                          </a>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </div>

                      <div>
                        <span className="text-slate-400 block">Cuota mensual</span>
                        <span className="font-semibold text-slate-900 tabular-nums">{formatCLP(member.customQuota)}</span>
                      </div>

                      {member.notes && (
                        <div className="col-span-2 sm:col-span-3">
                          <span className="text-slate-400 block">Notas</span>
                          <span className="text-slate-600">{member.notes}</span>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center justify-end gap-3 pt-2.5 mt-1 border-t border-slate-200/60">
                      <button
                        type="button"
                        onClick={() => openEditModal(member)}
                        className="text-xs font-medium text-slate-600 hover:text-slate-900 inline-flex items-center gap-1 cursor-pointer py-1 px-2 rounded hover:bg-slate-100"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Editar</span>
                      </button>

                      {currentUserRole === 'Admin' && (
                        <button
                          type="button"
                          onClick={() => setMemberToDelete(member)}
                          className="text-xs font-medium text-rose-600 hover:text-rose-700 inline-flex items-center gap-1 cursor-pointer py-1 px-2 rounded hover:bg-rose-50"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Eliminar</span>
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })
        ) : (
          <div className="text-center py-12 text-slate-400 text-xs">
            No hay socios que coincidan con la búsqueda.
          </div>
        )}
      </div>

      {/* Modal: New / Edit Member */}
      {memberModalOpen && (
        <div className="fixed inset-0 bg-slate-900/35 backdrop-blur-[1px] z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-md w-full p-5 shadow-lg border border-slate-200 relative">
            <button
              type="button"
              onClick={() => setMemberModalOpen(false)}
              className="absolute top-4 right-4 p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <h3 className="text-base font-semibold text-slate-900 mb-4">
              {editingMember ? 'Editar socio' : 'Nuevo socio'}
            </h3>

            {hasDraft && !editingMember && (
              <div className="mb-3 bg-amber-50 border border-amber-200 px-3 py-2 rounded-lg flex items-center justify-between text-xs text-amber-900">
                <span>Borrador guardado</span>
                <div className="flex gap-3">
                  <button type="button" onClick={applyDraft} className="font-semibold underline cursor-pointer">Restaurar</button>
                  <button type="button" onClick={() => { clearFormDraft(); setHasDraft(false); }} className="text-slate-500 cursor-pointer">Descartar</button>
                </div>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3 text-xs">
              <div>
                <label className="block font-medium text-slate-700 mb-1">Nombre completo *</label>
                <input
                  type="text"
                  required
                  placeholder="Ej: Valentina Henríquez"
                  value={name}
                  onChange={(e) => { setName(e.target.value); handleFieldChange('name', e.target.value); }}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-900 focus:outline-none focus:border-slate-400 focus:bg-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">RUT *</label>
                  <input
                    type="text"
                    required
                    placeholder="18.123.456-K"
                    value={rut}
                    onChange={(e) => {
                      const formatted = formatRUT(e.target.value);
                      setRut(formatted);
                      handleFieldChange('rut', formatted);
                    }}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg font-mono text-xs text-slate-900 focus:outline-none focus:border-slate-400 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block font-medium text-slate-700 mb-1">Rol</label>
                  <select
                    value={troupeRole}
                    onChange={(e) => {
                      const r = e.target.value as TroupeRole;
                      setTroupeRole(r);
                      handleFieldChange('troupeRole', r);
                    }}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-900 focus:outline-none focus:border-slate-400 focus:bg-white cursor-pointer"
                  >
                    <option value="Actor/Actriz">Actor/Actriz</option>
                    <option value="Director/a">Director/a</option>
                    <option value="Músico">Músico</option>
                    <option value="Técnico">Técnico</option>
                    <option value="Producción">Producción</option>
                    <option value="Dramaturgo/a">Dramaturgo/a</option>
                    <option value="Diseñador/a">Diseñador/a</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Teléfono WhatsApp</label>
                  <input
                    type="tel"
                    placeholder="+56 9 1234 5678"
                    value={phone}
                    onChange={(e) => { setPhone(e.target.value); handleFieldChange('phone', e.target.value); }}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-900 focus:outline-none focus:border-slate-400 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block font-medium text-slate-700 mb-1">Cuota mensual ($ CLP)</label>
                  <input
                    type="number"
                    step="1000"
                    min="0"
                    value={customQuota}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setCustomQuota(val);
                      handleFieldChange('customQuota', val);
                    }}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg font-mono text-xs text-slate-900 focus:outline-none focus:border-slate-400 focus:bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Correo electrónico</label>
                <input
                  type="email"
                  placeholder="ejemplo@correo.cl"
                  value={email}
                  onChange={(e) => { setEmail(e.target.value); handleFieldChange('email', e.target.value); }}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-900 focus:outline-none focus:border-slate-400 focus:bg-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Estado</label>
                  <select
                    value={memberStatus}
                    onChange={(e) => {
                      const s = e.target.value as MemberStatus;
                      setMemberStatus(s);
                      handleFieldChange('memberStatus', s);
                    }}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-900 focus:outline-none focus:border-slate-400 focus:bg-white cursor-pointer"
                  >
                    <option value="Activo">Activo</option>
                    <option value="Moroso">Moroso</option>
                    <option value="Exento">Exento</option>
                    <option value="Honorario">Honorario</option>
                    <option value="Inactivo">Inactivo</option>
                  </select>
                </div>

                <div>
                  <label className="block font-medium text-slate-700 mb-1">Notas</label>
                  <input
                    type="text"
                    placeholder="Opcional"
                    value={notes}
                    onChange={(e) => { setNotes(e.target.value); handleFieldChange('notes', e.target.value); }}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-900 focus:outline-none focus:border-slate-400 focus:bg-white"
                  />
                </div>
              </div>

              <div className="pt-3 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setMemberModalOpen(false)}
                  className="px-3 py-2 text-slate-600 hover:bg-slate-100 rounded-lg font-medium transition-colors cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg font-medium transition-colors cursor-pointer disabled:opacity-50"
                >
                  {isSubmitting ? 'Guardando...' : (editingMember ? 'Actualizar' : 'Guardar')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {memberToDelete && (
        <div className="fixed inset-0 bg-slate-900/35 backdrop-blur-[1px] z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-sm w-full p-5 shadow-lg border border-slate-200">
            <h3 className="text-sm font-semibold text-slate-900 mb-2">¿Eliminar socio?</h3>
            <p className="text-xs text-slate-600 mb-4">
              Se eliminará a <strong>{memberToDelete.name}</strong> y sus cuotas asociadas.
            </p>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setMemberToDelete(null)}
                className="px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-100 rounded-lg font-medium cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => handleConfirmDelete(true)}
                disabled={isDeleting}
                className="px-3.5 py-1.5 text-xs bg-rose-600 hover:bg-rose-700 text-white font-medium rounded-lg cursor-pointer disabled:opacity-50"
              >
                {isDeleting ? 'Eliminando...' : 'Eliminar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
