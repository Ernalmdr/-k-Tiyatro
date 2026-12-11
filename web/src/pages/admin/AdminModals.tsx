import React, { useEffect, useMemo, useState } from 'react';
import { api } from '../../lib/api';
import {
  formatDayNumber,
  formatMonthUpper,
  formatTimeRange,
  getInitials,
} from '../../lib/stageAssets';
import type {
  Announcement,
  AttendanceRecord,
  AttendanceStatus,
  Rehearsal,
  ReportsOverview,
  User,
  UserRole,
} from '../../types';

const TEAM_UNITS = ['Oyuncu', 'Reji Masası', 'Işık & Ses', 'Dekor & Teknik'] as const;

interface ModalShellProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  icon: string;
  children: React.ReactNode;
}

const ModalShell: React.FC<ModalShellProps> = ({
  open,
  onClose,
  title,
  subtitle,
  icon,
  children,
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-inverse-surface/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-space-md"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full sm:max-w-lg max-h-[90vh] flex flex-col bg-surface rounded-t-3xl sm:rounded-2xl shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-space-md py-3.5 bg-surface-container-low border-b border-outline-variant/40">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-primary-container text-secondary-fixed flex items-center justify-center flex-shrink-0">
              <span className="material-symbols-outlined text-[20px]">{icon}</span>
            </div>
            <div className="min-w-0">
              <h3 className="font-headline-md text-headline-md text-primary truncate leading-tight">
                {title}
              </h3>
              {subtitle && (
                <p className="font-body-sm text-body-sm text-on-surface-variant truncate">
                  {subtitle}
                </p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Kapat"
            className="w-9 h-9 rounded-full bg-surface-container flex items-center justify-center text-on-surface-variant hover:text-primary transition-colors flex-shrink-0"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>
        <div className="overflow-y-auto p-space-md space-y-space-md">{children}</div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 1. UserManagementModal                                                     */
/* -------------------------------------------------------------------------- */

export interface UserManagementModalProps {
  open: boolean;
  onClose: () => void;
  onUpdated?: () => void;
}

export const UserManagementModal: React.FC<UserManagementModalProps> = ({
  open,
  onClose,
  onUpdated,
}) => {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [teamFilter, setTeamFilter] = useState<string>('ALL');
  const [savingId, setSavingId] = useState<number | null>(null);
  const [stageEdits, setStageEdits] = useState<Record<number, string>>({});
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    setFeedbackMsg(null);
    api
      .getUsers()
      .then((list) => {
        if (cancelled) return;
        setUsers(list);
        const titles: Record<number, string> = {};
        list.forEach((u) => {
          titles[u.id] = u.stageTitle || '';
        });
        setStageEdits(titles);
      })
      .catch((err: Error) => {
        if (!cancelled) setError(err.message || 'Üyeler yüklenemedi.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open]);

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      const matchesTeam = teamFilter === 'ALL' || u.teamUnit === teamFilter;
      if (!matchesTeam) return false;
      if (!q) return true;
      return (
        u.fullName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        (u.stageTitle || '').toLowerCase().includes(q) ||
        (u.studentNumber || '').toLowerCase().includes(q)
      );
    });
  }, [users, search, teamFilter]);

  const handleUpdateUser = async (
    userId: number,
    patch: Partial<{ role: UserRole; stageTitle: string; teamUnit: string; active: boolean }>
  ) => {
    setSavingId(userId);
    setError(null);
    setFeedbackMsg(null);
    try {
      const updated = await api.updateUser(userId, patch);
      setUsers((prev) => prev.map((u) => (u.id === userId ? updated : u)));
      setStageEdits((prev) => ({ ...prev, [userId]: updated.stageTitle || '' }));
      setFeedbackMsg(`${updated.fullName} güncellendi.`);
      onUpdated?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Güncelleme başarısız oldu.');
    } finally {
      setSavingId(null);
    }
  };

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      title="Kullanıcı Yönetimi"
      subtitle="Kadro rolleri, sahne unvanları ve ekip birimleri"
      icon="group"
    >
      {/* Search + Team Unit Filter */}
      <div className="space-y-2.5">
        <div className="relative">
          <span className="material-symbols-outlined text-[18px] text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2">
            search
          </span>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="İsim, e-posta veya unvan ara..."
            className="w-full h-10 pl-9 pr-3 rounded-xl bg-surface-container-lowest border border-outline-variant/60 text-body-sm text-on-surface placeholder:text-outline focus:outline-none focus:border-primary"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
          {['ALL', ...TEAM_UNITS].map((unit) => {
            const active = teamFilter === unit;
            return (
              <button
                key={unit}
                type="button"
                onClick={() => setTeamFilter(unit)}
                className={`px-3 py-1.5 rounded-full font-label-sm whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-primary-container text-on-primary'
                    : 'bg-surface-container text-on-surface-variant hover:bg-surface-container-high'
                }`}
              >
                {unit === 'ALL' ? 'Tüm Ekipler' : unit}
              </button>
            );
          })}
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-error-container text-on-error-container font-body-sm">
          {error}
        </div>
      )}
      {feedbackMsg && (
        <div className="p-2.5 rounded-xl bg-secondary-fixed text-on-secondary-fixed font-label-md flex items-center gap-1.5">
          <span className="material-symbols-outlined text-[16px]">check_circle</span>
          <span>{feedbackMsg}</span>
        </div>
      )}

      {loading ? (
        <div className="py-10 text-center font-body-sm text-on-surface-variant">
          Üyeler yükleniyor...
        </div>
      ) : filteredUsers.length === 0 ? (
        <div className="py-10 text-center font-body-sm text-on-surface-variant">
          Eşleşen üye bulunamadı.
        </div>
      ) : (
        <div className="space-y-3">
          {filteredUsers.map((member) => {
            const isSaving = savingId === member.id;
            const stageValue = stageEdits[member.id] ?? member.stageTitle ?? '';
            const stageChanged = stageValue.trim() !== (member.stageTitle || '').trim();

            return (
              <div
                key={member.id}
                className={`p-3.5 rounded-xl bg-surface-container-lowest border transition-opacity ${
                  member.active ? 'border-outline-variant/40' : 'border-error/30 opacity-75'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-10 h-10 rounded-full bg-primary-container text-secondary-fixed font-label-lg flex items-center justify-center flex-shrink-0">
                      {getInitials(member.fullName)}
                    </div>
                    <div className="min-w-0">
                      <p className="font-label-lg text-on-surface truncate">{member.fullName}</p>
                      <p className="font-body-sm text-on-surface-variant truncate">{member.email}</p>
                    </div>
                  </div>

                  {/* Active Toggle */}
                  <button
                    type="button"
                    disabled={isSaving}
                    onClick={() => handleUpdateUser(member.id, { active: !member.active })}
                    className={`px-2.5 py-1 rounded-full font-label-sm flex items-center gap-1 transition-colors flex-shrink-0 ${
                      member.active
                        ? 'bg-secondary-fixed text-on-secondary-fixed'
                        : 'bg-error-container text-on-error-container'
                    }`}
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-current" />
                    <span>{member.active ? 'Aktif' : 'Pasif'}</span>
                  </button>
                </div>

                {/* Controls Grid */}
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-label-sm text-on-surface-variant uppercase mb-1">
                      Yetki Rolü
                    </label>
                    <select
                      disabled={isSaving}
                      value={member.role}
                      onChange={(e) =>
                        handleUpdateUser(member.id, { role: e.target.value as UserRole })
                      }
                      className="w-full h-9 px-2.5 rounded-lg bg-surface-container-low border border-outline-variant/50 text-body-sm text-on-surface focus:outline-none focus:border-primary"
                    >
                      <option value="MEMBER">Üye (MEMBER)</option>
                      <option value="ADMIN">Yönetici (ADMIN)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-label-sm text-on-surface-variant uppercase mb-1">
                      Ekip Birimi
                    </label>
                    <select
                      disabled={isSaving}
                      value={member.teamUnit || 'Oyuncu'}
                      onChange={(e) => handleUpdateUser(member.id, { teamUnit: e.target.value })}
                      className="w-full h-9 px-2.5 rounded-lg bg-surface-container-low border border-outline-variant/50 text-body-sm text-on-surface focus:outline-none focus:border-primary"
                    >
                      {TEAM_UNITS.map((unit) => (
                        <option key={unit} value={unit}>
                          {unit}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Stage Title Inline Editor */}
                <div className="mt-2.5 flex items-end gap-2">
                  <div className="flex-1">
                    <label className="block font-label-sm text-on-surface-variant uppercase mb-1">
                      Sahne Unvanı
                    </label>
                    <input
                      type="text"
                      disabled={isSaving}
                      value={stageValue}
                      onChange={(e) =>
                        setStageEdits((prev) => ({ ...prev, [member.id]: e.target.value }))
                      }
                      placeholder="Örn: Başrol Oyuncusu, Işık Şefi"
                      className="w-full h-9 px-2.5 rounded-lg bg-surface-container-low border border-outline-variant/50 text-body-sm text-on-surface focus:outline-none focus:border-primary"
                    />
                  </div>
                  <button
                    type="button"
                    disabled={isSaving || !stageChanged}
                    onClick={() =>
                      handleUpdateUser(member.id, { stageTitle: stageValue.trim() || 'Oyuncu' })
                    }
                    className="h-9 px-3 rounded-lg bg-primary text-on-primary font-label-md disabled:opacity-40 transition-opacity flex-shrink-0"
                  >
                    {isSaving ? '...' : 'Kaydet'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </ModalShell>
  );
};

/* -------------------------------------------------------------------------- */
/* 2. CreateRehearsalModal                                                    */
/* -------------------------------------------------------------------------- */

export interface CreateRehearsalModalProps {
  open: boolean;
  onClose: () => void;
  onCreated: () => void;
}

function getTodayDateInput(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export const CreateRehearsalModal: React.FC<CreateRehearsalModalProps> = ({
  open,
  onClose,
  onCreated,
}) => {
  const [title, setTitle] = useState('');
  const [actScene, setActScene] = useState('');
  const [location, setLocation] = useState('Ana Sahne (Salon A)');
  const [date, setDate] = useState(getTodayDateInput);
  const [startClock, setStartClock] = useState('18:30');
  const [endClock, setEndClock] = useState('21:00');
  const [mandatory, setMandatory] = useState(true);
  const [rehearsalType, setRehearsalType] = useState<'REHEARSAL' | 'WORKSHOP'>('REHEARSAL');
  const [status, setStatus] = useState<'ACTIVE' | 'SCHEDULED'>('SCHEDULED');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setError(null);
    }
  }, [open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !location.trim()) {
      setError('Lütfen prova başlığı ve mekan bilgisi girin.');
      return;
    }
    const startDt = new Date(`${date}T${startClock}:00`);
    const endDt = new Date(`${date}T${endClock}:00`);
    if (Number.isNaN(startDt.getTime()) || Number.isNaN(endDt.getTime())) {
      setError('Geçerli tarih ve saat seçin.');
      return;
    }
    if (endDt <= startDt) {
      setError('Bitiş saati başlangıç saatinden sonra olmalıdır.');
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      await api.createRehearsal({
        title: title.trim(),
        actScene: actScene.trim() || undefined,
        location: location.trim(),
        startTime: startDt.toISOString(),
        endTime: endDt.toISOString(),
        mandatory,
        rehearsalType,
        status,
        notes: notes.trim() || undefined,
      });
      setTitle('');
      setActScene('');
      setNotes('');
      onCreated();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Prova oluşturulamadı.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      title="Prova Oluştur"
      subtitle="Tarih, salon, perde & sahne planlaması"
      icon="event_note"
    >
      <form onSubmit={handleSubmit} className="space-y-3.5">
        {error && (
          <div className="p-3 rounded-xl bg-error-container text-on-error-container font-body-sm">
            {error}
          </div>
        )}

        <div>
          <label className="block font-label-md text-on-surface mb-1">Prova Başlığı *</label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Örn: Genel Prova & Işık Provası"
            className="w-full h-10 px-3 rounded-xl bg-surface-container-lowest border border-outline-variant/60 text-body-md text-on-surface focus:outline-none focus:border-primary"
          />
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="block font-label-md text-on-surface mb-1">Perde / Sahne</label>
            <input
              type="text"
              value={actScene}
              onChange={(e) => setActScene(e.target.value)}
              placeholder="Perde I · Sahne 2-4"
              className="w-full h-10 px-3 rounded-xl bg-surface-container-lowest border border-outline-variant/60 text-body-md text-on-surface focus:outline-none focus:border-primary"
            />
          </div>
          <div>
            <label className="block font-label-md text-on-surface mb-1">Mekan / Salon *</label>
            <input
              type="text"
              required
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Ana Sahne (Salon A)"
              className="w-full h-10 px-3 rounded-xl bg-surface-container-lowest border border-outline-variant/60 text-body-md text-on-surface focus:outline-none focus:border-primary"
            />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <div>
            <label className="block font-label-md text-on-surface mb-1">Tarih</label>
            <input
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full h-10 px-2.5 rounded-xl bg-surface-container-lowest border border-outline-variant/60 text-body-sm text-on-surface focus:outline-none focus:border-primary"
            />
          </div>
          <div>
            <label className="block font-label-md text-on-surface mb-1">Başlangıç</label>
            <input
              type="time"
              required
              value={startClock}
              onChange={(e) => setStartClock(e.target.value)}
              className="w-full h-10 px-2.5 rounded-xl bg-surface-container-lowest border border-outline-variant/60 text-body-sm text-on-surface focus:outline-none focus:border-primary"
            />
          </div>
          <div>
            <label className="block font-label-md text-on-surface mb-1">Bitiş</label>
            <input
              type="time"
              required
              value={endClock}
              onChange={(e) => setEndClock(e.target.value)}
              className="w-full h-10 px-2.5 rounded-xl bg-surface-container-lowest border border-outline-variant/60 text-body-sm text-on-surface focus:outline-none focus:border-primary"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="block font-label-md text-on-surface mb-1">Tür</label>
            <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-surface-container">
              {(
                [
                  { value: 'REHEARSAL', label: 'Prova' },
                  { value: 'WORKSHOP', label: 'Atölye' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setRehearsalType(opt.value)}
                  className={`py-1.5 rounded-lg font-label-sm transition-colors ${
                    rehearsalType === opt.value
                      ? 'bg-primary-container text-on-primary shadow-sm'
                      : 'text-on-surface-variant'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block font-label-md text-on-surface mb-1">Oturum Durumu</label>
            <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-surface-container">
              {(
                [
                  { value: 'SCHEDULED', label: 'Planlı' },
                  { value: 'ACTIVE', label: 'Aktif' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setStatus(opt.value)}
                  className={`py-1.5 rounded-lg font-label-sm transition-colors ${
                    status === opt.value
                      ? 'bg-secondary-container text-on-secondary-fixed shadow-sm'
                      : 'text-on-surface-variant'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <label className="flex items-center justify-between p-3 rounded-xl bg-surface-container-low cursor-pointer">
          <div>
            <p className="font-label-lg text-on-surface">Zorunlu Prova</p>
            <p className="font-body-sm text-on-surface-variant">
              Tüm kadro üyelerinin katılımı zorunludur
            </p>
          </div>
          <input
            type="checkbox"
            checked={mandatory}
            onChange={(e) => setMandatory(e.target.checked)}
            className="w-5 h-5 accent-primary-container rounded"
          />
        </label>

        <div>
          <label className="block font-label-md text-on-surface mb-1">Reji & Sahne Notları</label>
          <textarea
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Kostüm, dekor veya teknik hazırlık notları..."
            className="w-full p-3 rounded-xl bg-surface-container-lowest border border-outline-variant/60 text-body-md text-on-surface focus:outline-none focus:border-primary resize-none"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full h-11 rounded-xl bg-primary-container text-on-primary font-label-lg font-bold shadow-md hover:bg-primary transition-colors disabled:opacity-60"
        >
          {submitting ? 'Oluşturuluyor...' : 'Provayı Takvime Ekle'}
        </button>
      </form>
    </ModalShell>
  );
};

/* -------------------------------------------------------------------------- */
/* 3. PublishAnnouncementModal                                                */
/* -------------------------------------------------------------------------- */

export interface PublishAnnouncementModalProps {
  open: boolean;
  onClose: () => void;
  onCreated: () => void;
}

const ANNOUNCEMENT_CATEGORIES: Array<{
  value: Announcement['category'];
  label: string;
}> = [
  { value: 'CAST', label: 'Kadro' },
  { value: 'COSTUME', label: 'Kostüm' },
  { value: 'STAGE_NOTE', label: 'Sahne Notu' },
  { value: 'GENERAL', label: 'Genel' },
];

export const PublishAnnouncementModal: React.FC<PublishAnnouncementModalProps> = ({
  open,
  onClose,
  onCreated,
}) => {
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState<Announcement['category']>('GENERAL');
  const [pinned, setPinned] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setError(null);
    }
  }, [open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) {
      setError('Lütfen duyuru başlığı ve içeriğini doldurun.');
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      await api.createAnnouncement({
        title: title.trim(),
        summary: summary.trim() || undefined,
        content: content.trim(),
        category,
        pinned,
      });
      setTitle('');
      setSummary('');
      setContent('');
      setPinned(false);
      onCreated();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Duyuru yayınlanamadı.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      title="Duyuru Yayınla"
      subtitle="Topluluk panosu ve sahne ekibi bildirimi"
      icon="campaign"
    >
      <form onSubmit={handleSubmit} className="space-y-3.5">
        {error && (
          <div className="p-3 rounded-xl bg-error-container text-on-error-container font-body-sm">
            {error}
          </div>
        )}

        <div>
          <label className="block font-label-md text-on-surface mb-1.5">Kategori</label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
            {ANNOUNCEMENT_CATEGORIES.map((cat) => (
              <button
                key={cat.value}
                type="button"
                onClick={() => setCategory(cat.value)}
                className={`py-2 px-2.5 rounded-xl font-label-sm transition-colors ${
                  category === cat.value
                    ? 'bg-primary-container text-on-primary shadow-sm'
                    : 'bg-surface-container text-on-surface-variant hover:bg-surface-container-high'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block font-label-md text-on-surface mb-1">Duyuru Başlığı *</label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Örn: Salon A Teknik Ekip Hazırlığı"
            className="w-full h-10 px-3 rounded-xl bg-surface-container-lowest border border-outline-variant/60 text-body-md text-on-surface focus:outline-none focus:border-primary"
          />
        </div>

        <div>
          <label className="block font-label-md text-on-surface mb-1">Kısa Özet</label>
          <input
            type="text"
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            placeholder="Liste kartında görünecek tek cümlelik özet"
            className="w-full h-10 px-3 rounded-xl bg-surface-container-lowest border border-outline-variant/60 text-body-md text-on-surface focus:outline-none focus:border-primary"
          />
        </div>

        <div>
          <label className="block font-label-md text-on-surface mb-1">Detaylı İçerik *</label>
          <textarea
            rows={4}
            required
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Tüm oyunculara ve ekibe iletilecek ayrıntılar..."
            className="w-full p-3 rounded-xl bg-surface-container-lowest border border-outline-variant/60 text-body-md text-on-surface focus:outline-none focus:border-primary resize-none"
          />
        </div>

        <label className="flex items-center justify-between p-3 rounded-xl bg-surface-container-low cursor-pointer">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-secondary text-[20px]">push_pin</span>
            <div>
              <p className="font-label-lg text-on-surface">Panoya Sabitle</p>
              <p className="font-body-sm text-on-surface-variant">
                Duyuruların en üstünde öne çıkarılır
              </p>
            </div>
          </div>
          <input
            type="checkbox"
            checked={pinned}
            onChange={(e) => setPinned(e.target.checked)}
            className="w-5 h-5 accent-primary-container rounded"
          />
        </label>

        <button
          type="submit"
          disabled={submitting}
          className="w-full h-11 rounded-xl bg-primary-container text-on-primary font-label-lg font-bold shadow-md hover:bg-primary transition-colors disabled:opacity-60"
        >
          {submitting ? 'Yayınlanıyor...' : 'Duyuruyu Yayınla'}
        </button>
      </form>
    </ModalShell>
  );
};

/* -------------------------------------------------------------------------- */
/* 4. ReportsModal                                                            */
/* -------------------------------------------------------------------------- */

export interface ReportsModalProps {
  open: boolean;
  onClose: () => void;
  reports: ReportsOverview | null;
}

export const ReportsModal: React.FC<ReportsModalProps> = ({ open, onClose, reports }) => {
  const [loadedReports, setLoadedReports] = useState<ReportsOverview | null>(reports);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setLoadedReports(reports);
  }, [reports]);

  useEffect(() => {
    if (!open || reports) return;
    let cancelled = false;
    setLoading(true);
    api
      .getReportsOverview()
      .then((data) => {
        if (!cancelled) setLoadedReports(data);
      })
      .catch(() => {
        // Handled silently if reports cannot load
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, reports]);

  const data = reports ?? loadedReports;

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      title="Yoklama & Performans Raporları"
      subtitle="Prova bazlı katılım oranları ve üye liderlik tablosu"
      icon="query_stats"
    >
      {loading || !data ? (
        <div className="py-10 text-center font-body-sm text-on-surface-variant">
          Rapor verileri hazırlanıyor...
        </div>
      ) : (
        <div className="space-y-space-md">
          {/* KPI Summary Strip */}
          <div className="grid grid-cols-3 gap-2">
            <div className="p-3 rounded-xl bg-primary-container text-on-primary text-center">
              <p className="font-headline-md font-bold text-secondary-fixed">
                %{data.adminStats.overallPercent}
              </p>
              <p className="font-label-sm uppercase mt-0.5 text-on-primary/80">Genel Katılım</p>
            </div>
            <div className="p-3 rounded-xl bg-surface-container text-center">
              <p className="font-headline-md font-bold text-primary">
                {data.adminStats.totalMembers}
              </p>
              <p className="font-label-sm uppercase mt-0.5 text-on-surface-variant">Aktif Üye</p>
            </div>
            <div className="p-3 rounded-xl bg-surface-container text-center">
              <p className="font-headline-md font-bold text-secondary">
                {data.adminStats.teamCount}
              </p>
              <p className="font-label-sm uppercase mt-0.5 text-on-surface-variant">Ekip Birimi</p>
            </div>
          </div>

          {/* Rehearsal Breakdown Bars */}
          <div className="space-y-2.5">
            <h4 className="font-headline-md text-primary">Prova Bazlı Dağılım</h4>
            {data.rehearsalBreakdown.length === 0 ? (
              <p className="font-body-sm text-on-surface-variant">Henüz prova kaydı bulunmuyor.</p>
            ) : (
              data.rehearsalBreakdown.map((item) => (
                <div
                  key={item.rehearsalId}
                  className="p-3 rounded-xl bg-surface-container-lowest border border-outline-variant/40 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-label-lg text-on-surface truncate">{item.title}</p>
                      <p className="font-body-sm text-on-surface-variant">
                        {formatDayNumber(item.startTime)} {formatMonthUpper(item.startTime)} ·{' '}
                        {item.location}
                      </p>
                    </div>
                    <span className="px-2 py-0.5 rounded-full bg-secondary-fixed text-on-secondary-fixed font-label-sm flex-shrink-0">
                      %{item.ratePercent}
                    </span>
                  </div>
                  <div className="w-full h-2.5 rounded-full bg-surface-container overflow-hidden">
                    <div
                      className="h-full rounded-full bg-primary-container transition-all"
                      style={{ width: `${Math.min(100, Math.max(0, item.ratePercent))}%` }}
                    />
                  </div>
                  <div className="flex items-center gap-3 font-body-sm text-on-surface-variant">
                    <span className="text-primary font-semibold">Katıldı: {item.present}</span>
                    <span className="text-secondary font-semibold">Mazeretli: {item.excused}</span>
                    <span className="text-error font-semibold">Katılmadı: {item.absent}</span>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Member Leaderboard */}
          <div className="space-y-2.5">
            <h4 className="font-headline-md text-primary">Üye Katılım Sıralaması</h4>
            {data.memberLeaderboard.length === 0 ? (
              <p className="font-body-sm text-on-surface-variant">Sıralama verisi bulunmuyor.</p>
            ) : (
              <div className="rounded-xl bg-surface-container-lowest border border-outline-variant/40 divide-y divide-outline-variant/30 overflow-hidden">
                {data.memberLeaderboard.map((row, idx) => {
                  const badgeStyle =
                    row.ratePercent >= 80
                      ? 'bg-secondary-fixed text-on-secondary-fixed'
                      : row.ratePercent >= 50
                      ? 'bg-surface-container text-primary'
                      : 'bg-error-container text-on-error-container';
                  return (
                    <div key={row.userId} className="p-3 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="w-6 h-6 rounded-full bg-surface-container flex items-center justify-center font-label-sm text-primary flex-shrink-0">
                          {idx + 1}
                        </span>
                        <div className="min-w-0">
                          <p className="font-label-md text-on-surface truncate">{row.fullName}</p>
                          <p className="font-body-sm text-on-surface-variant truncate">
                            {row.stageTitle} · {row.teamUnit}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 flex-shrink-0">
                        <span className="font-body-sm text-on-surface-variant">
                          {row.attended}/{row.total}
                        </span>
                        <span className={`px-2 py-0.5 rounded-full font-label-sm ${badgeStyle}`}>
                          %{row.ratePercent}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </ModalShell>
  );
};

/* -------------------------------------------------------------------------- */
/* 5. ManualRosterModal                                                       */
/* -------------------------------------------------------------------------- */

export interface ManualRosterModalProps {
  open: boolean;
  rehearsal: Rehearsal | null;
  onClose: () => void;
  onUpdated?: () => void;
}

const ATTENDANCE_OPTIONS: Array<{
  status: AttendanceStatus;
  label: string;
  activeClass: string;
}> = [
  {
    status: 'PRESENT',
    label: 'Katıldı',
    activeClass: 'bg-primary-container text-on-primary shadow-sm',
  },
  {
    status: 'EXCUSED',
    label: 'Mazeretli',
    activeClass: 'bg-secondary-container text-on-secondary-fixed shadow-sm',
  },
  {
    status: 'ABSENT',
    label: 'Katılmadı',
    activeClass: 'bg-error text-on-error shadow-sm',
  },
];

export const ManualRosterModal: React.FC<ManualRosterModalProps> = ({
  open,
  rehearsal,
  onClose,
  onUpdated,
}) => {
  const [users, setUsers] = useState<User[]>([]);
  const [attendanceMap, setAttendanceMap] = useState<Record<number, AttendanceRecord>>({});
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [markingUserId, setMarkingUserId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open || !rehearsal) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    Promise.all([api.getUsers(), api.getRehearsalAttendance(rehearsal.id)])
      .then(([allUsers, records]) => {
        if (cancelled) return;
        setUsers(allUsers.filter((u) => u.active));
        const map: Record<number, AttendanceRecord> = {};
        records.forEach((r) => {
          map[r.userId] = r;
        });
        setAttendanceMap(map);
      })
      .catch((err: Error) => {
        if (!cancelled) setError(err.message || 'Yoklama listesi alınamadı.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, rehearsal]);

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        u.fullName.toLowerCase().includes(q) ||
        (u.teamUnit || '').toLowerCase().includes(q) ||
        (u.stageTitle || '').toLowerCase().includes(q)
    );
  }, [users, search]);

  const handleMark = async (userId: number, status: AttendanceStatus) => {
    if (!rehearsal) return;
    setMarkingUserId(userId);
    setError(null);
    try {
      const saved = await api.setManualAttendance({
        userId,
        rehearsalId: rehearsal.id,
        status,
      });
      setAttendanceMap((prev) => ({ ...prev, [userId]: saved }));
      onUpdated?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Yoklama işlenemedi.');
    } finally {
      setMarkingUserId(null);
    }
  };

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      title="Manuel Yoklama Listesi"
      subtitle={
        rehearsal
          ? `${rehearsal.title} · ${formatTimeRange(rehearsal.startTime, rehearsal.endTime)}`
          : 'Aktif prova bulunamadı'
      }
      icon="checklist"
    >
      {!rehearsal ? (
        <div className="py-8 text-center font-body-sm text-on-surface-variant">
          Yoklama alınacak aktif veya planlı prova bulunamadı. Önce yeni bir prova oluşturun.
        </div>
      ) : (
        <>
          <div className="relative">
            <span className="material-symbols-outlined text-[18px] text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2">
              search
            </span>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Oyuncu veya ekip ara..."
              className="w-full h-10 pl-9 pr-3 rounded-xl bg-surface-container-lowest border border-outline-variant/60 text-body-sm text-on-surface focus:outline-none focus:border-primary"
            />
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-error-container text-on-error-container font-body-sm">
              {error}
            </div>
          )}

          {loading ? (
            <div className="py-10 text-center font-body-sm text-on-surface-variant">
              Kadro listesi yükleniyor...
            </div>
          ) : filteredUsers.length === 0 ? (
            <div className="py-10 text-center font-body-sm text-on-surface-variant">
              Aktif üye bulunamadı.
            </div>
          ) : (
            <div className="space-y-2.5">
              {filteredUsers.map((member) => {
                const record = attendanceMap[member.id];
                const isUpdating = markingUserId === member.id;
                return (
                  <div
                    key={member.id}
                    className="p-3 rounded-xl bg-surface-container-lowest border border-outline-variant/40 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-9 h-9 rounded-full bg-surface-container text-primary font-label-md flex items-center justify-center flex-shrink-0">
                          {getInitials(member.fullName)}
                        </div>
                        <div className="min-w-0">
                          <p className="font-label-lg text-on-surface truncate">{member.fullName}</p>
                          <p className="font-body-sm text-on-surface-variant truncate">
                            {member.stageTitle} · {member.teamUnit}
                          </p>
                        </div>
                      </div>
                      <span className="px-2 py-0.5 rounded-full bg-surface-container text-on-surface-variant font-label-sm flex-shrink-0">
                        {record
                          ? record.status === 'PRESENT'
                            ? 'Katıldı'
                            : record.status === 'EXCUSED'
                            ? 'Mazeretli'
                            : 'Katılmadı'
                          : 'Bekliyor'}
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-1.5">
                      {ATTENDANCE_OPTIONS.map((opt) => {
                        const selected = record?.status === opt.status;
                        return (
                          <button
                            key={opt.status}
                            type="button"
                            disabled={isUpdating}
                            onClick={() => handleMark(member.id, opt.status)}
                            className={`h-8 rounded-lg font-label-sm transition-all disabled:opacity-50 ${
                              selected
                                ? opt.activeClass
                                : 'bg-surface-container-low text-on-surface-variant hover:bg-surface-container'
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}
    </ModalShell>
  );
};
