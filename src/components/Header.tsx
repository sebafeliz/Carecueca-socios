import React from 'react';
import { RotateCcw } from 'lucide-react';
import { UserRole } from '../types';
import { CarecuecaLogo } from './CarecuecaLogo';

interface HeaderProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  currentUserRole: UserRole;
  setCurrentUserRole: (role: UserRole) => void;
  unreadCount: number;
  openNotifications: () => void;
  pushEnabled: boolean;
  togglePushNotifications: () => void;
  onOpenWipeModal?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  setActiveTab,
  onOpenWipeModal
}) => {
  const navItems = [
    { id: 'members', label: 'Socios' },
    { id: 'dues', label: 'Cuotas' },
    { id: 'dashboard', label: 'Resumen' },
  ];

  return (
    <header className="bg-white border-b border-slate-200/80 sticky top-0 z-30">
      <div className="max-w-5xl mx-auto px-4 sm:px-6">
        <div className="flex items-center justify-between gap-4 sm:gap-8 h-14">
          {/* Brand */}
          <div className="flex items-center gap-2.5 whitespace-nowrap shrink-0">
            <CarecuecaLogo size="sm" lightText={false} />
            <span className="font-semibold text-slate-900 text-sm tracking-tight hidden sm:inline">
              Carecueca Teatro
            </span>
          </div>

          {/* Primary Navigation */}
          <nav className="flex items-center gap-6 sm:gap-8">
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`relative py-4 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'text-slate-900'
                      : 'text-slate-400 hover:text-slate-700'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <span className="absolute inset-x-0 bottom-0 h-0.5 bg-slate-900 rounded-full" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Secondary Action */}
          <div className="flex items-center shrink-0">
            {onOpenWipeModal && (
              <button
                type="button"
                onClick={onOpenWipeModal}
                className="text-xs font-medium text-slate-400 hover:text-rose-600 transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0 py-1.5 px-2 rounded-md hover:bg-rose-50/70"
                title="Reiniciar pagos y cobros (conserva socios)"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Reiniciar</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
