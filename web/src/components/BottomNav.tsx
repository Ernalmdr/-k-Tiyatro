import React from 'react';
import type { AppTab } from '../types';

export interface BottomNavProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  isAdmin?: boolean;
}

interface NavDestination {
  id: Exclude<AppTab, 'qr'>;
  icon: string;
  label: string;
}

const LEFT_ITEMS: NavDestination[] = [
  { id: 'home', icon: 'home', label: 'Ana Sayfa' },
  { id: 'calendar', icon: 'calendar_month', label: 'Provalar' },
];

const RIGHT_ITEMS: NavDestination[] = [
  { id: 'announcements', icon: 'campaign', label: 'Duyurular' },
  { id: 'club', icon: 'theater_comedy', label: 'Kulüp' },
];

export const BottomNav: React.FC<BottomNavProps> = ({ activeTab, onSelectTab, isAdmin }) => {
  const renderTabButton = (item: NavDestination) => {
    const isActive = activeTab === item.id;
    return (
      <button
        key={item.id}
        type="button"
        onClick={() => onSelectTab(item.id)}
        aria-current={isActive ? 'page' : undefined}
        className={`flex flex-col items-center justify-center min-w-[56px] h-12 transition-colors active:scale-95 ${
          isActive
            ? 'text-primary font-bold'
            : 'text-on-surface-variant hover:text-primary'
        }`}
      >
        <span
          className={`material-symbols-outlined text-[24px] ${
            isActive ? 'material-fill' : ''
          }`}
        >
          {item.icon}
        </span>
        <span className="font-label-sm mt-1">{item.label}</span>
      </button>
    );
  };

  const qrActive = activeTab === 'qr';

  return (
    <nav
      aria-label="Ana Navigasyon"
      className="fixed bottom-0 left-0 right-0 z-40 pb-safe bg-surface/90 backdrop-blur-xl shadow-[0_-4px_20px_rgba(67,0,7,0.06)]"
    >
      <div className="max-w-[540px] mx-auto flex justify-around items-center h-20 px-gutter-mobile relative">
        {LEFT_ITEMS.map(renderTabButton)}

        <div className="flex flex-col items-center justify-center -mt-6">
          <button
            type="button"
            onClick={() => onSelectTab('qr')}
            aria-current={qrActive ? 'page' : undefined}
            aria-label={isAdmin ? 'QR Yoklama Tarayıcı' : 'QR Giriş'}
            className={`w-14 h-14 rounded-full bg-primary-container flex items-center justify-center shadow-[0_8px_16px_rgba(102,11,20,0.35)] text-secondary-fixed hover:scale-105 active:scale-95 transition-all ${
              qrActive ? 'ring-4 ring-secondary-fixed/50' : ''
            }`}
          >
            <span className="material-symbols-outlined text-[30px]">qr_code_scanner</span>
          </button>
          <span
            className={`font-label-sm mt-1.5 ${
              qrActive ? 'text-primary font-bold' : 'text-on-surface-variant'
            }`}
          >
            QR Giriş
          </span>
        </div>

        {RIGHT_ITEMS.map(renderTabButton)}
      </div>
    </nav>
  );
};

export default BottomNav;
