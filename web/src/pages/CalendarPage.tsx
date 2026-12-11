import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import { formatDayNumber, formatMonthUpper, formatTimeRange } from '../lib/stageAssets';
import type { Rehearsal, TheatreEvent } from '../types';
import { CreateRehearsalModal } from './admin/AdminModals';

export interface CalendarPageProps {
  onOpenQrForRehearsal: (rehearsalId: number) => void;
}

type CalendarFilter = 'ALL' | 'MANDATORY' | 'WORKSHOP' | 'EVENT';

type TimelineEntry =
  | { kind: 'rehearsal'; startTime: string; data: Rehearsal }
  | { kind: 'event'; startTime: string; data: TheatreEvent };

const FILTER_CHIPS: Array<{ id: CalendarFilter; label: string; icon: string }> = [
  { id: 'ALL', label: 'Tümü', icon: 'calendar_month' },
  { id: 'MANDATORY', label: 'Zorunlu Provalar', icon: 'verified' },
  { id: 'WORKSHOP', label: 'Atölyeler', icon: 'auto_awesome' },
  { id: 'EVENT', label: 'Sahne Oyunları & Etkinlikler', icon: 'theater_comedy' },
];

const EVENT_TYPE_LABEL: Record<TheatreEvent['eventType'], string> = {
  STAGE_PLAY: 'Sahne Oyunu',
  WORKSHOP: 'Atölye',
  AUDITION: 'Seçme / Audition',
};

const REHEARSAL_STATUS_BADGE: Record<
  Rehearsal['status'],
  { label: string; className: string }
> = {
  ACTIVE: {
    label: 'Aktif Oturum',
    className: 'bg-secondary-container text-on-secondary-fixed',
  },
  SCHEDULED: {
    label: 'Planlı',
    className: 'bg-secondary-fixed text-on-secondary-fixed',
  },
  COMPLETED: {
    label: 'Tamamlandı',
    className: 'bg-surface-container text-on-surface-variant',
  },
};

function getTodayDateString(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;
}

export const CalendarPage: React.FC<CalendarPageProps> = ({ onOpenQrForRehearsal }) => {
  const { user } = useAuth();
  const isAdmin = user?.role === 'ADMIN';

  const [rehearsals, setRehearsals] = useState<Rehearsal[]>([]);
  const [events, setEvents] = useState<TheatreEvent[]>([]);
  const [filter, setFilter] = useState<CalendarFilter>('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [createRehearsalOpen, setCreateRehearsalOpen] = useState(false);
  const [createEventOpen, setCreateEventOpen] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  // Event creation form state
  const [eventTitle, setEventTitle] = useState('');
  const [eventDescription, setEventDescription] = useState('');
  const [eventLocation, setEventLocation] = useState('Ana Sahne (Salon A)');
  const [eventDate, setEventDate] = useState(getTodayDateString);
  const [eventStart, setEventStart] = useState('19:30');
  const [eventEnd, setEventEnd] = useState('21:30');
  const [eventType, setEventType] = useState<TheatreEvent['eventType']>('STAGE_PLAY');
  const [eventSubmitting, setEventSubmitting] = useState(false);
  const [eventError, setEventError] = useState<string | null>(null);

  const loadSchedule = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [rList, eList] = await Promise.all([api.getRehearsals(), api.getEvents()]);
      setRehearsals(rList);
      setEvents(eList);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Takvim verileri yüklenemedi.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSchedule();
  }, [loadSchedule]);

  const timelineItems = useMemo<TimelineEntry[]>(() => {
    const items: TimelineEntry[] = [];

    if (filter === 'ALL' || filter === 'MANDATORY' || filter === 'WORKSHOP') {
      rehearsals.forEach((r) => {
        if (filter === 'MANDATORY' && !r.mandatory) return;
        if (filter === 'WORKSHOP' && r.rehearsalType !== 'WORKSHOP') return;
        items.push({ kind: 'rehearsal', startTime: r.startTime, data: r });
      });
    }

    if (filter === 'ALL' || filter === 'WORKSHOP' || filter === 'EVENT') {
      events.forEach((ev) => {
        if (filter === 'WORKSHOP' && ev.eventType !== 'WORKSHOP') return;
        items.push({ kind: 'event', startTime: ev.startTime, data: ev });
      });
    }

    return items.sort(
      (a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime()
    );
  }, [rehearsals, events, filter]);

  const handleDeleteRehearsal = async (id: number) => {
    setDeletingId(id);
    setError(null);
    try {
      await api.deleteRehearsal(id);
      setRehearsals((prev) => prev.filter((r) => r.id !== id));
      setConfirmDeleteId(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Prova silinemedi.');
    } finally {
      setDeletingId(null);
    }
  };

  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!eventTitle.trim() || !eventLocation.trim()) {
      setEventError('Etkinlik başlığı ve mekan zorunludur.');
      return;
    }
    const startDt = new Date(`${eventDate}T${eventStart}:00`);
    const endDt = new Date(`${eventDate}T${eventEnd}:00`);
    if (Number.isNaN(startDt.getTime()) || Number.isNaN(endDt.getTime()) || endDt <= startDt) {
      setEventError('Geçerli tarih ve bitiş saati seçin.');
      return;
    }

    setEventSubmitting(true);
    setEventError(null);
    try {
      await api.createEvent({
        title: eventTitle.trim(),
        description: eventDescription.trim() || 'Topluluk etkinliği',
        location: eventLocation.trim(),
        startTime: startDt.toISOString(),
        endTime: endDt.toISOString(),
        eventType,
      });
      setEventTitle('');
      setEventDescription('');
      setCreateEventOpen(false);
      loadSchedule();
    } catch (err) {
      setEventError(err instanceof Error ? err.message : 'Etkinlik oluşturulamadı.');
    } finally {
      setEventSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col w-full px-margin-mobile pb-8 space-y-space-md">
      {/* Header Banner */}
      <div className="bg-surface-container rounded-xl p-space-md shadow-sm flex flex-col gap-3">
        <div className="flex items-start justify-between gap-2">
          <div>
            <span className="font-label-sm text-secondary uppercase tracking-widest">
              SAHNE TAKVİMİ
            </span>
            <h2 className="font-headline-lg text-primary leading-tight">
              Provalar &amp; Etkinlikler
            </h2>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-surface-container-highest font-label-sm text-on-surface-variant flex-shrink-0">
            {timelineItems.length} Kayıt
          </span>
        </div>

        {isAdmin && (
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setCreateRehearsalOpen(true)}
              className="h-10 rounded-xl bg-primary-container text-on-primary font-label-md flex items-center justify-center gap-1.5 shadow-sm active:scale-95 transition-transform"
            >
              <span className="material-symbols-outlined text-[18px]">add</span>
              <span>Yeni Prova</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setEventError(null);
                setCreateEventOpen(true);
              }}
              className="h-10 rounded-xl bg-secondary-container text-on-secondary-fixed font-label-md font-bold flex items-center justify-center gap-1.5 shadow-sm active:scale-95 transition-transform"
            >
              <span className="material-symbols-outlined text-[18px]">theater_comedy</span>
              <span>Yeni Etkinlik</span>
            </button>
          </div>
        )}
      </div>

      {/* Filter Chips */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5">
        {FILTER_CHIPS.map((chip) => {
          const active = filter === chip.id;
          return (
            <button
              key={chip.id}
              type="button"
              onClick={() => setFilter(chip.id)}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-full font-label-md whitespace-nowrap transition-all ${
                active
                  ? 'bg-primary-container text-on-primary shadow-sm'
                  : 'bg-surface-container-lowest text-on-surface-variant hover:bg-surface-container'
              }`}
            >
              <span className="material-symbols-outlined text-[16px]">{chip.icon}</span>
              <span>{chip.label}</span>
            </button>
          );
        })}
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-error-container text-on-error-container font-body-sm">
          {error}
        </div>
      )}

      {/* Timeline List */}
      {loading ? (
        <div className="py-12 text-center font-body-md text-on-surface-variant">
          Sahne programı yükleniyor...
        </div>
      ) : timelineItems.length === 0 ? (
        <div className="bg-surface-container-lowest rounded-xl p-space-lg text-center space-y-2 shadow-sm">
          <span className="material-symbols-outlined text-[36px] text-outline">event_busy</span>
          <p className="font-headline-md text-primary">Kayıt Bulunamadı</p>
          <p className="font-body-sm text-on-surface-variant">
            Seçilen filtreye uygun prova veya etkinlik görünmüyor.
          </p>
        </div>
      ) : (
        <div className="space-y-space-sm">
          {timelineItems.map((entry) => {
            if (entry.kind === 'rehearsal') {
              const r = entry.data;
              const statusMeta = REHEARSAL_STATUS_BADGE[r.status] ?? REHEARSAL_STATUS_BADGE.SCHEDULED;
              const isConfirming = confirmDeleteId === r.id;

              return (
                <div
                  key={`rehearsal-${r.id}`}
                  className="bg-surface-container-lowest rounded-xl p-space-md shadow-sm hover:shadow-md transition-shadow"
                >
                  <div className="flex items-start gap-space-md">
                    {/* Date Badge */}
                    <div className="flex flex-col items-center justify-center min-w-[56px] px-2 py-2.5 rounded-xl bg-surface-container text-primary flex-shrink-0">
                      <span className="font-headline-lg font-bold leading-none">
                        {formatDayNumber(r.startTime)}
                      </span>
                      <span className="font-label-sm uppercase tracking-widest text-secondary mt-1">
                        {formatMonthUpper(r.startTime)}
                      </span>
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-label-sm text-secondary uppercase tracking-wider">
                            {r.rehearsalType === 'WORKSHOP' ? 'Atölye' : 'Prova'}
                            {r.actScene ? ` · ${r.actScene}` : ''}
                          </span>
                          {r.mandatory && (
                            <span className="px-2 py-0.5 rounded-full bg-primary-fixed text-on-primary-fixed font-label-sm">
                              Zorunlu
                            </span>
                          )}
                        </div>
                        <span className={`px-2 py-0.5 rounded-full font-label-sm ${statusMeta.className}`}>
                          {statusMeta.label}
                        </span>
                      </div>

                      <h3 className="font-headline-md text-on-surface mt-1 leading-snug">
                        {r.title}
                      </h3>

                      <div className="flex items-center gap-space-sm mt-2 font-body-sm text-on-surface-variant flex-wrap">
                        <span className="flex items-center gap-1">
                          <span className="material-symbols-outlined text-[16px] text-secondary">
                            location_on
                          </span>
                          {r.location}
                        </span>
                        <span className="flex items-center gap-1">
                          <span className="material-symbols-outlined text-[16px] text-secondary">
                            schedule
                          </span>
                          {formatTimeRange(r.startTime, r.endTime)}
                        </span>
                      </div>

                      {r.notes && (
                        <p className="mt-2 p-2.5 rounded-lg bg-surface-container-low font-body-sm text-on-surface-variant">
                          {r.notes}
                        </p>
                      )}

                      <div className="mt-3 flex items-center justify-between gap-2 flex-wrap">
                        <button
                          type="button"
                          onClick={() => onOpenQrForRehearsal(r.id)}
                          className="h-9 px-3.5 rounded-lg bg-primary-container text-on-primary font-label-md flex items-center gap-1.5 shadow-sm active:scale-95 transition-transform"
                        >
                          <span className="material-symbols-outlined text-[18px]">
                            qr_code_scanner
                          </span>
                          <span>QR Yoklama</span>
                        </button>

                        {isAdmin && (
                          <div className="flex items-center gap-1.5">
                            {isConfirming ? (
                              <>
                                <button
                                  type="button"
                                  disabled={deletingId === r.id}
                                  onClick={() => handleDeleteRehearsal(r.id)}
                                  className="h-9 px-3 rounded-lg bg-error text-on-error font-label-sm"
                                >
                                  {deletingId === r.id ? 'Siliniyor...' : 'Silmeyi Onayla'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(null)}
                                  className="h-9 px-2.5 rounded-lg bg-surface-container text-on-surface-variant font-label-sm"
                                >
                                  Vazgeç
                                </button>
                              </>
                            ) : (
                              <button
                                type="button"
                                aria-label="Provayı Sil"
                                onClick={() => setConfirmDeleteId(r.id)}
                                className="w-9 h-9 rounded-lg bg-surface-container-low text-error hover:bg-error-container flex items-center justify-center transition-colors"
                              >
                                <span className="material-symbols-outlined text-[18px]">delete</span>
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            }

            // Theatre Event Card
            const ev = entry.data;
            return (
              <div
                key={`event-${ev.id}`}
                className="bg-surface-container-lowest rounded-xl p-space-md shadow-sm border-l-4 border-secondary-gold"
              >
                <div className="flex items-start gap-space-md">
                  <div className="flex flex-col items-center justify-center min-w-[56px] px-2 py-2.5 rounded-xl bg-secondary-fixed text-on-secondary-fixed flex-shrink-0">
                    <span className="font-headline-lg font-bold leading-none">
                      {formatDayNumber(ev.startTime)}
                    </span>
                    <span className="font-label-sm uppercase tracking-widest mt-1">
                      {formatMonthUpper(ev.startTime)}
                    </span>
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-2.5 py-0.5 rounded-full bg-secondary-container text-on-secondary-fixed font-label-sm">
                        {EVENT_TYPE_LABEL[ev.eventType] || 'Etkinlik'}
                      </span>
                      <span className="font-label-sm text-outline truncate">
                        {ev.createdByName}
                      </span>
                    </div>

                    <h3 className="font-headline-md text-primary mt-1 leading-snug">{ev.title}</h3>

                    <div className="flex items-center gap-space-sm mt-2 font-body-sm text-on-surface-variant flex-wrap">
                      <span className="flex items-center gap-1">
                        <span className="material-symbols-outlined text-[16px] text-secondary">
                          location_on
                        </span>
                        {ev.location}
                      </span>
                      <span className="flex items-center gap-1">
                        <span className="material-symbols-outlined text-[16px] text-secondary">
                          schedule
                        </span>
                        {formatTimeRange(ev.startTime, ev.endTime)}
                      </span>
                    </div>

                    {ev.description && (
                      <p className="mt-2 font-body-sm text-on-surface-variant">{ev.description}</p>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Admin Rehearsal Creation Modal */}
      {isAdmin && (
        <CreateRehearsalModal
          open={createRehearsalOpen}
          onClose={() => setCreateRehearsalOpen(false)}
          onCreated={loadSchedule}
        />
      )}

      {/* Admin Event Creation Modal */}
      {isAdmin && createEventOpen && (
        <div
          className="fixed inset-0 z-50 bg-inverse-surface/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-space-md"
          onClick={(e) => {
            if (e.target === e.currentTarget) setCreateEventOpen(false);
          }}
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full sm:max-w-lg max-h-[90vh] flex flex-col bg-surface rounded-t-3xl sm:rounded-2xl shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-space-md py-3.5 bg-surface-container-low border-b border-outline-variant/40">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-secondary-container text-on-secondary-fixed flex items-center justify-center">
                  <span className="material-symbols-outlined text-[20px]">theater_comedy</span>
                </div>
                <div>
                  <h3 className="font-headline-md text-primary leading-tight">Yeni Etkinlik</h3>
                  <p className="font-body-sm text-on-surface-variant">
                    Sahne oyunu, atölye veya seçme takvimi
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Kapat"
                onClick={() => setCreateEventOpen(false)}
                className="w-9 h-9 rounded-full bg-surface-container flex items-center justify-center text-on-surface-variant"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            <form onSubmit={handleCreateEvent} className="overflow-y-auto p-space-md space-y-3.5">
              {eventError && (
                <div className="p-3 rounded-xl bg-error-container text-on-error-container font-body-sm">
                  {eventError}
                </div>
              )}

              <div>
                <label className="block font-label-md text-on-surface mb-1">Etkinlik Türü</label>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      { value: 'STAGE_PLAY', label: 'Sahne Oyunu' },
                      { value: 'WORKSHOP', label: 'Atölye' },
                      { value: 'AUDITION', label: 'Seçme' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setEventType(opt.value)}
                      className={`py-2 rounded-xl font-label-sm transition-colors ${
                        eventType === opt.value
                          ? 'bg-primary-container text-on-primary shadow-sm'
                          : 'bg-surface-container text-on-surface-variant'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block font-label-md text-on-surface mb-1">
                  Etkinlik Başlığı *
                </label>
                <input
                  type="text"
                  required
                  value={eventTitle}
                  onChange={(e) => setEventTitle(e.target.value)}
                  placeholder="Örn: Bahar Dönemi Prömiyeri"
                  className="w-full h-10 px-3 rounded-xl bg-surface-container-lowest border border-outline-variant/60 text-body-md text-on-surface focus:outline-none focus:border-primary"
                />
              </div>

              <div>
                <label className="block font-label-md text-on-surface mb-1">Mekan *</label>
                <input
                  type="text"
                  required
                  value={eventLocation}
                  onChange={(e) => setEventLocation(e.target.value)}
                  placeholder="İKÇÜ Konferans & Sahne Salonu"
                  className="w-full h-10 px-3 rounded-xl bg-surface-container-lowest border border-outline-variant/60 text-body-md text-on-surface focus:outline-none focus:border-primary"
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block font-label-md text-on-surface mb-1">Tarih</label>
                  <input
                    type="date"
                    required
                    value={eventDate}
                    onChange={(e) => setEventDate(e.target.value)}
                    className="w-full h-10 px-2.5 rounded-xl bg-surface-container-lowest border border-outline-variant/60 text-body-sm text-on-surface focus:outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <label className="block font-label-md text-on-surface mb-1">Başlangıç</label>
                  <input
                    type="time"
                    required
                    value={eventStart}
                    onChange={(e) => setEventStart(e.target.value)}
                    className="w-full h-10 px-2.5 rounded-xl bg-surface-container-lowest border border-outline-variant/60 text-body-sm text-on-surface focus:outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <label className="block font-label-md text-on-surface mb-1">Bitiş</label>
                  <input
                    type="time"
                    required
                    value={eventEnd}
                    onChange={(e) => setEventEnd(e.target.value)}
                    className="w-full h-10 px-2.5 rounded-xl bg-surface-container-lowest border border-outline-variant/60 text-body-sm text-on-surface focus:outline-none focus:border-primary"
                  />
                </div>
              </div>

              <div>
                <label className="block font-label-md text-on-surface mb-1">Açıklama</label>
                <textarea
                  rows={3}
                  value={eventDescription}
                  onChange={(e) => setEventDescription(e.target.value)}
                  placeholder="Seyirci ve ekip için etkinlik detayları..."
                  className="w-full p-3 rounded-xl bg-surface-container-lowest border border-outline-variant/60 text-body-md text-on-surface focus:outline-none focus:border-primary resize-none"
                />
              </div>

              <button
                type="submit"
                disabled={eventSubmitting}
                className="w-full h-11 rounded-xl bg-primary-container text-on-primary font-label-lg font-bold shadow-md disabled:opacity-60"
              >
                {eventSubmitting ? 'Kaydediliyor...' : 'Etkinliği Oluştur'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default CalendarPage;
