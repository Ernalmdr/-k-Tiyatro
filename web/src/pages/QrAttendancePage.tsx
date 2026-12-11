import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import jsQR from 'jsqr';
import { QRCodeSVG } from 'qrcode.react';
import { useAuth } from '../context/AuthContext';
import { ApiError, api } from '../lib/api';
import { formatDayNumber, formatMonthUpper, getInitials } from '../lib/stageAssets';
import type {
  AttendanceRecord,
  AttendanceStatus,
  MyAttendanceStatusResponse,
  QrGenerateResponse,
  Rehearsal,
  ReportsOverview,
} from '../types';

export interface QrAttendancePageProps {
  initialRehearsalId?: number;
  initialMode?: 'member' | 'scanner';
}

interface ScanFeedback {
  type: 'success' | 'conflict' | 'error';
  title: string;
  message: string;
  timestamp?: string;
}

function formatClockTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '--:--';
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

function formatRehearsalBadgeTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Bugün 18:00';
  const now = new Date();
  const isToday =
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate();
  const clock = formatClockTime(iso);
  return isToday
    ? `Bugün ${clock}`
    : `${formatDayNumber(iso)} ${formatMonthUpper(iso)} • ${clock}`;
}

function formatCountdown(seconds: number): string {
  const safe = Math.max(0, seconds);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function getAttendanceBadge(status: AttendanceStatus): {
  label: string;
  className: string;
  icon: string;
} {
  if (status === 'PRESENT') {
    return {
      label: 'Katıldı',
      className: 'bg-[#E6F4EA] text-[#1D603A]',
      icon: 'check',
    };
  }
  if (status === 'EXCUSED') {
    return {
      label: 'Mazeretli',
      className: 'bg-secondary-fixed text-on-secondary-fixed',
      icon: 'event_busy',
    };
  }
  return {
    label: 'Katılmadı',
    className: 'bg-error-container text-on-error-container',
    icon: 'close',
  };
}

export const QrAttendancePage: React.FC<QrAttendancePageProps> = ({
  initialRehearsalId,
  initialMode = 'member',
}) => {
  const { user } = useAuth();
  const isAdmin = user?.role === 'ADMIN';

  const [mode, setMode] = useState<'member' | 'scanner'>(initialMode);
  const [rehearsals, setRehearsals] = useState<Rehearsal[]>([]);
  const [selectedRehearsalId, setSelectedRehearsalId] = useState<number | null>(
    initialRehearsalId ?? null
  );
  const [overview, setOverview] = useState<ReportsOverview | null>(null);
  const [loadingInit, setLoadingInit] = useState<boolean>(true);

  // Member QR State
  const [qrData, setQrData] = useState<QrGenerateResponse | null>(null);
  const [qrLoading, setQrLoading] = useState<boolean>(false);
  const [qrError, setQrError] = useState<string | null>(null);
  const [secondsLeft, setSecondsLeft] = useState<number>(90);
  const [copiedToken, setCopiedToken] = useState<boolean>(false);
  const [myStatus, setMyStatus] = useState<MyAttendanceStatusResponse | null>(null);
  const [quickTestLoading, setQuickTestLoading] = useState<boolean>(false);
  const [memberBanner, setMemberBanner] = useState<ScanFeedback | null>(null);

  // Admin Scanner State
  const [cameraActive, setCameraActive] = useState<boolean>(false);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [manualToken, setManualToken] = useState<string>('');
  const [scanSubmitting, setScanSubmitting] = useState<boolean>(false);
  const [scanFeedback, setScanFeedback] = useState<ScanFeedback | null>(null);
  const [attendanceList, setAttendanceList] = useState<AttendanceRecord[]>([]);
  const [attendanceLoading, setAttendanceLoading] = useState<boolean>(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastScannedRef = useRef<{ token: string; time: number }>({ token: '', time: 0 });
  const refreshingQrRef = useRef<boolean>(false);

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);

  useEffect(() => {
    if (initialRehearsalId !== undefined) {
      setSelectedRehearsalId(initialRehearsalId);
    }
  }, [initialRehearsalId]);

  const loadInitialData = useCallback(async () => {
    setLoadingInit(true);
    try {
      const [rehearsalRows, reportsData] = await Promise.all([
        api.getRehearsals(),
        api.getReportsOverview(),
      ]);
      setRehearsals(rehearsalRows);
      setOverview(reportsData);

      setSelectedRehearsalId((prev) => {
        if (prev && rehearsalRows.some((r) => r.id === prev)) return prev;
        if (initialRehearsalId && rehearsalRows.some((r) => r.id === initialRehearsalId)) {
          return initialRehearsalId;
        }
        const active = rehearsalRows.find((r) => r.status === 'ACTIVE');
        if (active) return active.id;
        const scheduled = rehearsalRows.find((r) => r.status === 'SCHEDULED');
        return scheduled?.id ?? rehearsalRows[0]?.id ?? null;
      });
    } catch (err) {
      setQrError(err instanceof Error ? err.message : 'Prova bilgileri alınamadı.');
    } finally {
      setLoadingInit(false);
    }
  }, [initialRehearsalId]);

  useEffect(() => {
    loadInitialData();
  }, [loadInitialData]);

  const selectedRehearsal = useMemo(
    () => rehearsals.find((r) => r.id === selectedRehearsalId) ?? null,
    [rehearsals, selectedRehearsalId]
  );

  // Generate dynamic HMAC-SHA256 QR token for selected rehearsal
  const fetchQrToken = useCallback(async (rehearsalId: number) => {
    if (refreshingQrRef.current) return;
    refreshingQrRef.current = true;
    setQrLoading(true);
    setQrError(null);
    try {
      const generated = await api.generateQr(rehearsalId);
      setQrData(generated);
      setSecondsLeft(generated.expiresInSeconds || 90);
    } catch (err) {
      setQrError(err instanceof Error ? err.message : 'QR kod oluşturulamadı.');
    } finally {
      setQrLoading(false);
      refreshingQrRef.current = false;
    }
  }, []);

  const fetchMyStatus = useCallback(async (rehearsalId: number) => {
    try {
      const status = await api.getMyAttendanceStatus(rehearsalId);
      setMyStatus(status);
    } catch {
      // Polling failure shouldn't disrupt UI
    }
  }, []);

  const fetchRehearsalAttendance = useCallback(
    async (rehearsalId: number) => {
      if (!isAdmin) return;
      setAttendanceLoading(true);
      try {
        const records = await api.getRehearsalAttendance(rehearsalId);
        setAttendanceList(records);
      } catch {
        setAttendanceList([]);
      } finally {
        setAttendanceLoading(false);
      }
    },
    [isAdmin]
  );

  // When rehearsal changes or mode switches
  useEffect(() => {
    if (!selectedRehearsalId) return;
    if (mode === 'member') {
      fetchQrToken(selectedRehearsalId);
      fetchMyStatus(selectedRehearsalId);
    } else if (isAdmin) {
      fetchRehearsalAttendance(selectedRehearsalId);
    }
  }, [selectedRehearsalId, mode, isAdmin, fetchQrToken, fetchMyStatus, fetchRehearsalAttendance]);

  // Countdown tick & auto-refresh at 0
  useEffect(() => {
    if (mode !== 'member' || !selectedRehearsalId || !qrData) return;

    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          fetchQrToken(selectedRehearsalId);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [mode, selectedRehearsalId, qrData, fetchQrToken]);

  // Poll live verification status every 4 seconds in member mode
  useEffect(() => {
    if (mode !== 'member' || !selectedRehearsalId) return;

    const poller = window.setInterval(() => {
      fetchMyStatus(selectedRehearsalId);
    }, 4000);

    return () => window.clearInterval(poller);
  }, [mode, selectedRehearsalId, fetchMyStatus]);

  const handleCopyToken = async () => {
    if (!qrData?.qrToken) return;
    try {
      await navigator.clipboard.writeText(qrData.qrToken);
      setCopiedToken(true);
      window.setTimeout(() => setCopiedToken(false), 2000);
    } catch {
      // Fallback ignored if clipboard permission unavailable
    }
  };

  // Shared Admin QR submit handler
  const submitScannedToken = useCallback(
    async (tokenValue: string) => {
      if (!selectedRehearsalId || !isAdmin || !tokenValue.trim()) return;
      setScanSubmitting(true);
      setScanFeedback(null);
      try {
        const record = await api.scanQr(tokenValue.trim(), selectedRehearsalId);
        setScanFeedback({
          type: 'success',
          title: `Katılım Onaylandı: ${record.userName}`,
          message: `${record.stageTitle || 'Topluluk Üyesi'} • Yoklama başarıyla işlendi.`,
          timestamp: formatClockTime(record.scannedAt),
        });
        setManualToken('');
        await Promise.all([
          fetchRehearsalAttendance(selectedRehearsalId),
          api.getReportsOverview().then(setOverview).catch(() => undefined),
        ]);
      } catch (err) {
        if (err instanceof ApiError && err.status === 409) {
          setScanFeedback({
            type: 'conflict',
            title: 'Mükerrer Yoklama Reddedildi',
            message: err.message,
          });
        } else {
          setScanFeedback({
            type: 'error',
            title: 'Doğrulama Başarısız',
            message: err instanceof Error ? err.message : 'QR kod doğrulanamadı.',
          });
        }
      } finally {
        setScanSubmitting(false);
      }
    },
    [selectedRehearsalId, isAdmin, fetchRehearsalAttendance]
  );

  const handleQuickAdminSelfTest = async () => {
    if (!qrData?.qrToken || !selectedRehearsalId || !isAdmin) return;
    setQuickTestLoading(true);
    setMemberBanner(null);
    try {
      const record = await api.scanQr(qrData.qrToken, selectedRehearsalId);
      setMyStatus({ attended: true, record });
      setMemberBanner({
        type: 'success',
        title: `Katılım Onaylandı: ${record.userName}`,
        message: 'Hızlı test yoklaması başarıyla kaydedildi.',
        timestamp: formatClockTime(record.scannedAt),
      });
      const updatedReports = await api.getReportsOverview().catch(() => null);
      if (updatedReports) setOverview(updatedReports);
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        setMemberBanner({
          type: 'conflict',
          title: 'Mükerrer Yoklama Reddedildi',
          message: err.message,
        });
        fetchMyStatus(selectedRehearsalId);
      } else {
        setMemberBanner({
          type: 'error',
          title: 'Test Yoklaması Başarısız',
          message: err instanceof Error ? err.message : 'İşlem tamamlanamadı.',
        });
      }
    } finally {
      setQuickTestLoading(false);
    }
  };

  const handleLiveSimulationScan = async () => {
    if (!selectedRehearsalId || !isAdmin) return;
    setScanSubmitting(true);
    setScanFeedback(null);
    try {
      const generated = await api.generateQr(selectedRehearsalId);
      await submitScannedToken(generated.qrToken);
    } catch (err) {
      setScanFeedback({
        type: 'error',
        title: 'Simülasyon Başarısız',
        message: err instanceof Error ? err.message : 'Canlı QR üretilemedi.',
      });
      setScanSubmitting(false);
    }
  };

  // Stop camera helper
  const stopCamera = useCallback(() => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  // Camera + jsQR scan loop
  useEffect(() => {
    if (mode !== 'scanner' || !isAdmin || !cameraActive) {
      stopCamera();
      return;
    }

    let cancelled = false;

    const startCameraAndScan = async () => {
      setCameraError(null);
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraError('Bu tarayıcı kamera erişimini desteklemiyor.');
        setCameraActive(false);
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;

        const video = videoRef.current;
        if (video) {
          video.srcObject = stream;
          await video.play();
        }

        const scanFrame = () => {
          if (cancelled) return;
          const v = videoRef.current;
          const canvas = canvasRef.current;
          if (v && canvas && v.readyState === v.HAVE_ENOUGH_DATA && v.videoWidth > 0) {
            canvas.width = v.videoWidth;
            canvas.height = v.videoHeight;
            const ctx = canvas.getContext('2d', { willReadFrequently: true });
            if (ctx) {
              ctx.drawImage(v, 0, 0, canvas.width, canvas.height);
              const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
              const decoded = jsQR(imageData.data, imageData.width, imageData.height, {
                inversionAttempts: 'dontInvert',
              });
              if (decoded?.data) {
                const now = Date.now();
                const sameRecent =
                  lastScannedRef.current.token === decoded.data &&
                  now - lastScannedRef.current.time < 3000;
                if (!sameRecent) {
                  lastScannedRef.current = { token: decoded.data, time: now };
                  submitScannedToken(decoded.data);
                }
              }
            }
          }
          rafRef.current = window.requestAnimationFrame(scanFrame);
        };

        rafRef.current = window.requestAnimationFrame(scanFrame);
      } catch (err) {
        if (!cancelled) {
          setCameraError(
            err instanceof Error
              ? `Kamera açılamadı: ${err.message}`
              : 'Kamera izni verilmedi veya cihaz bulunamadı.'
          );
          setCameraActive(false);
        }
      }
    };

    startCameraAndScan();

    return () => {
      cancelled = true;
      stopCamera();
    };
  }, [mode, isAdmin, cameraActive, facingMode, stopCamera, submitScannedToken]);

  const memberStats = overview?.memberStats;
  const last30Percent = memberStats?.last30DaysPercent ?? 0;
  const present30 = memberStats?.present30 ?? 0;
  const excusedOrAbsent30 = memberStats?.excusedOrAbsent30 ?? 0;
  const total30 = memberStats?.total30 ?? 0;

  const presentCount = useMemo(
    () => attendanceList.filter((r) => r.status === 'PRESENT').length,
    [attendanceList]
  );
  const totalRoster = selectedRehearsal?.totalRoster ?? Math.max(attendanceList.length, 1);

  return (
    <div className="flex flex-col w-full">
      <div className="px-margin-mobile pt-space-md pb-space-lg flex flex-col gap-space-md">
        {/* Role Mode Toggle Tabs */}
        <div className="w-full bg-surface-container p-1 rounded-xl flex items-center justify-between shadow-sm">
          <button
            type="button"
            onClick={() => {
              setCameraActive(false);
              setMode('member');
            }}
            className={`flex-1 py-2.5 px-3 rounded-lg flex items-center justify-center gap-1.5 transition-all duration-200 ${
              mode === 'member'
                ? 'bg-surface-container-lowest text-primary shadow-sm'
                : 'text-on-surface-variant hover:text-primary'
            }`}
          >
            <span className="material-symbols-outlined text-[18px]">qr_code_2</span>
            <span className="font-label-lg text-label-lg">Katılım Kodum</span>
          </button>

          <button
            type="button"
            onClick={() => setMode('scanner')}
            className={`flex-1 py-2.5 px-3 rounded-lg flex items-center justify-center gap-1.5 transition-all duration-200 ${
              mode === 'scanner'
                ? 'bg-surface-container-lowest text-primary shadow-sm'
                : 'text-on-surface-variant hover:text-primary'
            }`}
          >
            <span className="material-symbols-outlined text-[18px]">document_scanner</span>
            <span className="font-label-lg text-label-lg">Yönetici / QR Tara</span>
          </button>
        </div>

        {/* Active Rehearsal Context Header Card */}
        <div className="bg-surface-container-lowest rounded-xl p-4 shadow-sm flex flex-col gap-2.5 relative overflow-hidden">
          <div className="absolute right-0 top-0 bottom-0 w-1.5 bg-primary-container" />
          {loadingInit && !selectedRehearsal ? (
            <div className="h-16 rounded-lg bg-surface-container-low animate-pulse" />
          ) : selectedRehearsal ? (
            <>
              <div className="flex items-start justify-between gap-space-sm pr-2">
                <div className="flex flex-col gap-1 min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span
                      className={`px-2 py-0.5 rounded-full font-label-sm text-label-sm tracking-wider uppercase ${
                        selectedRehearsal.status === 'ACTIVE'
                          ? 'bg-secondary-fixed text-on-secondary-fixed'
                          : 'bg-surface-container text-on-surface-variant'
                      }`}
                    >
                      {selectedRehearsal.status === 'ACTIVE' ? 'CANLI SEANS' : 'PLANLI PROVA'}
                    </span>
                    <span className="font-body-sm text-body-sm text-on-surface-variant flex items-center gap-0.5">
                      <span className="material-symbols-outlined text-[14px]">schedule</span>
                      {formatRehearsalBadgeTime(selectedRehearsal.startTime)}
                    </span>
                  </div>
                  <h2 className="font-headline-md text-headline-md text-primary font-bold truncate">
                    {selectedRehearsal.title}
                  </h2>
                  <p className="font-body-sm text-body-sm text-on-surface-variant flex items-center gap-1 truncate">
                    <span className="material-symbols-outlined text-[16px] text-secondary flex-shrink-0">
                      theater_comedy
                    </span>
                    <span className="truncate">
                      {selectedRehearsal.location}
                      {selectedRehearsal.actScene ? ` • ${selectedRehearsal.actScene}` : ''}
                    </span>
                  </p>
                </div>
              </div>

              {rehearsals.length > 1 && (
                <div className="pt-1 pr-2 flex items-center gap-2">
                  <span className="font-label-sm text-[10px] uppercase text-secondary flex-shrink-0">
                    Prova Seç:
                  </span>
                  <select
                    aria-label="Aktif Prova Seçimi"
                    value={selectedRehearsal.id}
                    onChange={(e) => setSelectedRehearsalId(Number(e.target.value))}
                    className="flex-1 min-w-0 text-body-sm font-medium bg-surface-container-low text-on-surface rounded-lg px-2.5 py-1.5 border border-outline-variant/50 focus:outline-none focus:border-primary"
                  >
                    {rehearsals.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.status === 'ACTIVE' ? '● ' : ''}
                        {r.title} ({formatDayNumber(r.startTime)} {formatMonthUpper(r.startTime)})
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </>
          ) : (
            <p className="font-body-sm text-body-sm text-on-surface-variant">
              Aktif veya planlı prova bulunamadı.
            </p>
          )}
        </div>

        {/* VIEW 1: MEMBER QR GENERATOR & DETAILS */}
        {mode === 'member' && (
          <div className="flex flex-col gap-space-md">
            {/* Main QR Showcase Box */}
            <div className="bg-surface-container-lowest rounded-xl p-6 shadow-md flex flex-col items-center text-center relative overflow-hidden">
              <div className="absolute -top-16 left-1/2 -translate-x-1/2 w-48 h-48 bg-primary/5 rounded-full blur-2xl pointer-events-none" />

              <div className="flex items-center gap-1.5 text-primary mb-3">
                <span className="material-symbols-outlined text-[20px] text-secondary">
                  verified_user
                </span>
                <span className="font-label-md text-label-md uppercase tracking-wider text-primary">
                  Dinamik Prova Katılım Kodu
                </span>
              </div>

              {/* Theatrical High-Contrast QR Code Container */}
              <div className="relative p-4 rounded-xl bg-surface-container-low shadow-sm flex items-center justify-center my-1">
                <div className="absolute top-2 left-2 w-3 h-3 border-t-2 border-l-2 border-primary-container rounded-tl-sm pointer-events-none" />
                <div className="absolute top-2 right-2 w-3 h-3 border-t-2 border-r-2 border-primary-container rounded-tr-sm pointer-events-none" />
                <div className="absolute bottom-2 left-2 w-3 h-3 border-b-2 border-l-2 border-primary-container rounded-bl-sm pointer-events-none" />
                <div className="absolute bottom-2 right-2 w-3 h-3 border-b-2 border-r-2 border-primary-container rounded-br-sm pointer-events-none" />

                {qrLoading && !qrData ? (
                  <div className="w-[196px] h-[196px] rounded-lg bg-surface-container animate-pulse flex items-center justify-center">
                    <span className="font-label-sm text-on-surface-variant">Üretiliyor...</span>
                  </div>
                ) : qrData ? (
                  <div className="relative flex items-center justify-center">
                    <QRCodeSVG
                      value={qrData.qrToken}
                      size={196}
                      bgColor="#fdf9f3"
                      fgColor="#430007"
                      level="H"
                      includeMargin={false}
                    />
                    <div
                      aria-hidden="true"
                      className="w-9 h-9 rounded-lg bg-primary-container border-2 border-surface flex items-center justify-center absolute shadow-sm"
                    >
                      <svg className="w-6 h-6" viewBox="0 0 28 28" fill="none">
                        <circle cx="9.5" cy="11" r="2.2" fill="#fece57" />
                        <circle cx="18.5" cy="11" r="2.2" fill="#fece57" />
                        <path
                          d="M8.5 17.5 Q14 21.5 19.5 17.5"
                          stroke="#fece57"
                          strokeWidth="2"
                          strokeLinecap="round"
                        />
                      </svg>
                    </div>
                  </div>
                ) : (
                  <div className="w-[196px] h-[196px] rounded-lg bg-surface-container flex flex-col items-center justify-center p-4 gap-2">
                    <span className="material-symbols-outlined text-error text-[28px]">
                      qr_code_2
                    </span>
                    <span className="font-body-sm text-on-surface-variant">
                      {qrError || 'QR kodu üretilemedi.'}
                    </span>
                  </div>
                )}
              </div>

              {/* Dynamic Countdown Indicator Pill */}
              <div className="mt-4 inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-secondary-fixed text-on-secondary-fixed shadow-sm">
                <span className="material-symbols-outlined text-[16px] text-secondary animate-pulse">
                  timer
                </span>
                <span className="font-label-lg text-label-lg font-bold tracking-wider tabular-nums">
                  {formatCountdown(secondsLeft)}
                </span>
                <span className="text-[10px] uppercase text-on-secondary-fixed opacity-75 font-semibold">
                  KALAN SÜRE
                </span>
              </div>

              <p className="font-body-sm text-body-sm text-on-surface-variant max-w-[280px] mt-3">
                Provaya katılımınızı anında kaydetmek için bu kodu yetkili prova yönetmenine
                okutunuz.
              </p>

              {/* Fresh Code Generation & Copy Token Trigger */}
              <div className="mt-3 flex items-center justify-center gap-4 flex-wrap">
                <button
                  type="button"
                  disabled={!selectedRehearsalId || qrLoading}
                  onClick={() => selectedRehearsalId && fetchQrToken(selectedRehearsalId)}
                  className="text-primary flex items-center gap-1 font-label-md text-label-md hover:underline active:scale-95 transition-transform disabled:opacity-50"
                >
                  <span className="material-symbols-outlined text-[16px]">refresh</span>
                  <span>Kodu Şimdi Yenile</span>
                </button>

                {qrData?.qrToken && (
                  <button
                    type="button"
                    onClick={handleCopyToken}
                    className="text-on-surface-variant hover:text-primary flex items-center gap-1 font-label-md text-label-md px-2.5 py-1 rounded-lg bg-surface-container-low active:scale-95 transition-all"
                  >
                    <span className="material-symbols-outlined text-[15px]">
                      {copiedToken ? 'check' : 'content_copy'}
                    </span>
                    <span>{copiedToken ? 'Kopyalandı!' : 'Token Kopyala'}</span>
                  </button>
                )}
              </div>
            </div>

            {memberBanner && (
              <div
                className={`rounded-xl p-3.5 shadow-sm flex items-start gap-2.5 ${
                  memberBanner.type === 'success'
                    ? 'bg-[#E6F4EA] text-[#1D603A]'
                    : 'bg-error-container text-on-error-container'
                }`}
              >
                <span className="material-symbols-outlined text-[20px] flex-shrink-0">
                  {memberBanner.type === 'success' ? 'done_all' : 'warning'}
                </span>
                <div className="flex flex-col text-left">
                  <span className="font-label-md text-label-md font-bold">
                    {memberBanner.title}
                  </span>
                  <span className="font-body-sm text-body-sm">{memberBanner.message}</span>
                </div>
              </div>
            )}

            {/* Live Verification Status Card */}
            {myStatus?.attended && myStatus.record ? (
              <div className="bg-[#E6F4EA] rounded-xl p-4 shadow-sm flex items-center justify-between gap-3 transition-all duration-300">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-full bg-[#1D603A] text-on-primary flex items-center justify-center shadow-sm flex-shrink-0">
                    <span className="material-symbols-outlined text-[24px]">done_all</span>
                  </div>
                  <div className="flex flex-col min-w-0">
                    <span className="font-label-md text-label-md text-[#1D603A] uppercase tracking-wide font-bold">
                      Kayıt Başarılı!
                    </span>
                    <span className="font-headline-md text-headline-md text-[#1D603A] leading-tight font-bold truncate">
                      Prova Katılımı Onaylandı
                    </span>
                  </div>
                </div>
                <span className="font-label-sm text-label-sm text-[#1D603A] bg-white/70 px-2.5 py-1 rounded-full font-bold flex-shrink-0">
                  {formatClockTime(myStatus.record.scannedAt)}
                </span>
              </div>
            ) : (
              <div className="bg-surface-container-lowest rounded-xl p-4 shadow-sm flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-full bg-surface-container flex items-center justify-center text-[#1D603A] flex-shrink-0">
                    <span className="material-symbols-outlined text-[24px]">task_alt</span>
                  </div>
                  <div className="flex flex-col min-w-0">
                    <span className="font-label-md text-label-md text-[#1D603A] uppercase tracking-wide">
                      Katılım Durumu
                    </span>
                    <span className="font-headline-md text-headline-md text-on-surface leading-tight font-semibold truncate">
                      Beklemede / Hazır
                    </span>
                  </div>
                </div>

                {isAdmin && qrData && (
                  <button
                    type="button"
                    disabled={quickTestLoading}
                    onClick={handleQuickAdminSelfTest}
                    className="px-3 py-1.5 rounded-lg bg-primary-container text-on-primary font-label-md text-label-md hover:opacity-90 active:scale-95 transition-all shadow-sm flex-shrink-0 disabled:opacity-60"
                  >
                    {quickTestLoading ? 'İşleniyor...' : 'Hızlı Test Yokla'}
                  </button>
                )}
              </div>
            )}

            {/* Son 30 Günlük Devamlılık Card */}
            <div className="bg-surface-container-lowest rounded-xl p-4 shadow-sm flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[20px] text-secondary">
                    analytics
                  </span>
                  <h3 className="font-headline-md text-headline-md text-primary font-semibold">
                    Son 30 Günlük Devamlılık
                  </h3>
                </div>
                <span className="font-label-lg text-label-lg text-secondary font-bold">
                  %{last30Percent}
                </span>
              </div>

              <div className="w-full bg-surface-container rounded-full h-2.5 overflow-hidden">
                <div
                  className="bg-secondary h-full rounded-full transition-all duration-500"
                  style={{ width: `${Math.min(100, Math.max(0, last30Percent))}%` }}
                />
              </div>

              <div className="flex items-center justify-between font-body-sm text-body-sm text-on-surface-variant pt-1 gap-2 flex-wrap">
                <span className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-secondary" />
                  {present30} Tam Katılım
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-surface-dim" />
                  {excusedOrAbsent30} Mazeretli / Yok
                </span>
                <span className="font-medium text-on-surface">Toplam {total30} Prova</span>
              </div>
            </div>
          </div>
        )}

        {/* VIEW 2: ADMIN SCANNER */}
        {mode === 'scanner' && (
          <div className="flex flex-col gap-space-md">
            {/* Stage-Black Camera Viewfinder */}
            <div className="w-full h-72 rounded-xl bg-inverse-surface relative overflow-hidden flex flex-col items-center justify-center p-4 shadow-md">
              {cameraActive && isAdmin && (
                <video
                  ref={videoRef}
                  playsInline
                  muted
                  className="absolute inset-0 w-full h-full object-cover"
                />
              )}
              <canvas ref={canvasRef} className="hidden" />

              <div className="absolute inset-0 bg-gradient-to-b from-primary/30 via-transparent to-inverse-surface/90 pointer-events-none" />

              {/* Gold Scanning Reticle Box */}
              <div className="relative w-44 h-44 rounded-lg flex items-center justify-center z-10 pointer-events-none">
                <div className="absolute top-0 left-0 w-6 h-6 border-t-4 border-l-4 border-secondary-fixed rounded-tl-md" />
                <div className="absolute top-0 right-0 w-6 h-6 border-t-4 border-r-4 border-secondary-fixed rounded-tr-md" />
                <div className="absolute bottom-0 left-0 w-6 h-6 border-b-4 border-l-4 border-secondary-fixed rounded-bl-md" />
                <div className="absolute bottom-0 right-0 w-6 h-6 border-b-4 border-r-4 border-secondary-fixed rounded-br-md" />

                <div className="absolute inset-x-2 top-1/2 -translate-y-1/2 h-0.5 bg-secondary-fixed shadow-[0_0_12px_#fece57] animate-pulse opacity-90" />

                {!cameraActive && (
                  <div className="flex flex-col items-center gap-1 text-inverse-on-surface/80 text-center px-2">
                    <span className="material-symbols-outlined text-[32px] text-secondary-fixed opacity-90">
                      {isAdmin ? 'center_focus_strong' : 'lock'}
                    </span>
                    <span className="font-label-sm text-label-sm uppercase tracking-widest text-secondary-fixed">
                      {isAdmin ? 'Kodu Çerçeveye Hizalayın' : 'Yetkili Erişimi Gerekli'}
                    </span>
                  </div>
                )}
              </div>

              {/* Camera Controls Overlay */}
              <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between z-10 gap-2">
                {isAdmin ? (
                  <>
                    <button
                      type="button"
                      onClick={() => setCameraActive((prev) => !prev)}
                      className="px-3 py-1.5 rounded-full bg-primary-container text-on-primary font-label-sm text-label-sm flex items-center gap-1.5 shadow-md hover:opacity-95 active:scale-95 transition-all"
                    >
                      <span className="material-symbols-outlined text-[16px]">
                        {cameraActive ? 'videocam_off' : 'photo_camera'}
                      </span>
                      <span>{cameraActive ? 'Kamerayı Durdur' : 'Kamerayı Başlat'}</span>
                    </button>

                    <span className="font-label-sm text-[10px] text-inverse-on-surface/85 bg-inverse-surface/70 px-2.5 py-1 rounded-full hidden sm:inline-block">
                      {cameraActive ? 'Otomatik Doğrulama Açık' : 'Hazır'}
                    </span>

                    <button
                      type="button"
                      aria-label="Kamerayı Çevir"
                      onClick={() =>
                        setFacingMode((prev) => (prev === 'environment' ? 'user' : 'environment'))
                      }
                      className="w-9 h-9 rounded-full bg-surface-container-highest/20 backdrop-blur-md text-inverse-on-surface flex items-center justify-center hover:bg-surface-container-highest/40 active:scale-95 transition-all"
                    >
                      <span className="material-symbols-outlined text-[18px]">flip_camera_ios</span>
                    </button>
                  </>
                ) : (
                  <div className="w-full flex justify-center">
                    <span className="font-label-sm text-label-sm text-secondary-fixed bg-inverse-surface/80 px-3 py-1 rounded-full">
                      Yönetici (Admin) Yetkisi Gerekir
                    </span>
                  </div>
                )}
              </div>
            </div>

            {cameraError && (
              <div className="rounded-xl p-3 bg-error-container text-on-error-container font-body-sm text-body-sm flex items-center gap-2">
                <span className="material-symbols-outlined text-[18px]">videocam_off</span>
                <span>{cameraError}</span>
              </div>
            )}

            {!isAdmin ? (
              /* Dignified Theatrical Lock Banner for Non-Admins */
              <div className="bg-surface-container-lowest rounded-xl p-5 shadow-sm border border-outline-variant/40 flex items-start gap-3.5">
                <div className="w-11 h-11 rounded-xl bg-primary-fixed text-primary flex items-center justify-center flex-shrink-0">
                  <span className="material-symbols-outlined text-[24px]">
                    admin_panel_settings
                  </span>
                </div>
                <div className="flex flex-col gap-1">
                  <h3 className="font-headline-md text-headline-md text-primary font-bold">
                    Yönetici Doğrulama Alanı
                  </h3>
                  <p className="font-body-sm text-body-sm text-on-surface-variant leading-relaxed">
                    Kamera ile yoklama okutma ve prova katılım listesini onaylama işlemleri
                    yalnızca <strong className="text-primary">Yönetici (Admin)</strong> yetkisine
                    sahip prova sorumluları tarafından yapılabilir. Katılım kodunuz için{' '}
                    <button
                      type="button"
                      onClick={() => setMode('member')}
                      className="text-primary font-semibold underline"
                    >
                      Katılım Kodum
                    </button>{' '}
                    sekmesine dönebilirsiniz.
                  </p>
                </div>
              </div>
            ) : (
              <>
                {/* Desktop / Single-Device Scan Panel */}
                <div className="bg-surface-container-lowest rounded-xl p-4 shadow-sm flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="material-symbols-outlined text-secondary text-[20px]">
                        qr_code_scanner
                      </span>
                      <h3 className="font-headline-md text-headline-md text-primary font-bold">
                        Manuel / Masaüstü QR Tarama
                      </h3>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      value={manualToken}
                      onChange={(e) => setManualToken(e.target.value)}
                      placeholder="Üye QR token metnini buraya yapıştırın..."
                      className="flex-1 rounded-lg bg-surface-container-low border border-outline-variant/60 px-3 py-2.5 font-body-sm text-body-sm text-on-surface placeholder:text-outline focus:outline-none focus:border-primary"
                    />
                    <button
                      type="button"
                      disabled={!selectedRehearsalId || !manualToken.trim() || scanSubmitting}
                      onClick={() => submitScannedToken(manualToken)}
                      className="px-4 py-2.5 rounded-lg bg-primary-container text-on-primary font-label-lg text-label-lg flex items-center justify-center gap-2 shadow-sm hover:opacity-95 active:scale-[0.99] transition-all disabled:opacity-50"
                    >
                      <span className="material-symbols-outlined text-[18px]">qr_code_scanner</span>
                      <span>Barkodu Tara &amp; Kaydet</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    disabled={!selectedRehearsalId || scanSubmitting}
                    onClick={handleLiveSimulationScan}
                    className="w-full py-2.5 px-3 rounded-lg bg-secondary-fixed text-on-secondary-fixed font-label-md text-label-md flex items-center justify-center gap-2 hover:bg-secondary-container transition-colors active:scale-[0.99] disabled:opacity-50"
                  >
                    <span className="material-symbols-outlined text-[18px]">bolt</span>
                    <span>Canlı QR Simülasyonu (Aktif Kod Okut)</span>
                  </button>
                </div>

                {/* Real-Time Toast / Banner Feedback */}
                {scanFeedback && (
                  <div
                    className={`rounded-xl p-4 shadow-sm flex items-start justify-between gap-3 transition-all ${
                      scanFeedback.type === 'success'
                        ? 'bg-[#E6F4EA] text-[#1D603A]'
                        : 'bg-error-container text-on-error-container'
                    }`}
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <div
                        className={`w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 ${
                          scanFeedback.type === 'success'
                            ? 'bg-[#1D603A] text-on-primary'
                            : 'bg-error text-on-error'
                        }`}
                      >
                        <span className="material-symbols-outlined text-[20px]">
                          {scanFeedback.type === 'success' ? 'done_all' : 'gpp_bad'}
                        </span>
                      </div>
                      <div className="flex flex-col min-w-0">
                        <span className="font-label-lg text-label-lg font-bold">
                          {scanFeedback.title}
                        </span>
                        <span className="font-body-sm text-body-sm">{scanFeedback.message}</span>
                      </div>
                    </div>
                    {scanFeedback.timestamp && (
                      <span className="font-label-sm text-label-sm bg-white/75 text-[#1D603A] px-2.5 py-1 rounded-full font-bold flex-shrink-0">
                        {scanFeedback.timestamp}
                      </span>
                    )}
                  </div>
                )}

                {/* Son Okutulan Oyuncular Card */}
                <div className="bg-surface-container-lowest rounded-xl p-4 shadow-sm flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="material-symbols-outlined text-primary text-[20px]">
                        how_to_reg
                      </span>
                      <h3 className="font-headline-md text-headline-md text-primary font-bold">
                        Son Okutulan Oyuncular
                      </h3>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full bg-surface-container text-on-surface font-label-sm text-label-sm font-semibold">
                      {presentCount}/{totalRoster} Kişi
                    </span>
                  </div>

                  {attendanceLoading ? (
                    <div className="flex flex-col gap-2">
                      {[0, 1, 2].map((i) => (
                        <div
                          key={i}
                          className="h-14 rounded-lg bg-surface-container-low animate-pulse"
                        />
                      ))}
                    </div>
                  ) : attendanceList.length === 0 ? (
                    <div className="p-4 rounded-lg bg-surface-container-low text-center font-body-sm text-on-surface-variant">
                      Bu prova için henüz yoklama kaydı bulunmuyor.
                    </div>
                  ) : (
                    <div className="flex flex-col gap-2">
                      {attendanceList.map((rec, idx) => {
                        const badge = getAttendanceBadge(rec.status);
                        const avatarColor =
                          idx % 3 === 0
                            ? 'bg-primary-container text-on-primary'
                            : idx % 3 === 1
                            ? 'bg-secondary text-on-secondary'
                            : 'bg-surface-variant text-on-surface-variant';

                        return (
                          <div
                            key={rec.id}
                            className="flex items-center justify-between p-2.5 rounded-lg bg-surface-container-low gap-2"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div
                                className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs flex-shrink-0 ${avatarColor}`}
                              >
                                {getInitials(rec.userName)}
                              </div>
                              <div className="flex flex-col min-w-0">
                                <span className="font-label-lg text-label-lg text-on-surface truncate">
                                  {rec.userName}
                                </span>
                                <span className="font-body-sm text-body-sm text-on-surface-variant truncate">
                                  {rec.stageTitle || rec.teamUnit || 'Topluluk Üyesi'} •{' '}
                                  {formatClockTime(rec.scannedAt)}
                                </span>
                              </div>
                            </div>

                            <span
                              className={`px-2 py-1 rounded-md font-label-sm text-label-sm font-bold flex items-center gap-1 flex-shrink-0 ${badge.className}`}
                            >
                              <span className="material-symbols-outlined text-[14px]">
                                {badge.icon}
                              </span>
                              {badge.label}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        )}

        {/* Theatrical Backstage Script Quote Card */}
        <div className="bg-surface-container-low rounded-xl p-3.5 flex items-center gap-3">
          <span className="material-symbols-outlined text-secondary text-[24px] flex-shrink-0">
            format_quote
          </span>
          <p className="font-headline-md italic text-body-sm text-on-surface-variant">
            &ldquo;Tiyatro, insanın insanla insan içinde insanca konuşmasıdır.&rdquo; —{' '}
            <span className="font-semibold text-primary not-italic">İKÇÜ Sahne Sanatları</span>
          </p>
        </div>
      </div>
    </div>
  );
};

export default QrAttendancePage;
