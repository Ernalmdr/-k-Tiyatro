import React, { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import {
  STAGE_ASSETS,
  formatDayNumber,
  formatMonthUpper,
  formatRelativeTimeTr,
  formatTimeRange,
} from '../lib/stageAssets';
import type { Announcement, AppTab, ClubSubTab, Rehearsal, ReportsOverview } from '../types';

export interface MemberHomePageProps {
  onNavigate: (
    tab: AppTab,
    options?: { rehearsalId?: number; qrMode?: 'member' | 'scanner'; clubSubTab?: ClubSubTab }
  ) => void;
}

const CATEGORY_LABEL_MAP: Record<Announcement['category'], string> = {
  CAST: 'Kadro',
  COSTUME: 'Kostüm',
  STAGE_NOTE: 'Sahne Notu',
  GENERAL: 'Genel',
};

export const MemberHomePage: React.FC<MemberHomePageProps> = ({ onNavigate }) => {
  const { user } = useAuth();
  const [rehearsals, setRehearsals] = useState<Rehearsal[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [overview, setOverview] = useState<ReportsOverview | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedRehearsal, setSelectedRehearsal] = useState<Rehearsal | null>(null);
  const [selectedAnnouncement, setSelectedAnnouncement] = useState<Announcement | null>(null);

  useEffect(() => {
    let cancelled = false;

    const loadHomeData = async () => {
      setLoading(true);
      setError(null);
      try {
        const [rehearsalList, announcementList, reportsData] = await Promise.all([
          api.getRehearsals(),
          api.getAnnouncements(),
          api.getReportsOverview(),
        ]);
        if (cancelled) return;
        setRehearsals(rehearsalList);
        setAnnouncements(announcementList);
        setOverview(reportsData);
      } catch (err) {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : 'Ana sayfa verileri yüklenemedi.');
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    loadHomeData();
    return () => {
      cancelled = true;
    };
  }, []);

  const firstName = useMemo(() => {
    const raw = user?.fullName?.trim();
    if (!raw) return 'Oyuncu';
    return raw.split(/\s+/)[0] || 'Oyuncu';
  }, [user?.fullName]);

  const upcomingRehearsals = useMemo(() => {
    const activeOrScheduled = rehearsals.filter((r) => r.status !== 'COMPLETED');
    const source = activeOrScheduled.length > 0 ? activeOrScheduled : rehearsals;
    return [...source]
      .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime())
      .slice(0, 3);
  }, [rehearsals]);

  const latestAnnouncements = useMemo(() => {
    return [...announcements]
      .sort((a, b) => {
        if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      })
      .slice(0, 3);
  }, [announcements]);

  const ratePercent = overview?.memberStats?.ratePercent ?? 0;
  const recentTotal = overview?.memberStats?.recentTotal ?? 0;
  const recentAttended = overview?.memberStats?.recentAttended ?? 0;

  return (
    <div className="flex flex-col w-full px-margin-mobile pb-space-lg gap-space-md">
      {/* Selamlama ve Üye Statüsü Bölümü */}
      <section className="flex items-center justify-between pt-space-xs gap-2">
        <div className="flex flex-col min-w-0">
          <span className="font-label-sm text-label-sm uppercase tracking-wider text-secondary">
            İKÇÜ TİYATRO TOPLULUĞU
          </span>
          <h2 className="font-headline-lg text-headline-lg text-primary font-bold tracking-tight truncate">
            Merhaba, {firstName}
          </h2>
          <p className="font-body-sm text-body-sm text-on-surface-variant flex items-center gap-1.5 mt-0.5 truncate">
            <span className="inline-block w-2 h-2 rounded-full bg-secondary-container animate-pulse flex-shrink-0" />
            <span className="truncate">
              {user?.stageTitle || 'Repertuar Dönemi • Aktif Oyuncu'}
            </span>
          </p>
        </div>

        <div className="flex items-center gap-space-xs flex-shrink-0">
          <div className="px-2.5 py-1 rounded-full bg-surface-container-high flex items-center gap-1">
            <span className="material-symbols-outlined material-fill text-[15px] text-secondary">
              theater_comedy
            </span>
            <span className="font-label-sm text-label-sm text-on-surface">
              {user?.role === 'ADMIN' ? 'Yönetici' : 'Üye'}
            </span>
          </div>
        </div>
      </section>

      {/* Öne Çıkan Sahne Hero Banner */}
      <section
        role="button"
        tabIndex={0}
        onClick={() => onNavigate('calendar')}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onNavigate('calendar');
          }
        }}
        className="relative w-full rounded-xl overflow-hidden shadow-md bg-primary-container text-on-primary cursor-pointer active:scale-[0.99] transition-transform"
      >
        <div
          className="w-full h-44 bg-cover bg-center flex flex-col justify-end p-space-md relative"
          style={{ backgroundImage: `url('${STAGE_ASSETS.velvetCurtainHero}')` }}
        >
          <div className="absolute inset-0 bg-gradient-to-t from-primary via-primary/75 to-transparent" />
          <div className="relative z-10 flex flex-col gap-1">
            <span className="font-label-sm text-label-sm text-secondary-fixed tracking-widest uppercase flex items-center gap-1">
              <span className="material-symbols-outlined text-[14px]">auto_awesome</span>
              SAHNE SENİ ÇAĞIRIYOR
            </span>
            <h3 className="font-headline-md text-headline-md text-on-primary font-bold leading-tight drop-shadow-sm">
              Tiyatroyu Daha Yakından Deneyimle
            </h3>
            <p className="font-body-sm text-body-sm text-on-primary/90 max-w-[85%] leading-relaxed">
              Yeni oyun projeleri, atölyeler ve prova takvimi seni bekliyor.
            </p>
          </div>
        </div>
      </section>

      {/* Hızlı Aksiyon Kartları / Kısayollar */}
      <section className="grid grid-cols-3 gap-2.5">
        <button
          type="button"
          onClick={() => onNavigate('qr', { qrMode: 'member' })}
          className="flex flex-col items-center justify-center p-3 rounded-xl bg-surface-container-low shadow-sm active:scale-95 transition-transform text-center group"
        >
          <div className="w-10 h-10 rounded-full bg-primary-fixed flex items-center justify-center mb-1.5 group-hover:bg-primary-container group-hover:text-on-primary transition-colors">
            <span className="material-symbols-outlined text-primary group-hover:text-on-primary text-[22px]">
              qr_code_scanner
            </span>
          </div>
          <span className="font-label-sm text-label-sm text-on-surface leading-tight">
            QR Giriş
          </span>
          <span className="text-[10px] text-on-surface-variant font-label-sm">Hızlı Yoklama</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('club', { clubSubTab: 'materials' })}
          className="flex flex-col items-center justify-center p-3 rounded-xl bg-surface-container-low shadow-sm active:scale-95 transition-transform text-center group"
        >
          <div className="w-10 h-10 rounded-full bg-secondary-fixed flex items-center justify-center mb-1.5 group-hover:bg-secondary group-hover:text-on-secondary transition-colors">
            <span className="material-symbols-outlined text-on-secondary-fixed group-hover:text-on-secondary text-[22px]">
              menu_book
            </span>
          </div>
          <span className="font-label-sm text-label-sm text-on-surface leading-tight">
            Metinler
          </span>
          <span className="text-[10px] text-on-surface-variant font-label-sm">
            Replik &amp; Roller
          </span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('calendar')}
          className="flex flex-col items-center justify-center p-3 rounded-xl bg-surface-container-low shadow-sm active:scale-95 transition-transform text-center group"
        >
          <div className="w-10 h-10 rounded-full bg-surface-container-high flex items-center justify-center mb-1.5 group-hover:bg-primary group-hover:text-on-primary transition-colors">
            <span className="material-symbols-outlined text-primary group-hover:text-on-primary text-[22px]">
              history_edu
            </span>
          </div>
          <span className="font-label-sm text-label-sm text-on-surface leading-tight">
            Oyunlar
          </span>
          <span className="text-[10px] text-on-surface-variant font-label-sm">
            Sezon Takvimi
          </span>
        </button>
      </section>

      {error && (
        <div className="p-3 rounded-xl bg-error-container text-on-error-container font-body-sm text-body-sm flex items-center gap-2">
          <span className="material-symbols-outlined text-[18px]">error_outline</span>
          <span>{error}</span>
        </div>
      )}

      {/* Yaklaşan Provalar Bölümü */}
      <section className="flex flex-col gap-space-sm">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <span className="material-symbols-outlined text-primary text-[20px]">event</span>
            <h3 className="font-headline-md text-headline-md text-primary font-bold">
              Yaklaşan Provalar
            </h3>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('calendar')}
            className="font-label-md text-label-md text-primary flex items-center gap-0.5 hover:underline"
          >
            <span>Tümünü Gör</span>
            <span className="material-symbols-outlined text-[16px]">chevron_right</span>
          </button>
        </div>

        {loading ? (
          <div className="flex flex-col gap-space-sm">
            {[0, 1].map((idx) => (
              <div
                key={idx}
                className="h-20 rounded-xl bg-surface-container-low animate-pulse"
              />
            ))}
          </div>
        ) : upcomingRehearsals.length === 0 ? (
          <div className="p-4 rounded-xl bg-surface-container-lowest text-center font-body-sm text-on-surface-variant shadow-sm">
            Planlanmış yaklaşan prova bulunmuyor.
          </div>
        ) : (
          upcomingRehearsals.map((rehearsal, idx) => {
            const isMandatory = rehearsal.mandatory;
            return (
              <button
                key={rehearsal.id}
                type="button"
                onClick={() => setSelectedRehearsal(rehearsal)}
                className="w-full text-left flex items-center p-space-sm bg-surface-container-lowest rounded-xl shadow-sm gap-space-sm transition-all hover:shadow-md active:scale-[0.99]"
              >
                <div className="flex flex-col items-center justify-center w-14 h-16 rounded-lg bg-surface-container-low px-1 flex-shrink-0">
                  <span
                    className={`font-headline-lg text-headline-lg font-bold leading-none ${
                      idx === 0 ? 'text-primary' : 'text-on-surface'
                    }`}
                  >
                    {formatDayNumber(rehearsal.startTime)}
                  </span>
                  <span className="font-label-sm text-label-sm uppercase tracking-wider text-secondary mt-0.5">
                    {formatMonthUpper(rehearsal.startTime)}
                  </span>
                </div>

                <div className="flex flex-col flex-1 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="font-label-lg text-label-lg font-bold text-on-surface truncate">
                      {rehearsal.title}
                    </span>
                    <span
                      className={`px-1.5 py-0.5 rounded-full text-[9px] font-label-sm uppercase flex-shrink-0 ${
                        isMandatory
                          ? 'bg-primary-fixed text-on-primary-fixed-variant'
                          : 'bg-secondary-fixed text-on-secondary-fixed-variant'
                      }`}
                    >
                      {isMandatory ? 'Zorunlu' : 'Atölye'}
                    </span>
                  </div>
                  <div className="flex items-center text-on-surface-variant font-body-sm text-body-sm gap-2 mt-0.5 min-w-0">
                    <span className="flex items-center gap-1 truncate">
                      <span className="material-symbols-outlined text-[14px] text-secondary flex-shrink-0">
                        location_on
                      </span>
                      <span className="truncate">{rehearsal.location}</span>
                    </span>
                    <span className="text-outline-variant flex-shrink-0">•</span>
                    <span className="flex items-center gap-1 flex-shrink-0">
                      <span className="material-symbols-outlined text-[14px] text-secondary">
                        schedule
                      </span>
                      {formatTimeRange(rehearsal.startTime, rehearsal.endTime)}
                    </span>
                  </div>
                </div>

                <span className="material-symbols-outlined text-outline text-[22px] flex-shrink-0">
                  chevron_right
                </span>
              </button>
            );
          })
        )}
      </section>

      {/* Katılım Özeti Mini Widget */}
      <section className="p-space-sm bg-surface-container rounded-xl flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="relative w-11 h-11 flex-shrink-0 flex items-center justify-center">
            <svg className="w-11 h-11 transform -rotate-90" viewBox="0 0 36 36">
              <path
                className="text-surface-variant"
                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                fill="none"
                stroke="currentColor"
                strokeWidth="3"
              />
              <path
                className="text-primary-container"
                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                fill="none"
                stroke="currentColor"
                strokeDasharray={`${Math.min(100, Math.max(0, ratePercent))}, 100`}
                strokeLinecap="round"
                strokeWidth="3"
              />
            </svg>
            <span className="absolute font-label-sm text-[11px] font-bold text-primary">
              %{ratePercent}
            </span>
          </div>

          <div className="flex flex-col min-w-0">
            <span className="font-label-md text-label-md text-on-surface font-semibold truncate">
              Prova Katılım Oranın
            </span>
            <span className="font-body-sm text-body-sm text-on-surface-variant truncate">
              Son {recentTotal} provanın {recentAttended}&apos;sine katıldın. Harika!
            </span>
          </div>
        </div>
        <span className="material-symbols-outlined text-secondary text-[20px] flex-shrink-0">
          stars
        </span>
      </section>

      {/* Son Duyurular Bölümü */}
      <section className="flex flex-col gap-space-sm">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <span className="material-symbols-outlined text-primary text-[20px]">campaign</span>
            <h3 className="font-headline-md text-headline-md text-primary font-bold">
              Son Duyurular
            </h3>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('announcements')}
            className="font-label-md text-label-md text-primary flex items-center gap-0.5 hover:underline"
          >
            <span>Tümünü Gör</span>
            <span className="material-symbols-outlined text-[16px]">chevron_right</span>
          </button>
        </div>

        {loading ? (
          <div className="flex flex-col gap-space-sm">
            {[0, 1].map((idx) => (
              <div
                key={idx}
                className="h-16 rounded-xl bg-surface-container-low animate-pulse"
              />
            ))}
          </div>
        ) : latestAnnouncements.length === 0 ? (
          <div className="p-4 rounded-xl bg-surface-container-lowest text-center font-body-sm text-on-surface-variant shadow-sm">
            Henüz yayınlanmış bir duyuru yok.
          </div>
        ) : (
          latestAnnouncements.map((item, idx) => {
            const usePrimaryStyle =
              item.category === 'COSTUME' || item.category === 'STAGE_NOTE' || idx % 2 === 1;
            const iconName = usePrimaryStyle ? 'campaign' : 'description';

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelectedAnnouncement(item)}
                className="w-full text-left flex items-center p-space-sm bg-surface-container-lowest rounded-xl shadow-sm gap-space-sm transition-all hover:shadow-md group active:scale-[0.99]"
              >
                <div
                  className={`w-11 h-11 rounded-lg flex items-center justify-center flex-shrink-0 group-hover:scale-105 transition-transform ${
                    usePrimaryStyle ? 'bg-primary-fixed' : 'bg-secondary-fixed'
                  }`}
                >
                  <span
                    className={`material-symbols-outlined text-[22px] ${
                      usePrimaryStyle ? 'text-primary' : 'text-on-secondary-fixed'
                    }`}
                  >
                    {iconName}
                  </span>
                </div>

                <div className="flex flex-col flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-label-lg text-label-lg font-bold text-on-surface truncate">
                      {item.title}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 mt-0.5 min-w-0">
                    <span className="font-body-sm text-body-sm text-on-surface-variant truncate">
                      {item.summary || item.content}
                    </span>
                    <span className="text-outline-variant text-[11px] flex-shrink-0">•</span>
                    <span className="font-label-sm text-[11px] text-secondary flex-shrink-0">
                      {formatRelativeTimeTr(item.createdAt)}
                    </span>
                  </div>
                </div>

                <span className="material-symbols-outlined text-outline text-[20px] flex-shrink-0">
                  chevron_right
                </span>
              </button>
            );
          })
        )}
      </section>

      {/* Kulüp İlham Sözü */}
      <section className="mt-space-xs p-space-md rounded-xl bg-surface-container-low text-center flex flex-col items-center gap-1.5">
        <span className="material-symbols-outlined text-secondary text-[24px]">format_quote</span>
        <blockquote className="font-headline-md text-[15px] italic text-primary leading-snug">
          &ldquo;Bütün dünya bir sahnedir ve kadın erkek herkes sadece birer oyuncu...&rdquo;
        </blockquote>
        <span className="font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider">
          — W. SHAKESPEARE
        </span>
      </section>

      {/* Prova Detayı Bottom-Sheet / Modal */}
      {selectedRehearsal && (
        <div
          className="fixed inset-0 z-50 bg-stage-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setSelectedRehearsal(null)}
        >
          <div
            className="w-full sm:max-w-md bg-surface rounded-t-2xl sm:rounded-2xl p-5 shadow-2xl border-t-4 border-primary-container flex flex-col gap-4 max-h-[85vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="flex flex-col items-center justify-center w-12 h-14 rounded-lg bg-surface-container-low flex-shrink-0">
                  <span className="font-headline-md text-headline-md font-bold text-primary leading-none">
                    {formatDayNumber(selectedRehearsal.startTime)}
                  </span>
                  <span className="font-label-sm text-[9px] uppercase text-secondary mt-0.5">
                    {formatMonthUpper(selectedRehearsal.startTime)}
                  </span>
                </div>
                <div className="flex flex-col min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-label-sm uppercase ${
                        selectedRehearsal.mandatory
                          ? 'bg-primary-fixed text-on-primary-fixed-variant'
                          : 'bg-secondary-fixed text-on-secondary-fixed-variant'
                      }`}
                    >
                      {selectedRehearsal.mandatory ? 'Zorunlu' : 'Atölye'}
                    </span>
                    {selectedRehearsal.status === 'ACTIVE' && (
                      <span className="px-2 py-0.5 rounded-full bg-secondary-container text-on-secondary-fixed text-[10px] font-label-sm uppercase">
                        Canlı
                      </span>
                    )}
                  </div>
                  <h4 className="font-headline-md text-headline-md text-primary font-bold mt-1 leading-snug">
                    {selectedRehearsal.title}
                  </h4>
                </div>
              </div>
              <button
                type="button"
                aria-label="Kapat"
                onClick={() => setSelectedRehearsal(null)}
                className="w-9 h-9 rounded-full bg-surface-container flex items-center justify-center text-on-surface-variant hover:text-primary"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            <div className="bg-surface-container-low rounded-xl p-3.5 flex flex-col gap-2 text-body-sm text-on-surface-variant">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[16px] text-secondary">
                  location_on
                </span>
                <span className="font-medium text-on-surface">{selectedRehearsal.location}</span>
                {selectedRehearsal.actScene && (
                  <>
                    <span className="text-outline-variant">•</span>
                    <span>{selectedRehearsal.actScene}</span>
                  </>
                )}
              </div>
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[16px] text-secondary">
                  schedule
                </span>
                <span>
                  {formatTimeRange(selectedRehearsal.startTime, selectedRehearsal.endTime)}
                </span>
              </div>
              {selectedRehearsal.createdByName && (
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[16px] text-secondary">
                    theater_comedy
                  </span>
                  <span>Reji / Sorumlu: {selectedRehearsal.createdByName}</span>
                </div>
              )}
            </div>

            {(selectedRehearsal.description || selectedRehearsal.notes) && (
              <div className="flex flex-col gap-2">
                {selectedRehearsal.description && (
                  <p className="font-body-md text-body-md text-on-surface leading-relaxed">
                    {selectedRehearsal.description}
                  </p>
                )}
                {selectedRehearsal.notes && (
                  <div className="p-3 rounded-xl bg-secondary-fixed/40 border border-secondary/20">
                    <span className="font-label-sm text-label-sm uppercase text-secondary block mb-1">
                      Reji &amp; Sahne Notu
                    </span>
                    <p className="font-body-sm text-body-sm text-on-secondary-fixed leading-relaxed">
                      {selectedRehearsal.notes}
                    </p>
                  </div>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={() => {
                const targetId = selectedRehearsal.id;
                setSelectedRehearsal(null);
                onNavigate('qr', { rehearsalId: targetId, qrMode: 'member' });
              }}
              className="w-full py-3 rounded-xl bg-primary-container text-on-primary font-label-lg text-label-lg flex items-center justify-center gap-2 shadow-md hover:opacity-95 active:scale-[0.99] transition-all"
            >
              <span className="material-symbols-outlined text-[20px]">qr_code_2</span>
              <span>QR Katılım Kodunu Aç</span>
            </button>
          </div>
        </div>
      )}

      {/* Duyuru Okuma Modalı */}
      {selectedAnnouncement && (
        <div
          className="fixed inset-0 z-50 bg-stage-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setSelectedAnnouncement(null)}
        >
          <div
            className="w-full sm:max-w-md bg-surface rounded-t-2xl sm:rounded-2xl p-5 shadow-2xl border-t-4 border-secondary flex flex-col gap-3.5 max-h-[85vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex flex-col gap-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded-full bg-secondary-fixed text-on-secondary-fixed font-label-sm text-[10px] uppercase">
                    {CATEGORY_LABEL_MAP[selectedAnnouncement.category] || 'Duyuru'}
                  </span>
                  <span className="font-label-sm text-[11px] text-secondary">
                    {formatRelativeTimeTr(selectedAnnouncement.createdAt)}
                  </span>
                </div>
                <h4 className="font-headline-md text-headline-md text-primary font-bold leading-snug">
                  {selectedAnnouncement.title}
                </h4>
              </div>
              <button
                type="button"
                aria-label="Kapat"
                onClick={() => setSelectedAnnouncement(null)}
                className="w-9 h-9 rounded-full bg-surface-container flex items-center justify-center text-on-surface-variant hover:text-primary flex-shrink-0"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            {selectedAnnouncement.imageUrl && (
              <img
                src={selectedAnnouncement.imageUrl}
                alt={selectedAnnouncement.title}
                className="w-full h-44 object-cover rounded-xl"
              />
            )}

            <p className="font-body-md text-body-md text-on-surface leading-relaxed whitespace-pre-line">
              {selectedAnnouncement.content}
            </p>

            <div className="pt-2 border-t border-outline-variant/40 flex items-center justify-between font-body-sm text-body-sm text-on-surface-variant">
              <span>Paylaşan: {selectedAnnouncement.createdByName}</span>
              <button
                type="button"
                onClick={() => {
                  setSelectedAnnouncement(null);
                  onNavigate('announcements');
                }}
                className="font-label-md text-label-md text-primary hover:underline flex items-center gap-0.5"
              >
                <span>Duyurulara Git</span>
                <span className="material-symbols-outlined text-[16px]">chevron_right</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MemberHomePage;
