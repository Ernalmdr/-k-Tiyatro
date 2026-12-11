import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import {
  formatDayNumber,
  formatMonthUpper,
  formatTimeRange,
  STAGE_ASSETS,
} from '../lib/stageAssets';
import type {
  Announcement,
  AppTab,
  ClubSubTab,
  QrGenerateResponse,
  Rehearsal,
  ReportsOverview,
} from '../types';
import {
  CreateRehearsalModal,
  ManualRosterModal,
  PublishAnnouncementModal,
  ReportsModal,
  UserManagementModal,
} from './admin/AdminModals';

export interface AdminDashboardPageProps {
  onNavigate: (
    tab: AppTab,
    options?: { rehearsalId?: number; qrMode?: 'member' | 'scanner'; clubSubTab?: ClubSubTab }
  ) => void;
}

const DONUT_CIRCUMFERENCE = 238.76;

function isSameCalendarDay(iso: string): boolean {
  const target = new Date(iso);
  if (Number.isNaN(target.getTime())) return false;
  const now = new Date();
  return (
    target.getFullYear() === now.getFullYear() &&
    target.getMonth() === now.getMonth() &&
    target.getDate() === now.getDate()
  );
}

export const AdminDashboardPage: React.FC<AdminDashboardPageProps> = ({ onNavigate }) => {
  const { user } = useAuth();

  const [reports, setReports] = useState<ReportsOverview | null>(null);
  const [rehearsals, setRehearsals] = useState<Rehearsal[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);

  // Modals
  const [usersModalOpen, setUsersModalOpen] = useState(false);
  const [createRehearsalOpen, setCreateRehearsalOpen] = useState(false);
  const [publishAnnouncementOpen, setPublishAnnouncementOpen] = useState(false);
  const [reportsModalOpen, setReportsModalOpen] = useState(false);
  const [manualRosterOpen, setManualRosterOpen] = useState(false);

  // Dynamic QR Modal ("Yoklama Oturumu")
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [qrData, setQrData] = useState<QrGenerateResponse | null>(null);
  const [qrCountdown, setQrCountdown] = useState<number>(30);
  const [qrLoading, setQrLoading] = useState(false);
  const [qrError, setQrError] = useState<string | null>(null);

  const loadDashboard = useCallback(async () => {
    try {
      const [reportsRes, rehearsalsRes, announcementsRes] = await Promise.all([
        api.getReportsOverview(),
        api.getRehearsals(),
        api.getAnnouncements(),
      ]);
      setReports(reportsRes);
      setRehearsals(rehearsalsRes);
      setAnnouncements(announcementsRes);
    } catch {
      // Partial failures fall back gracefully to existing/empty state
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const firstName = useMemo(() => {
    const raw = user?.fullName?.trim() || 'Yönetici';
    return raw.split(/\s+/)[0] || 'Yönetici';
  }, [user?.fullName]);

  const firstInitial = firstName[0]?.toUpperCase() || 'Y';

  const activeRehearsal = useMemo<Rehearsal | null>(() => {
    if (rehearsals.length === 0) return null;
    const active = rehearsals.find((r) => r.status === 'ACTIVE');
    if (active) return active;

    const nowMs = Date.now();
    const upcoming = [...rehearsals]
      .filter((r) => r.status !== 'COMPLETED' && new Date(r.endTime).getTime() >= nowMs)
      .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());
    if (upcoming.length > 0) return upcoming[0];

    const scheduled = rehearsals.find((r) => r.status === 'SCHEDULED');
    return scheduled ?? rehearsals[0];
  }, [rehearsals]);

  const latestStageNote = useMemo<Announcement | null>(() => {
    const stageNotes = announcements.filter((a) => a.category === 'STAGE_NOTE');
    if (stageNotes.length === 0) return null;
    return [...stageNotes].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    )[0];
  }, [announcements]);

  const adminStats = reports?.adminStats;
  const totalMembers = adminStats?.totalMembers ?? 0;
  const teamCount = adminStats?.teamCount ?? 4;
  const presentCount = adminStats?.presentCount ?? 0;
  const absentCount = adminStats?.absentCount ?? 0;
  const excusedCount = adminStats?.excusedCount ?? 0;
  const overallPercent = adminStats?.overallPercent ?? 0;

  const readyCount =
    activeRehearsal?.presentCount ?? adminStats?.activeRehearsalReady ?? 0;
  const totalRoster =
    activeRehearsal?.totalRoster ??
    Math.max(totalMembers, readyCount + (adminStats?.activeRehearsalPending ?? 0));
  const pendingCount =
    adminStats?.activeRehearsalPending ?? Math.max(0, totalRoster - readyCount);

  // Donut Chart geometry
  const donutTotal = presentCount + absentCount + excusedCount;
  const presentLen = donutTotal > 0 ? (presentCount / donutTotal) * DONUT_CIRCUMFERENCE : 0;
  const absentLen = donutTotal > 0 ? (absentCount / donutTotal) * DONUT_CIRCUMFERENCE : 0;
  const excusedLen = donutTotal > 0 ? (excusedCount / donutTotal) * DONUT_CIRCUMFERENCE : 0;
  const activeSegmentsCount =
    (presentLen > 0 ? 1 : 0) + (absentLen > 0 ? 1 : 0) + (excusedLen > 0 ? 1 : 0);
  const strokeCap = activeSegmentsCount <= 1 ? 'round' : 'butt';

  // Fetch & refresh Dynamic QR while modal is open
  const fetchDynamicQr = useCallback(async (rehearsalId: number) => {
    setQrLoading(true);
    setQrError(null);
    try {
      const res = await api.generateQr(rehearsalId);
      setQrData(res);
      setQrCountdown(Math.max(5, res.expiresInSeconds || 30));
    } catch (err) {
      setQrError(err instanceof Error ? err.message : 'Dinamik QR kod oluşturulamadı.');
    } finally {
      setQrLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!qrModalOpen || !activeRehearsal) return;
    fetchDynamicQr(activeRehearsal.id);
  }, [qrModalOpen, activeRehearsal, fetchDynamicQr]);

  useEffect(() => {
    if (!qrModalOpen || !activeRehearsal) return;
    const intervalId = window.setInterval(() => {
      setQrCountdown((prev) => {
        if (prev <= 1) {
          fetchDynamicQr(activeRehearsal.id);
          return 30;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(intervalId);
  }, [qrModalOpen, activeRehearsal, fetchDynamicQr]);

  return (
    <div className="flex flex-col w-full px-margin-mobile pb-8 space-y-space-md">
      {/* Admin Welcome & Live Stage Status */}
      <div className="flex items-center justify-between bg-surface-container p-space-md rounded-xl shadow-sm">
        <div className="flex items-center gap-space-sm min-w-0">
          <div className="relative flex-shrink-0">
            <div className="w-12 h-12 rounded-full bg-primary-container text-secondary-fixed flex items-center justify-center font-headline-md text-headline-md shadow-md">
              {firstInitial}
            </div>
            <span className="absolute bottom-0 right-0 w-4 h-4 bg-secondary-container rounded-full flex items-center justify-center shadow-sm">
              <span className="material-symbols-outlined material-fill text-on-secondary-fixed text-[11px]">
                shield_person
              </span>
            </span>
          </div>
          <div className="flex flex-col min-w-0">
            <span className="font-label-sm text-label-sm text-secondary uppercase tracking-wider">
              YÖNETİCİ PANELİ
            </span>
            <h2 className="font-headline-md text-headline-md text-primary truncate leading-tight">
              Merhaba, {firstName}
            </h2>
          </div>
        </div>
        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-surface-container-highest text-on-surface-variant font-label-sm text-label-sm shadow-sm flex-shrink-0">
          <span className="w-2 h-2 rounded-full bg-secondary-fixed-dim animate-pulse" />
          <span>Aktif Sezon</span>
        </div>
      </div>

      {/* Quick Admin Actions Grid (2x2) */}
      <div className="grid grid-cols-2 gap-space-sm">
        <button
          type="button"
          onClick={() => setUsersModalOpen(true)}
          className="flex flex-col items-start p-space-md rounded-xl bg-surface-container-lowest shadow-sm hover:shadow-md transition-all active:scale-[0.98] text-left group"
        >
          <div className="w-11 h-11 rounded-xl bg-surface-container-low text-primary flex items-center justify-center mb-3 group-hover:bg-primary group-hover:text-on-primary transition-colors">
            <span className="material-symbols-outlined text-[24px]">group</span>
          </div>
          <span className="font-label-lg text-label-lg text-on-surface font-semibold leading-tight">
            Kullanıcı Yönetimi
          </span>
          <span className="font-body-sm text-body-sm text-on-surface-variant mt-1">
            {totalMembers} Oyuncu · {teamCount} Ekip
          </span>
        </button>

        <button
          type="button"
          onClick={() => setCreateRehearsalOpen(true)}
          className="flex flex-col items-start p-space-md rounded-xl bg-surface-container-lowest shadow-sm hover:shadow-md transition-all active:scale-[0.98] text-left group"
        >
          <div className="w-11 h-11 rounded-xl bg-surface-container-low text-primary flex items-center justify-center mb-3 group-hover:bg-primary group-hover:text-on-primary transition-colors">
            <span className="material-symbols-outlined text-[24px]">event_note</span>
          </div>
          <span className="font-label-lg text-label-lg text-on-surface font-semibold leading-tight">
            Prova Oluştur
          </span>
          <span className="font-body-sm text-body-sm text-on-surface-variant mt-1">
            Tarih, salon &amp; sahne
          </span>
        </button>

        <button
          type="button"
          onClick={() => setPublishAnnouncementOpen(true)}
          className="flex flex-col items-start p-space-md rounded-xl bg-surface-container-lowest shadow-sm hover:shadow-md transition-all active:scale-[0.98] text-left group"
        >
          <div className="w-11 h-11 rounded-xl bg-surface-container-low text-primary flex items-center justify-center mb-3 group-hover:bg-primary group-hover:text-on-primary transition-colors">
            <span className="material-symbols-outlined text-[24px]">campaign</span>
          </div>
          <span className="font-label-lg text-label-lg text-on-surface font-semibold leading-tight">
            Duyuru Yayınla
          </span>
          <span className="font-body-sm text-body-sm text-on-surface-variant mt-1">
            Pano &amp; anlık bildirim
          </span>
        </button>

        <button
          type="button"
          onClick={() => setReportsModalOpen(true)}
          className="flex flex-col items-start p-space-md rounded-xl bg-surface-container-lowest shadow-sm hover:shadow-md transition-all active:scale-[0.98] text-left group"
        >
          <div className="w-11 h-11 rounded-xl bg-surface-container-low text-primary flex items-center justify-center mb-3 group-hover:bg-primary group-hover:text-on-primary transition-colors">
            <span className="material-symbols-outlined text-[24px]">query_stats</span>
          </div>
          <span className="font-label-lg text-label-lg text-on-surface font-semibold leading-tight">
            Raporları Gör
          </span>
          <span className="font-body-sm text-body-sm text-on-surface-variant mt-1">
            Yoklama &amp; performans
          </span>
        </button>
      </div>

      {/* Hero Spotlight: Rehearsal QR Check-in Trigger */}
      <div className="relative overflow-hidden rounded-xl bg-primary-container p-space-md text-on-primary shadow-md">
        <div className="relative z-10 flex flex-col space-y-space-sm">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-tertiary-container text-tertiary-fixed font-label-sm text-label-sm">
              <span className="material-symbols-outlined text-[14px]">theater_comedy</span>
              <span>Sahne Giriş Oturumu</span>
            </div>
            <span className="font-label-sm text-label-sm text-secondary-fixed">
              Canlı Doğrulama
            </span>
          </div>
          <div className="flex flex-col">
            <h3 className="font-headline-md text-headline-md text-on-primary font-bold">
              QR Girişini Başlat
            </h3>
            <p className="font-body-sm text-body-sm text-on-primary-container mt-0.5">
              Oyuncuların salona giriş yoklamasını almak için dinamik barkodu gösterin.
            </p>
          </div>
          <div className="pt-1 flex items-center gap-2">
            <button
              type="button"
              onClick={() => setQrModalOpen(true)}
              className="flex-1 h-11 rounded-lg bg-secondary-container text-on-secondary-fixed font-label-lg text-label-lg font-bold flex items-center justify-center gap-2 shadow-sm active:scale-95 transition-transform"
            >
              <span className="material-symbols-outlined text-[20px]">qr_code_scanner</span>
              <span>QR Göster &amp; Tara</span>
            </button>
            <button
              type="button"
              aria-label="Yoklama Listesi"
              onClick={() => setManualRosterOpen(true)}
              className="w-11 h-11 rounded-lg bg-surface-container-lowest/10 text-on-primary flex items-center justify-center hover:bg-surface-container-lowest/20 transition-colors"
            >
              <span className="material-symbols-outlined text-[20px]">checklist</span>
            </button>
          </div>
        </div>
      </div>

      {/* Upcoming Rehearsals Section */}
      <div className="flex flex-col space-y-space-sm">
        <div className="flex items-center justify-between">
          <h3 className="font-headline-md text-headline-md text-primary">Yaklaşan Provalar</h3>
          <button
            type="button"
            onClick={() => onNavigate('calendar')}
            className="font-label-md text-label-md text-secondary hover:text-primary transition-colors flex items-center gap-0.5"
          >
            <span>Tümünü Gör</span>
            <span className="material-symbols-outlined text-[16px]">chevron_right</span>
          </button>
        </div>

        {loading && !activeRehearsal ? (
          <div className="bg-surface-container-lowest rounded-xl p-space-md shadow-sm font-body-sm text-on-surface-variant">
            Prova programı yükleniyor...
          </div>
        ) : activeRehearsal ? (
          <div className="bg-surface-container-lowest rounded-xl p-space-md shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-start gap-space-md">
              {/* Date Badge */}
              <div className="flex flex-col items-center justify-center min-w-[56px] px-2 py-2.5 rounded-xl bg-surface-container text-primary">
                <span className="font-headline-lg text-headline-lg font-bold leading-none">
                  {formatDayNumber(activeRehearsal.startTime)}
                </span>
                <span className="font-label-sm text-label-sm uppercase tracking-widest text-secondary mt-1">
                  {formatMonthUpper(activeRehearsal.startTime)}
                </span>
              </div>

              {/* Body Details */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-1">
                  <span className="font-label-sm text-label-sm text-secondary font-bold uppercase tracking-wider truncate">
                    {activeRehearsal.actScene || 'Ana Sahne Çalışması'}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-secondary-fixed text-on-secondary-fixed font-label-sm text-label-sm flex-shrink-0">
                    {isSameCalendarDay(activeRehearsal.startTime) ||
                    activeRehearsal.status === 'ACTIVE'
                      ? 'Bugün'
                      : 'Planlı'}
                  </span>
                </div>
                <h4 className="font-headline-md text-headline-md text-on-surface truncate mt-0.5">
                  {activeRehearsal.title}
                </h4>
                <div className="flex items-center gap-space-sm mt-2 font-body-sm text-body-sm text-on-surface-variant flex-wrap">
                  <span className="flex items-center gap-1">
                    <span className="material-symbols-outlined text-[16px] text-secondary">
                      location_on
                    </span>
                    {activeRehearsal.location}
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="material-symbols-outlined text-[16px] text-secondary">
                      schedule
                    </span>
                    {formatTimeRange(activeRehearsal.startTime, activeRehearsal.endTime)}
                  </span>
                </div>

                {/* Attendance Roster Snapshot */}
                <div className="mt-3 pt-2.5 bg-surface-container-low rounded-lg p-2.5 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-primary text-[18px]">
                      verified
                    </span>
                    <span className="font-body-sm text-body-sm text-on-surface">
                      <strong className="text-primary font-bold">{readyCount}</strong> /{' '}
                      {totalRoster} Oyuncu Hazır
                    </span>
                  </div>
                  <span className="font-label-sm text-label-sm text-on-surface-variant">
                    {pendingCount} Onay Bekliyor
                  </span>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="bg-surface-container-lowest rounded-xl p-space-md shadow-sm flex items-center justify-between gap-2">
            <span className="font-body-sm text-on-surface-variant">
              Henüz planlı prova bulunmuyor.
            </span>
            <button
              type="button"
              onClick={() => setCreateRehearsalOpen(true)}
              className="px-3 py-1.5 rounded-lg bg-primary-container text-on-primary font-label-sm"
            >
              Prova Ekle
            </button>
          </div>
        )}
      </div>

      {/* Participation Status Donut & Roster Analytics */}
      <div className="bg-surface-container-lowest rounded-xl p-space-md shadow-sm space-y-space-md">
        <div className="flex items-center justify-between">
          <div className="flex flex-col">
            <span className="font-label-sm text-label-sm text-secondary uppercase tracking-widest">
              Performans Özeti
            </span>
            <h3 className="font-headline-md text-headline-md text-primary">Katılım Durumu</h3>
          </div>
          <span className="font-label-sm text-label-sm px-2.5 py-1 rounded-full bg-surface-container text-on-surface-variant">
            Son 30 Gün
          </span>
        </div>

        {/* Chart + Legend Grid */}
        <div className="flex items-center justify-between gap-space-md">
          {/* Circular Progress Visual */}
          <div className="relative w-28 h-28 flex items-center justify-center flex-shrink-0">
            <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
              <circle
                className="text-surface-variant"
                cx="50"
                cy="50"
                fill="transparent"
                r="38"
                stroke="currentColor"
                strokeWidth="10"
              />
              {presentLen > 0 && (
                <circle
                  cx="50"
                  cy="50"
                  fill="transparent"
                  r="38"
                  stroke="#660b14"
                  strokeDasharray={`${presentLen} ${DONUT_CIRCUMFERENCE}`}
                  strokeDashoffset={0}
                  strokeLinecap={strokeCap}
                  strokeWidth="10"
                />
              )}
              {absentLen > 0 && (
                <circle
                  cx="50"
                  cy="50"
                  fill="transparent"
                  r="38"
                  stroke="#ba1a1a"
                  strokeDasharray={`${absentLen} ${DONUT_CIRCUMFERENCE}`}
                  strokeDashoffset={-presentLen}
                  strokeLinecap={strokeCap}
                  strokeWidth="10"
                />
              )}
              {excusedLen > 0 && (
                <circle
                  cx="50"
                  cy="50"
                  fill="transparent"
                  r="38"
                  stroke="#fece57"
                  strokeDasharray={`${excusedLen} ${DONUT_CIRCUMFERENCE}`}
                  strokeDashoffset={-(presentLen + absentLen)}
                  strokeLinecap={strokeCap}
                  strokeWidth="10"
                />
              )}
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="font-headline-lg text-headline-lg font-bold text-primary leading-none">
                %{overallPercent}
              </span>
              <span className="font-label-sm text-label-sm text-on-surface-variant uppercase mt-0.5">
                Katılım
              </span>
            </div>
          </div>

          {/* Legend & Stats Column */}
          <div className="flex flex-col flex-1 space-y-2">
            <div className="flex items-center justify-between p-1.5 rounded-lg bg-surface-container-low">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-primary-container" />
                <span className="font-body-sm text-body-sm text-on-surface">Katıldı</span>
              </div>
              <span className="font-label-md text-label-md text-primary font-bold">
                {presentCount} Kişi
              </span>
            </div>

            <div className="flex items-center justify-between p-1.5 rounded-lg bg-surface-container-low">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-error" />
                <span className="font-body-sm text-body-sm text-on-surface">Katılmadı</span>
              </div>
              <span className="font-label-md text-label-md text-error font-bold">
                {absentCount} Kişi
              </span>
            </div>

            <div className="flex items-center justify-between p-1.5 rounded-lg bg-surface-container-low">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-secondary-container" />
                <span className="font-body-sm text-body-sm text-on-surface">Mazeretli</span>
              </div>
              <span className="font-label-md text-label-md text-secondary font-bold">
                {excusedCount} Kişi
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Rehearsal Hall Backdrop Preview Card */}
      <div className="relative overflow-hidden rounded-xl bg-surface-container-highest shadow-sm">
        <div
          className="w-full h-36 bg-cover bg-center"
          style={{ backgroundImage: `url('${STAGE_ASSETS.auditoriumBackdrop}')` }}
        >
          <div className="w-full h-full bg-gradient-to-t from-primary/90 via-primary/40 to-transparent p-space-md flex flex-col justify-end">
            <span className="font-label-sm text-label-sm text-secondary-fixed uppercase tracking-widest">
              Sahne Notu
            </span>
            <h4 className="font-headline-md text-headline-md text-on-primary leading-snug truncate">
              {latestStageNote?.title || 'Salon A Teknik Ekip Hazırlığı'}
            </h4>
            <p className="font-body-sm text-body-sm text-primary-fixed truncate">
              {latestStageNote?.summary ||
                latestStageNote?.content ||
                'Işık masası ve yaka mikrofonları 18:00 itibarıyla kurulacaktır.'}
            </p>
          </div>
        </div>
      </div>

      {/* Interactive Modal: Dynamic QR Generation ("Yoklama Oturumu") */}
      {qrModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-inverse-surface/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-space-md"
          onClick={(e) => {
            if (e.target === e.currentTarget) setQrModalOpen(false);
          }}
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm bg-surface rounded-2xl p-space-lg shadow-2xl flex flex-col items-center text-center space-y-space-md">
            <div className="flex items-center justify-between w-full">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-primary text-[22px]">
                  theater_comedy
                </span>
                <span className="font-headline-md text-headline-md text-primary">
                  Yoklama Oturumu
                </span>
              </div>
              <button
                type="button"
                aria-label="Kapat"
                onClick={() => setQrModalOpen(false)}
                className="w-8 h-8 rounded-full bg-surface-container flex items-center justify-center text-on-surface-variant hover:text-primary transition-colors"
              >
                <span className="material-symbols-outlined text-[18px]">close</span>
              </button>
            </div>

            {!activeRehearsal ? (
              <div className="py-6 space-y-3">
                <p className="font-body-sm text-on-surface-variant">
                  Dinamik QR başlatmak için önce en az bir aktif veya planlı prova oluşturmalısınız.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setQrModalOpen(false);
                    setCreateRehearsalOpen(true);
                  }}
                  className="px-4 py-2 rounded-xl bg-primary-container text-on-primary font-label-md"
                >
                  Prova Oluştur
                </button>
              </div>
            ) : (
              <>
                <div className="p-space-md bg-surface-container-lowest rounded-xl shadow-inner flex flex-col items-center w-full">
                  {qrError ? (
                    <div className="h-48 flex flex-col items-center justify-center gap-2 text-error font-body-sm">
                      <span>{qrError}</span>
                      <button
                        type="button"
                        onClick={() => fetchDynamicQr(activeRehearsal.id)}
                        className="px-3 py-1.5 rounded-lg bg-primary-container text-on-primary font-label-sm"
                      >
                        Tekrar Dene
                      </button>
                    </div>
                  ) : qrLoading && !qrData ? (
                    <div className="w-48 h-48 flex items-center justify-center font-body-sm text-on-surface-variant">
                      QR oluşturuluyor...
                    </div>
                  ) : qrData ? (
                    <QRCodeSVG
                      value={qrData.qrToken}
                      size={192}
                      fgColor="#430007"
                      bgColor="#ffffff"
                      level="M"
                    />
                  ) : null}

                  <div className="mt-3 flex items-center gap-1.5 text-secondary font-label-sm text-label-sm">
                    <span className="w-2 h-2 rounded-full bg-secondary-fixed-dim animate-ping" />
                    <span>
                      Dinamik Kod Yenileniyor: <strong>{qrCountdown}s</strong>
                    </span>
                  </div>
                </div>

                <div className="flex flex-col space-y-1">
                  <h4 className="font-headline-md text-headline-md text-primary">
                    {activeRehearsal.title} · {activeRehearsal.location}
                  </h4>
                  <p className="font-body-sm text-body-sm text-on-surface-variant">
                    Oyuncular telefon kameralarını bu koda doğrultarak provaya check-in
                    yapabilirler.
                  </p>
                </div>

                <div className="w-full space-y-2">
                  <button
                    type="button"
                    onClick={() => {
                      setQrModalOpen(false);
                      onNavigate('qr', { rehearsalId: activeRehearsal.id, qrMode: 'scanner' });
                    }}
                    className="w-full h-11 rounded-xl bg-secondary-container text-on-secondary-fixed font-label-lg font-bold flex items-center justify-center gap-2 shadow-sm active:scale-95 transition-transform"
                  >
                    <span className="material-symbols-outlined text-[20px]">photo_camera</span>
                    <span>Kamera ile Oyuncu QR Tara</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setQrModalOpen(false)}
                    className="w-full h-11 rounded-xl bg-primary text-on-primary font-label-lg text-label-lg font-bold shadow-md active:scale-95 transition-transform"
                  >
                    Oturumu Kapat
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* 2x2 Management Modals + Manual Roster */}
      <UserManagementModal
        open={usersModalOpen}
        onClose={() => setUsersModalOpen(false)}
        onUpdated={loadDashboard}
      />
      <CreateRehearsalModal
        open={createRehearsalOpen}
        onClose={() => setCreateRehearsalOpen(false)}
        onCreated={loadDashboard}
      />
      <PublishAnnouncementModal
        open={publishAnnouncementOpen}
        onClose={() => setPublishAnnouncementOpen(false)}
        onCreated={loadDashboard}
      />
      <ReportsModal
        open={reportsModalOpen}
        onClose={() => setReportsModalOpen(false)}
        reports={reports}
      />
      <ManualRosterModal
        open={manualRosterOpen}
        rehearsal={activeRehearsal}
        onClose={() => setManualRosterOpen(false)}
        onUpdated={loadDashboard}
      />
    </div>
  );
};

export default AdminDashboardPage;
