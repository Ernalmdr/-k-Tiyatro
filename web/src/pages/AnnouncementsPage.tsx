import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import { formatRelativeTimeTr } from '../lib/stageAssets';
import type { Announcement } from '../types';
import { PublishAnnouncementModal } from './admin/AdminModals';

type CategoryFilter = 'ALL' | Announcement['category'];

const CATEGORY_TABS: Array<{ id: CategoryFilter; label: string; icon: string }> = [
  { id: 'ALL', label: 'Tümü', icon: 'campaign' },
  { id: 'CAST', label: 'Kadro', icon: 'groups' },
  { id: 'COSTUME', label: 'Kostüm', icon: 'checkroom' },
  { id: 'STAGE_NOTE', label: 'Sahne Notu', icon: 'theater_comedy' },
  { id: 'GENERAL', label: 'Genel', icon: 'article' },
];

const CATEGORY_BADGE: Record<
  Announcement['category'],
  { label: string; className: string }
> = {
  CAST: {
    label: 'Kadro',
    className: 'bg-primary-fixed text-on-primary-fixed',
  },
  COSTUME: {
    label: 'Kostüm',
    className: 'bg-secondary-fixed text-on-secondary-fixed',
  },
  STAGE_NOTE: {
    label: 'Sahne Notu',
    className: 'bg-primary-container text-secondary-fixed',
  },
  GENERAL: {
    label: 'Genel',
    className: 'bg-surface-container text-on-surface-variant',
  },
};

export const AnnouncementsPage: React.FC = () => {
  const { user } = useAuth();
  const isAdmin = user?.role === 'ADMIN';

  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [filter, setFilter] = useState<CategoryFilter>('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selected, setSelected] = useState<Announcement | null>(null);
  const [publishOpen, setPublishOpen] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const loadAnnouncements = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await api.getAnnouncements();
      setAnnouncements(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Duyurular yüklenemedi.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAnnouncements();
  }, [loadAnnouncements]);

  const filtered = useMemo(() => {
    const sorted = [...announcements].sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
    if (filter === 'ALL') return sorted;
    return sorted.filter((a) => a.category === filter);
  }, [announcements, filter]);

  const pinnedBanner = useMemo(() => {
    return filtered.find((a) => a.pinned) ?? null;
  }, [filtered]);

  const listItems = useMemo(() => {
    if (!pinnedBanner) return filtered;
    return filtered.filter((a) => a.id !== pinnedBanner.id);
  }, [filtered, pinnedBanner]);

  const handleDelete = async (id: number) => {
    setDeletingId(id);
    setError(null);
    try {
      await api.deleteAnnouncement(id);
      setAnnouncements((prev) => prev.filter((a) => a.id !== id));
      if (selected?.id === id) setSelected(null);
      setConfirmDeleteId(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Duyuru silinemedi.');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="flex flex-col w-full px-margin-mobile pb-8 space-y-space-md">
      {/* Header Banner */}
      <div className="bg-surface-container rounded-xl p-space-md shadow-sm flex items-center justify-between gap-2">
        <div>
          <span className="font-label-sm text-secondary uppercase tracking-widest">
            KULİS PANOSU
          </span>
          <h2 className="font-headline-lg text-primary leading-tight">Topluluk Duyuruları</h2>
        </div>

        {isAdmin && (
          <button
            type="button"
            onClick={() => setPublishOpen(true)}
            className="h-10 px-3.5 rounded-xl bg-primary-container text-on-primary font-label-md flex items-center gap-1.5 shadow-sm active:scale-95 transition-transform flex-shrink-0"
          >
            <span className="material-symbols-outlined text-[18px]">add</span>
            <span>Duyuru Yayınla</span>
          </button>
        )}
      </div>

      {/* Category Filter Pills */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5">
        {CATEGORY_TABS.map((cat) => {
          const active = filter === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setFilter(cat.id)}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-full font-label-md whitespace-nowrap transition-all ${
                active
                  ? 'bg-primary-container text-on-primary shadow-sm'
                  : 'bg-surface-container-lowest text-on-surface-variant hover:bg-surface-container'
              }`}
            >
              <span className="material-symbols-outlined text-[16px]">{cat.icon}</span>
              <span>{cat.label}</span>
            </button>
          );
        })}
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-error-container text-on-error-container font-body-sm">
          {error}
        </div>
      )}

      {loading ? (
        <div className="py-12 text-center font-body-md text-on-surface-variant">
          Duyurular yükleniyor...
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-surface-container-lowest rounded-xl p-space-lg text-center space-y-2 shadow-sm">
          <span className="material-symbols-outlined text-[36px] text-outline">campaign</span>
          <p className="font-headline-md text-primary">Duyuru Bulunmuyor</p>
          <p className="font-body-sm text-on-surface-variant">
            Bu kategoride henüz yayınlanmış bir duyuru yok.
          </p>
        </div>
      ) : (
        <div className="space-y-space-sm">
          {/* Pinned Highlight Banner */}
          {pinnedBanner && (
            <div
              role="button"
              tabIndex={0}
              onClick={() => setSelected(pinnedBanner)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') setSelected(pinnedBanner);
              }}
              className="rounded-xl bg-primary-container text-on-primary p-space-md shadow-md cursor-pointer active:scale-[0.99] transition-transform space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-secondary-container text-on-secondary-fixed font-label-sm">
                  <span className="material-symbols-outlined material-fill text-[14px]">
                    push_pin
                  </span>
                  <span>Sabitlenmiş Duyuru</span>
                </div>
                <span className="font-label-sm text-secondary-fixed">
                  {formatRelativeTimeTr(pinnedBanner.createdAt)}
                </span>
              </div>

              <div>
                <h3 className="font-headline-md text-on-primary font-bold leading-snug">
                  {pinnedBanner.title}
                </h3>
                <p className="font-body-sm text-primary-fixed mt-1 line-clamp-2">
                  {pinnedBanner.summary || pinnedBanner.content}
                </p>
              </div>

              <div className="flex items-center justify-between pt-1">
                <span className="font-label-sm text-secondary-fixed">
                  {CATEGORY_BADGE[pinnedBanner.category].label} · {pinnedBanner.createdByName}
                </span>
                <span className="font-label-sm text-secondary-fixed flex items-center gap-0.5">
                  <span>Detayı Gör</span>
                  <span className="material-symbols-outlined text-[15px]">chevron_right</span>
                </span>
              </div>
            </div>
          )}

          {/* Regular Announcement Cards */}
          {listItems.map((item) => {
            const badge = CATEGORY_BADGE[item.category] ?? CATEGORY_BADGE.GENERAL;
            const isConfirming = confirmDeleteId === item.id;

            return (
              <div
                key={item.id}
                className="bg-surface-container-lowest rounded-xl p-space-md shadow-sm hover:shadow-md transition-shadow space-y-2"
              >
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => setSelected(item)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') setSelected(item);
                  }}
                  className="cursor-pointer space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <span className={`px-2.5 py-0.5 rounded-full font-label-sm ${badge.className}`}>
                        {badge.label}
                      </span>
                      {item.pinned && (
                        <span className="material-symbols-outlined text-[16px] text-secondary">
                          push_pin
                        </span>
                      )}
                    </div>
                    <span className="font-label-sm text-outline">
                      {formatRelativeTimeTr(item.createdAt)}
                    </span>
                  </div>

                  <h3 className="font-headline-md text-on-surface leading-snug">{item.title}</h3>
                  <p className="font-body-sm text-on-surface-variant line-clamp-2">
                    {item.summary || item.content}
                  </p>
                </div>

                <div className="pt-1 flex items-center justify-between gap-2 border-t border-outline-variant/30">
                  <span className="font-label-sm text-on-surface-variant">
                    {item.createdByName}
                  </span>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setSelected(item)}
                      className="font-label-md text-secondary hover:text-primary flex items-center gap-0.5"
                    >
                      <span>Oku</span>
                      <span className="material-symbols-outlined text-[16px]">chevron_right</span>
                    </button>

                    {isAdmin && (
                      <>
                        {isConfirming ? (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              disabled={deletingId === item.id}
                              onClick={() => handleDelete(item.id)}
                              className="px-2.5 py-1 rounded-lg bg-error text-on-error font-label-sm"
                            >
                              {deletingId === item.id ? '...' : 'Onayla'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-2 py-1 rounded-lg bg-surface-container text-on-surface-variant font-label-sm"
                            >
                              İptal
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            aria-label="Duyuruyu Sil"
                            onClick={() => setConfirmDeleteId(item.id)}
                            className="w-8 h-8 rounded-lg bg-surface-container-low text-error hover:bg-error-container flex items-center justify-center transition-colors"
                          >
                            <span className="material-symbols-outlined text-[17px]">delete</span>
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Full Detail Modal */}
      {selected && (
        <div
          className="fixed inset-0 z-50 bg-inverse-surface/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-space-md"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelected(null);
          }}
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full sm:max-w-lg max-h-[88vh] flex flex-col bg-surface rounded-t-3xl sm:rounded-2xl shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-space-md py-3.5 bg-surface-container-low border-b border-outline-variant/40">
              <div className="flex items-center gap-2">
                <span
                  className={`px-2.5 py-0.5 rounded-full font-label-sm ${
                    CATEGORY_BADGE[selected.category].className
                  }`}
                >
                  {CATEGORY_BADGE[selected.category].label}
                </span>
                <span className="font-label-sm text-outline">
                  {formatRelativeTimeTr(selected.createdAt)}
                </span>
              </div>
              <button
                type="button"
                aria-label="Kapat"
                onClick={() => setSelected(null)}
                className="w-9 h-9 rounded-full bg-surface-container flex items-center justify-center text-on-surface-variant hover:text-primary"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            <div className="overflow-y-auto p-space-md space-y-3">
              {selected.imageUrl && (
                <img
                  src={selected.imageUrl}
                  alt={selected.title}
                  className="w-full h-44 object-cover rounded-xl"
                />
              )}

              <h3 className="font-headline-lg text-primary leading-snug">{selected.title}</h3>

              {selected.summary && (
                <p className="font-label-lg text-secondary leading-relaxed">{selected.summary}</p>
              )}

              <div className="p-3.5 rounded-xl bg-surface-container-lowest border border-outline-variant/40 font-body-md text-on-surface whitespace-pre-line leading-relaxed">
                {selected.content}
              </div>

              <div className="flex items-center justify-between pt-2 font-body-sm text-on-surface-variant">
                <span>Yayınlayan: {selected.createdByName}</span>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => handleDelete(selected.id)}
                    disabled={deletingId === selected.id}
                    className="px-3 py-1.5 rounded-lg bg-error-container text-on-error-container font-label-sm flex items-center gap-1"
                  >
                    <span className="material-symbols-outlined text-[16px]">delete</span>
                    <span>{deletingId === selected.id ? 'Siliniyor...' : 'Duyuruyu Sil'}</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Admin Publish Modal */}
      {isAdmin && (
        <PublishAnnouncementModal
          open={publishOpen}
          onClose={() => setPublishOpen(false)}
          onCreated={loadAnnouncements}
        />
      )}
    </div>
  );
};

export default AnnouncementsPage;
