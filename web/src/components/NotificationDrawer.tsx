import React, { useEffect } from 'react';
import type { Announcement, AppTab, Rehearsal } from '../types';
import {
  formatDayNumber,
  formatMonthUpper,
  formatRelativeTimeTr,
  formatTimeRange,
} from '../lib/stageAssets';

export interface NotificationDrawerProps {
  open: boolean;
  onClose: () => void;
  announcements: Announcement[];
  rehearsals: Rehearsal[];
  onNavigate: (tab: AppTab) => void;
}

const CATEGORY_LABELS: Record<Announcement['category'], string> = {
  CAST: 'Kadro',
  COSTUME: 'Kostüm',
  STAGE_NOTE: 'Sahne Notu',
  GENERAL: 'Genel',
};

export const NotificationDrawer: React.FC<NotificationDrawerProps> = ({
  open,
  onClose,
  announcements,
  rehearsals,
  onNavigate,
}) => {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const upcomingMandatory = rehearsals
    .filter((r) => r.mandatory && r.status !== 'COMPLETED')
    .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime())
    .slice(0, 4);

  const latestAnnouncements = [...announcements]
    .sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    })
    .slice(0, 5);

  const handleGo = (tab: AppTab) => {
    onClose();
    onNavigate(tab);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-center items-end sm:items-start sm:pt-16"
      role="dialog"
      aria-modal="true"
      aria-labelledby="notifications-drawer-title"
    >
      <div
        className="fixed inset-0 bg-stage-black/45 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />

      <div className="relative z-10 w-full max-w-[540px] max-h-[85vh] bg-surface rounded-t-3xl sm:rounded-2xl shadow-2xl border border-outline-variant/40 flex flex-col overflow-hidden">
        <div className="px-margin-mobile py-space-md bg-surface-container-low border-b border-outline-variant/30 flex items-center justify-between">
          <div className="flex items-center gap-space-sm">
            <div className="w-9 h-9 rounded-xl bg-primary-fixed flex items-center justify-center text-primary">
              <span className="material-symbols-outlined text-[20px]">notifications_active</span>
            </div>
            <div>
              <span className="font-label-sm text-secondary uppercase tracking-widest block">
                Sahne Akışı
              </span>
              <h2
                id="notifications-drawer-title"
                className="font-headline-md text-primary leading-tight"
              >
                Bildirimler &amp; Güncellemeler
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Bildirim penceresini kapat"
            className="w-9 h-9 rounded-full bg-surface-container flex items-center justify-center text-on-surface-variant hover:text-primary hover:bg-surface-container-high transition-colors"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        <div className="overflow-y-auto p-margin-mobile space-y-space-lg">
          {/* Yaklaşan Zorunlu Provalar */}
          <section className="space-y-space-sm">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[18px] text-primary">event</span>
                <h3 className="font-label-lg text-primary">Yaklaşan Zorunlu Provalar</h3>
              </div>
              <button
                type="button"
                onClick={() => handleGo('calendar')}
                className="font-label-md text-secondary hover:underline flex items-center gap-0.5"
              >
                <span>Takvime Git</span>
                <span className="material-symbols-outlined text-[16px]">chevron_right</span>
              </button>
            </div>

            {upcomingMandatory.length === 0 ? (
              <div className="p-space-md rounded-xl bg-surface-container-low text-center font-body-sm text-on-surface-variant">
                Şu an yaklaşan zorunlu prova kaydı bulunmuyor.
              </div>
            ) : (
              <div className="space-y-space-xs">
                {upcomingMandatory.map((rehearsal) => (
                  <button
                    key={rehearsal.id}
                    type="button"
                    onClick={() => handleGo('calendar')}
                    className="w-full text-left flex items-center gap-space-sm p-space-sm rounded-xl bg-surface-container-lowest shadow-sm hover:bg-surface-container-low transition-colors"
                  >
                    <div className="w-12 h-13 py-1.5 rounded-lg bg-primary-fixed/60 flex flex-col items-center justify-center flex-shrink-0">
                      <span className="font-headline-md text-primary leading-none">
                        {formatDayNumber(rehearsal.startTime)}
                      </span>
                      <span className="font-label-sm text-secondary uppercase mt-0.5">
                        {formatMonthUpper(rehearsal.startTime)}
                      </span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-label-lg text-on-surface truncate">
                          {rehearsal.title}
                        </span>
                        <span className="px-1.5 py-0.5 rounded-full bg-primary-fixed text-on-primary-fixed-variant font-label-sm text-[9px] uppercase flex-shrink-0">
                          Zorunlu
                        </span>
                      </div>
                      <p className="font-body-sm text-on-surface-variant truncate mt-0.5">
                        {rehearsal.location} • {formatTimeRange(rehearsal.startTime, rehearsal.endTime)}
                      </p>
                    </div>
                    <span className="material-symbols-outlined text-outline text-[20px] flex-shrink-0">
                      chevron_right
                    </span>
                  </button>
                ))}
              </div>
            )}
          </section>

          {/* Son Duyurular */}
          <section className="space-y-space-sm">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[18px] text-primary">campaign</span>
                <h3 className="font-label-lg text-primary">Son Duyurular</h3>
              </div>
              <button
                type="button"
                onClick={() => handleGo('announcements')}
                className="font-label-md text-secondary hover:underline flex items-center gap-0.5"
              >
                <span>Tümünü Gör</span>
                <span className="material-symbols-outlined text-[16px]">chevron_right</span>
              </button>
            </div>

            {latestAnnouncements.length === 0 ? (
              <div className="p-space-md rounded-xl bg-surface-container-low text-center font-body-sm text-on-surface-variant">
                Henüz yayınlanmış duyuru yok.
              </div>
            ) : (
              <div className="space-y-space-xs">
                {latestAnnouncements.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleGo('announcements')}
                    className="w-full text-left flex items-start gap-space-sm p-space-sm rounded-xl bg-surface-container-lowest shadow-sm hover:bg-surface-container-low transition-colors"
                  >
                    <div
                      className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${
                        item.pinned
                          ? 'bg-secondary-fixed text-on-secondary-fixed'
                          : 'bg-surface-container text-primary'
                      }`}
                    >
                      <span className="material-symbols-outlined text-[20px]">
                        {item.pinned ? 'keep' : 'campaign'}
                      </span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-label-sm text-secondary uppercase">
                          {CATEGORY_LABELS[item.category] || 'Duyuru'}
                        </span>
                        <span className="font-label-sm text-on-surface-variant flex-shrink-0">
                          {formatRelativeTimeTr(item.createdAt)}
                        </span>
                      </div>
                      <h4 className="font-label-lg text-on-surface truncate mt-0.5">{item.title}</h4>
                      {item.summary && (
                        <p className="font-body-sm text-on-surface-variant line-clamp-2 mt-0.5">
                          {item.summary}
                        </p>
                      )}
                    </div>
                    <span className="material-symbols-outlined text-outline text-[20px] self-center flex-shrink-0">
                      chevron_right
                    </span>
                  </button>
                ))}
              </div>
            )}
          </section>
        </div>

        <div className="px-margin-mobile py-space-sm bg-surface-container-low border-t border-outline-variant/30 flex items-center gap-space-sm pb-safe">
          <button
            type="button"
            onClick={() => handleGo('calendar')}
            className="flex-1 h-10 rounded-xl bg-surface-container-lowest text-primary font-label-md border border-outline-variant/40 hover:bg-surface-container transition-colors"
          >
            Prova Takvimi
          </button>
          <button
            type="button"
            onClick={() => handleGo('announcements')}
            className="flex-1 h-10 rounded-xl bg-primary-container text-on-primary font-label-md hover:bg-primary transition-colors"
          >
            Duyuruları Aç
          </button>
        </div>
      </div>
    </div>
  );
};

export default NotificationDrawer;
