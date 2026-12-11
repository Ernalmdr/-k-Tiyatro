import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { STAGE_ASSETS } from '../lib/stageAssets';

export interface TopBarProps {
  title: string;
  subtitle?: string;
  unreadCount?: number;
  onOpenNotifications: () => void;
  onOpenProfile: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  title,
  subtitle,
  unreadCount,
  onOpenNotifications,
  onOpenProfile,
}) => {
  const { user } = useAuth();
  const [logoError, setLogoError] = useState(false);

  const hasUnread = (unreadCount ?? 1) > 0;
  const firstInitial = user?.fullName?.trim().charAt(0).toUpperCase() || '';

  return (
    <header className="fixed top-0 left-0 right-0 z-40 pt-safe bg-surface/90 backdrop-blur-xl shadow-[0_1px_8px_rgba(0,0,0,0.04)]">
      <div className="max-w-[540px] mx-auto h-16 px-margin-mobile flex items-center justify-between gap-space-sm">
        <div className="flex items-center gap-space-sm min-w-0">
          {logoError ? (
            <div className="w-8 h-8 rounded-lg bg-primary-fixed flex items-center justify-center text-primary flex-shrink-0">
              <span className="material-symbols-outlined text-[20px]">theater_comedy</span>
            </div>
          ) : (
            <img
              alt="İKÇÜ Tiyatro Logo"
              className="h-8 w-8 object-contain flex-shrink-0"
              src={STAGE_ASSETS.maskLogo}
              onError={() => setLogoError(true)}
            />
          )}
          <div className="flex flex-col min-w-0">
            <span className="font-label-sm text-secondary tracking-widest uppercase truncate">
              {subtitle || 'İKÇÜ TİYATRO'}
            </span>
            <h1 className="font-headline-md text-primary truncate leading-tight">{title}</h1>
          </div>
        </div>

        <div className="flex items-center gap-space-xs flex-shrink-0">
          <button
            type="button"
            onClick={onOpenNotifications}
            aria-label="Bildirimler"
            className="relative w-11 h-11 flex items-center justify-center rounded-full text-on-surface-variant hover:text-primary hover:bg-surface-container-low transition-colors active:scale-95"
          >
            <span className="material-symbols-outlined text-[24px]">notifications</span>
            {hasUnread && (
              <span
                aria-label="Okunmamış bildirim"
                className="absolute top-2.5 right-2.5 w-2 h-2 rounded-full bg-primary-container ring-2 ring-surface"
              />
            )}
          </button>

          <button
            type="button"
            onClick={onOpenProfile}
            aria-label="Profil"
            className="w-8 h-8 rounded-full bg-primary text-on-primary flex items-center justify-center ml-1 shadow-sm hover:bg-primary-container transition-colors active:scale-95"
          >
            {firstInitial ? (
              <span className="font-label-md font-bold leading-none">{firstInitial}</span>
            ) : (
              <span className="material-symbols-outlined text-[18px]">person</span>
            )}
          </button>
        </div>
      </div>
    </header>
  );
};

export default TopBar;
