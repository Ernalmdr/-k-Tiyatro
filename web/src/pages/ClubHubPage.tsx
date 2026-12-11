import React, { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import { formatRelativeTimeTr, getInitials } from '../lib/stageAssets';
import type {
  ClubSubTab,
  FeedbackItem,
  MaterialItem,
  QuizQuestion,
  QuizSubmitResponse,
} from '../types';

export interface ClubHubPageProps {
  initialSubTab?: ClubSubTab;
}

const SUB_TABS: Array<{ id: ClubSubTab; label: string; icon: string }> = [
  { id: 'materials', label: 'Metinler', icon: 'menu_book' },
  { id: 'quiz', label: 'Yarışma', icon: 'emoji_events' },
  { id: 'feedback', label: 'Görüş Bildir', icon: 'rate_review' },
  { id: 'profile', label: 'Profil', icon: 'person' },
];

const MATERIAL_CATEGORIES: Array<{
  id: 'ALL' | MaterialItem['category'];
  label: string;
}> = [
  { id: 'ALL', label: 'Tümü' },
  { id: 'DICTION', label: 'Diksiyon' },
  { id: 'ACTING', label: 'Oyunculuk' },
  { id: 'SCRIPT', label: 'Replik & Senaryo' },
  { id: 'STAGE_TECH', label: 'Sahne Tekniği' },
];

const MATERIAL_CATEGORY_LABEL: Record<MaterialItem['category'], string> = {
  DICTION: 'Diksiyon',
  ACTING: 'Oyunculuk',
  SCRIPT: 'Replik & Senaryo',
  STAGE_TECH: 'Sahne Tekniği',
};

export const ClubHubPage: React.FC<ClubHubPageProps> = ({ initialSubTab = 'materials' }) => {
  const { user, logout } = useAuth();
  const isAdmin = user?.role === 'ADMIN';

  const [activeTab, setActiveTab] = useState<ClubSubTab>(initialSubTab);

  useEffect(() => {
    if (initialSubTab) {
      setActiveTab(initialSubTab);
    }
  }, [initialSubTab]);

  /* ----------------------------- Materials State ---------------------------- */
  const [materials, setMaterials] = useState<MaterialItem[]>([]);
  const [materialCategory, setMaterialCategory] = useState<'ALL' | MaterialItem['category']>('ALL');
  const [materialsLoading, setMaterialsLoading] = useState(false);
  const [materialsError, setMaterialsError] = useState<string | null>(null);
  const [activeMaterial, setActiveMaterial] = useState<MaterialItem | null>(null);

  const [createMaterialOpen, setCreateMaterialOpen] = useState(false);
  const [matTitle, setMatTitle] = useState('');
  const [matDesc, setMatDesc] = useState('');
  const [matPreview, setMatPreview] = useState('');
  const [matFileUrl, setMatFileUrl] = useState('');
  const [matFileType, setMatFileType] = useState<MaterialItem['fileType']>('SCRIPT');
  const [matCat, setMatCat] = useState<MaterialItem['category']>('SCRIPT');
  const [matSaving, setMatSaving] = useState(false);
  const [matFormError, setMatFormError] = useState<string | null>(null);

  const loadMaterials = useCallback(async (cat: 'ALL' | MaterialItem['category']) => {
    setMaterialsLoading(true);
    setMaterialsError(null);
    try {
      const list = await api.getMaterials(cat === 'ALL' ? undefined : cat);
      setMaterials(list);
    } catch (err) {
      setMaterialsError(err instanceof Error ? err.message : 'Materyaller yüklenemedi.');
    } finally {
      setMaterialsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (activeTab === 'materials') {
      loadMaterials(materialCategory);
    }
  }, [activeTab, materialCategory, loadMaterials]);

  const handleCreateMaterial = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!matTitle.trim() || !matDesc.trim()) {
      setMatFormError('Başlık ve kısa açıklama zorunludur.');
      return;
    }
    setMatSaving(true);
    setMatFormError(null);
    try {
      await api.createMaterial({
        title: matTitle.trim(),
        description: matDesc.trim(),
        contentPreview: matPreview.trim() || undefined,
        fileUrl: matFileUrl.trim() || undefined,
        fileType: matFileType,
        category: matCat,
      });
      setMatTitle('');
      setMatDesc('');
      setMatPreview('');
      setMatFileUrl('');
      setCreateMaterialOpen(false);
      loadMaterials(materialCategory);
    } catch (err) {
      setMatFormError(err instanceof Error ? err.message : 'Materyal eklenemedi.');
    } finally {
      setMatSaving(false);
    }
  };

  /* ------------------------------- Quiz State ------------------------------- */
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [quizLoading, setQuizLoading] = useState(false);
  const [quizError, setQuizError] = useState<string | null>(null);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number>>({});
  const [quizSubmitting, setQuizSubmitting] = useState(false);
  const [quizResult, setQuizResult] = useState<QuizSubmitResponse | null>(null);

  const loadQuiz = useCallback(async () => {
    setQuizLoading(true);
    setQuizError(null);
    try {
      const list = await api.getQuizQuestions();
      setQuestions(list);
    } catch (err) {
      setQuizError(err instanceof Error ? err.message : 'Yarışma soruları yüklenemedi.');
    } finally {
      setQuizLoading(false);
    }
  }, []);

  useEffect(() => {
    if (activeTab === 'quiz' && questions.length === 0) {
      loadQuiz();
    }
  }, [activeTab, questions.length, loadQuiz]);

  const handleQuizSubmit = async () => {
    if (questions.length === 0) return;
    const answersPayload = Object.entries(selectedAnswers).map(([qId, optId]) => ({
      questionId: Number(qId),
      selectedOptionId: optId,
    }));
    if (answersPayload.length < questions.length) {
      setQuizError('Lütfen tüm soruları yanıtladıktan sonra yarışmayı tamamlayın.');
      return;
    }

    setQuizSubmitting(true);
    setQuizError(null);
    try {
      const res = await api.submitQuiz(answersPayload);
      setQuizResult(res);
    } catch (err) {
      setQuizError(err instanceof Error ? err.message : 'Yanıtlar gönderilemedi.');
    } finally {
      setQuizSubmitting(false);
    }
  };

  const handleResetQuiz = () => {
    setSelectedAnswers({});
    setQuizResult(null);
    setQuizError(null);
  };

  /* ----------------------------- Feedback State ----------------------------- */
  const [fbSubject, setFbSubject] = useState('');
  const [fbContent, setFbContent] = useState('');
  const [fbAnonymous, setFbAnonymous] = useState(true);
  const [fbSubmitting, setFbSubmitting] = useState(false);
  const [fbError, setFbError] = useState<string | null>(null);
  const [fbSuccess, setFbSuccess] = useState<string | null>(null);
  const [inbox, setInbox] = useState<FeedbackItem[]>([]);
  const [inboxLoading, setInboxLoading] = useState(false);

  const loadInbox = useCallback(async () => {
    if (!isAdmin) return;
    setInboxLoading(true);
    try {
      const list = await api.getAllFeedback();
      setInbox(list);
    } catch {
      // Ignore quietly if admin inbox unavailable
    } finally {
      setInboxLoading(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    if (activeTab === 'feedback' && isAdmin) {
      loadInbox();
    }
  }, [activeTab, isAdmin, loadInbox]);

  const handleSubmitFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fbSubject.trim() || !fbContent.trim()) {
      setFbError('Lütfen konu başlığı ve görüş metnini doldurun.');
      return;
    }
    setFbSubmitting(true);
    setFbError(null);
    setFbSuccess(null);
    try {
      await api.submitFeedback({
        subject: fbSubject.trim(),
        content: fbContent.trim(),
        anonymous: fbAnonymous,
      });
      setFbSubject('');
      setFbContent('');
      setFbSuccess(
        fbAnonymous
          ? 'Görüşünüz anonim olarak yönetim kutusuna iletildi.'
          : 'Görüşünüz yönetim kutusuna iletildi. Teşekkür ederiz!'
      );
      if (isAdmin) loadInbox();
    } catch (err) {
      setFbError(err instanceof Error ? err.message : 'Görüş gönderilemedi.');
    } finally {
      setFbSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col w-full px-margin-mobile pb-8 space-y-space-md">
      {/* Top 4-Tab Pill Bar */}
      <div className="grid grid-cols-4 gap-1 p-1.5 rounded-2xl bg-surface-container shadow-sm">
        {SUB_TABS.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex flex-col items-center justify-center py-2 px-1 rounded-xl transition-all ${
                active
                  ? 'bg-primary-container text-secondary-fixed shadow-sm'
                  : 'text-on-surface-variant hover:text-primary'
              }`}
            >
              <span className="material-symbols-outlined text-[20px]">{tab.icon}</span>
              <span className="font-label-sm mt-1 truncate max-w-full">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* ==================================================================== */}
      {/* SUB-TAB 1: METİNLER (Materials)                                      */}
      {/* ==================================================================== */}
      {activeTab === 'materials' && (
        <div className="space-y-space-md">
          <div className="bg-surface-container rounded-xl p-space-md flex items-center justify-between gap-2">
            <div>
              <span className="font-label-sm text-secondary uppercase tracking-widest">
                SAHNE KÜTÜPHANESİ
              </span>
              <h2 className="font-headline-md text-primary leading-tight">
                Metinler &amp; Çalışma Notları
              </h2>
            </div>
            {isAdmin && (
              <button
                type="button"
                onClick={() => {
                  setMatFormError(null);
                  setCreateMaterialOpen(true);
                }}
                className="h-9 px-3 rounded-xl bg-primary-container text-on-primary font-label-sm flex items-center gap-1 shadow-sm flex-shrink-0"
              >
                <span className="material-symbols-outlined text-[16px]">add</span>
                <span>Materyal Ekle</span>
              </button>
            )}
          </div>

          {/* Category Filters */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5">
            {MATERIAL_CATEGORIES.map((cat) => {
              const active = materialCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setMaterialCategory(cat.id)}
                  className={`px-3.5 py-1.5 rounded-full font-label-md whitespace-nowrap transition-colors ${
                    active
                      ? 'bg-primary-container text-on-primary shadow-sm'
                      : 'bg-surface-container-lowest text-on-surface-variant hover:bg-surface-container'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>

          {materialsError && (
            <div className="p-3 rounded-xl bg-error-container text-on-error-container font-body-sm">
              {materialsError}
            </div>
          )}

          {materialsLoading ? (
            <div className="py-10 text-center font-body-sm text-on-surface-variant">
              Metinler yükleniyor...
            </div>
          ) : materials.length === 0 ? (
            <div className="bg-surface-container-lowest rounded-xl p-space-lg text-center space-y-2 shadow-sm">
              <span className="material-symbols-outlined text-[36px] text-outline">menu_book</span>
              <p className="font-headline-md text-primary">Materyal Bulunamadı</p>
              <p className="font-body-sm text-on-surface-variant">
                Bu kategoride henüz paylaşılmış bir senaryo veya çalışma notu yok.
              </p>
            </div>
          ) : (
            <div className="space-y-space-sm">
              {materials.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveMaterial(item)}
                  className="w-full text-left bg-surface-container-lowest rounded-xl p-space-md shadow-sm hover:shadow-md transition-all active:scale-[0.99] space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <span className="px-2 py-0.5 rounded-full bg-secondary-fixed text-on-secondary-fixed font-label-sm">
                        {MATERIAL_CATEGORY_LABEL[item.category]}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-surface-container text-primary font-label-sm">
                        {item.fileType}
                      </span>
                    </div>
                    <span className="font-label-sm text-outline">
                      {formatRelativeTimeTr(item.createdAt)}
                    </span>
                  </div>

                  <h3 className="font-headline-md text-on-surface leading-snug">{item.title}</h3>
                  <p className="font-body-sm text-on-surface-variant line-clamp-2">
                    {item.description}
                  </p>

                  <div className="flex items-center justify-between pt-1 text-secondary font-label-sm">
                    <span className="text-on-surface-variant">{item.uploadedByName}</span>
                    <span className="flex items-center gap-0.5">
                      <span>Metni Oku</span>
                      <span className="material-symbols-outlined text-[15px]">chevron_right</span>
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ==================================================================== */}
      {/* SUB-TAB 2: YARIŞMA (Quiz)                                            */}
      {/* ==================================================================== */}
      {activeTab === 'quiz' && (
        <div className="space-y-space-md">
          <div className="bg-primary-container text-on-primary rounded-xl p-space-md shadow-md flex items-center justify-between gap-3">
            <div>
              <span className="font-label-sm text-secondary-fixed uppercase tracking-widest">
                SAHNE BİLGİ YARIŞMASI
              </span>
              <h2 className="font-headline-md text-on-primary font-bold">
                Tiyatro Kültürü &amp; Replik Testi
              </h2>
              <p className="font-body-sm text-primary-fixed mt-0.5">
                Sahne bilgini sına, topluluk puanını yükselt.
              </p>
            </div>
            <div className="w-12 h-12 rounded-xl bg-tertiary-container text-secondary-fixed flex items-center justify-center flex-shrink-0">
              <span className="material-symbols-outlined text-[28px]">theater_comedy</span>
            </div>
          </div>

          {quizError && (
            <div className="p-3 rounded-xl bg-error-container text-on-error-container font-body-sm">
              {quizError}
            </div>
          )}

          {quizLoading ? (
            <div className="py-10 text-center font-body-sm text-on-surface-variant">
              Sorular hazırlanıyor...
            </div>
          ) : questions.length === 0 ? (
            <div className="bg-surface-container-lowest rounded-xl p-space-lg text-center space-y-2 shadow-sm">
              <span className="material-symbols-outlined text-[36px] text-outline">quiz</span>
              <p className="font-headline-md text-primary">Soru Bulunamadı</p>
              <p className="font-body-sm text-on-surface-variant">
                Şu anda aktif bir sahne yarışması bulunmuyor.
              </p>
            </div>
          ) : (
            <>
              {/* Theatrical Score Trophy Card (when submitted) */}
              {quizResult && (
                <div className="bg-surface-container-lowest rounded-2xl p-space-lg shadow-md border-2 border-secondary-container text-center space-y-3">
                  <div className="w-16 h-16 mx-auto rounded-full bg-secondary-container text-on-secondary-fixed flex items-center justify-center shadow-md">
                    <span className="material-symbols-outlined material-fill text-[34px]">
                      emoji_events
                    </span>
                  </div>
                  <div>
                    <span className="font-label-sm text-secondary uppercase tracking-widest">
                      PERDE KAPANDI · SONUÇ
                    </span>
                    <h3 className="font-headline-lg text-primary font-bold mt-0.5">
                      {quizResult.totalScore} / {quizResult.maxScore} Puan
                    </h3>
                    <p className="font-body-md text-on-surface-variant mt-1">
                      {quizResult.totalQuestions} sorudan{' '}
                      <strong className="text-primary">{quizResult.correctCount}</strong> tanesini
                      doğru yanıtladınız!
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleResetQuiz}
                    className="h-10 px-5 rounded-xl bg-primary-container text-on-primary font-label-md inline-flex items-center gap-1.5 shadow-sm active:scale-95 transition-transform"
                  >
                    <span className="material-symbols-outlined text-[18px]">replay</span>
                    <span>Tekrar Yarış</span>
                  </button>
                </div>
              )}

              {/* Question Cards */}
              <div className="space-y-space-sm">
                {questions.map((q, idx) => {
                  const chosenId = selectedAnswers[q.id];
                  const review = quizResult?.results.find((r) => r.questionId === q.id);

                  return (
                    <div
                      key={q.id}
                      className="bg-surface-container-lowest rounded-xl p-space-md shadow-sm space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="px-2.5 py-0.5 rounded-full bg-surface-container text-primary font-label-sm">
                          Soru {idx + 1} / {questions.length}
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full bg-secondary-fixed text-on-secondary-fixed font-label-sm">
                          {q.points} Puan
                        </span>
                      </div>

                      <h4 className="font-headline-md text-on-surface leading-snug">
                        {q.questionText}
                      </h4>

                      <div className="space-y-2">
                        {q.options.map((opt) => {
                          const isSelected = chosenId === opt.id;
                          let optionStyle =
                            'bg-surface-container-low text-on-surface border border-transparent hover:bg-surface-container';

                          if (review) {
                            if (opt.id === review.correctOptionId) {
                              optionStyle =
                                'bg-emerald-50 text-emerald-900 border border-emerald-500 font-semibold';
                            } else if (isSelected && !review.isCorrect) {
                              optionStyle =
                                'bg-error-container text-on-error-container border border-error font-semibold';
                            } else {
                              optionStyle = 'bg-surface-container-low text-on-surface-variant opacity-75';
                            }
                          } else if (isSelected) {
                            optionStyle =
                              'bg-primary-container text-on-primary border border-primary shadow-sm';
                          }

                          return (
                            <button
                              key={opt.id}
                              type="button"
                              disabled={Boolean(quizResult)}
                              onClick={() =>
                                setSelectedAnswers((prev) => ({ ...prev, [q.id]: opt.id }))
                              }
                              className={`w-full text-left p-3 rounded-xl font-body-md transition-all flex items-center justify-between gap-2 ${optionStyle}`}
                            >
                              <span>{opt.optionText}</span>
                              {review && opt.id === review.correctOptionId && (
                                <span className="material-symbols-outlined text-[18px] text-emerald-700 flex-shrink-0">
                                  check_circle
                                </span>
                              )}
                              {review && isSelected && !review.isCorrect && (
                                <span className="material-symbols-outlined text-[18px] text-error flex-shrink-0">
                                  cancel
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>

              {!quizResult && (
                <div className="pt-1 space-y-2">
                  <div className="flex items-center justify-between font-label-sm text-on-surface-variant px-1">
                    <span>
                      İlerleme: {Object.keys(selectedAnswers).length} / {questions.length} Soru
                    </span>
                  </div>
                  <button
                    type="button"
                    disabled={quizSubmitting}
                    onClick={handleQuizSubmit}
                    className="w-full h-12 rounded-xl bg-secondary-container text-on-secondary-fixed font-label-lg font-bold shadow-md flex items-center justify-center gap-2 active:scale-[0.98] transition-transform disabled:opacity-60"
                  >
                    <span className="material-symbols-outlined text-[20px]">check_circle</span>
                    <span>{quizSubmitting ? 'Değerlendiriliyor...' : 'Yarışmayı Tamamla'}</span>
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* ==================================================================== */}
      {/* SUB-TAB 3: GÖRÜŞ BİLDİR (Feedback)                                   */}
      {/* ==================================================================== */}
      {activeTab === 'feedback' && (
        <div className="space-y-space-md">
          <div className="bg-surface-container rounded-xl p-space-md space-y-1">
            <span className="font-label-sm text-secondary uppercase tracking-widest">
              TOPLULUK KUTUSU
            </span>
            <h2 className="font-headline-md text-primary">Görüş &amp; Öneri Bildir</h2>
            <p className="font-body-sm text-on-surface-variant">
              Provalar, sahne düzeni veya topluluk işleyişiyle ilgili fikirlerinizi paylaşın.
            </p>
          </div>

          <form
            onSubmit={handleSubmitFeedback}
            className="bg-surface-container-lowest rounded-xl p-space-md shadow-sm space-y-3.5"
          >
            {fbError && (
              <div className="p-3 rounded-xl bg-error-container text-on-error-container font-body-sm">
                {fbError}
              </div>
            )}
            {fbSuccess && (
              <div className="p-3 rounded-xl bg-secondary-fixed text-on-secondary-fixed font-label-md flex items-center gap-2">
                <span className="material-symbols-outlined text-[18px]">check_circle</span>
                <span>{fbSuccess}</span>
              </div>
            )}

            <div>
              <label className="block font-label-md text-on-surface mb-1">Konu Başlığı *</label>
              <input
                type="text"
                required
                value={fbSubject}
                onChange={(e) => setFbSubject(e.target.value)}
                placeholder="Örn: Salon akustiği veya prova saatleri hakkında"
                className="w-full h-10 px-3 rounded-xl bg-surface-container-low border border-outline-variant/60 text-body-md text-on-surface focus:outline-none focus:border-primary"
              />
            </div>

            <div>
              <label className="block font-label-md text-on-surface mb-1">Görüşünüz *</label>
              <textarea
                rows={4}
                required
                value={fbContent}
                onChange={(e) => setFbContent(e.target.value)}
                placeholder="Düşünce ve önerilerinizi detaylı biçimde yazabilirsiniz..."
                className="w-full p-3 rounded-xl bg-surface-container-low border border-outline-variant/60 text-body-md text-on-surface focus:outline-none focus:border-primary resize-none"
              />
            </div>

            <label className="flex items-center justify-between p-3 rounded-xl bg-surface-container-low cursor-pointer gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="material-symbols-outlined text-primary text-[20px] flex-shrink-0">
                  visibility_off
                </span>
                <div>
                  <p className="font-label-lg text-on-surface">Anonim Olarak Gönder</p>
                  <p className="font-body-sm text-on-surface-variant">
                    Kimlik bilgileriniz yönetim ekibine gizlenir
                  </p>
                </div>
              </div>
              <input
                type="checkbox"
                checked={fbAnonymous}
                onChange={(e) => setFbAnonymous(e.target.checked)}
                className="w-5 h-5 accent-primary-container rounded flex-shrink-0"
              />
            </label>

            {/* Privacy Reassurance Badge */}
            <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-secondary-fixed/50 text-on-secondary-fixed font-body-sm">
              <span className="material-symbols-outlined text-[17px] flex-shrink-0">lock</span>
              <span>
                Anonim mod açıkken göndericinin adı ve e-postası &ldquo;Anonim Üye&rdquo; olarak
                maskelenir.
              </span>
            </div>

            <button
              type="submit"
              disabled={fbSubmitting}
              className="w-full h-11 rounded-xl bg-primary-container text-on-primary font-label-lg font-bold shadow-md hover:bg-primary transition-colors disabled:opacity-60"
            >
              {fbSubmitting ? 'Gönderiliyor...' : 'Görüşü İlet'}
            </button>
          </form>

          {/* Admin Feedback Inbox */}
          {isAdmin && (
            <div className="space-y-2.5 pt-2">
              <div className="flex items-center justify-between">
                <h3 className="font-headline-md text-primary">Gelen Görüşler Kutusu</h3>
                <span className="px-2.5 py-0.5 rounded-full bg-surface-container font-label-sm text-on-surface-variant">
                  {inbox.length} Mesaj
                </span>
              </div>

              {inboxLoading ? (
                <p className="font-body-sm text-on-surface-variant">Gelen kutusu yükleniyor...</p>
              ) : inbox.length === 0 ? (
                <div className="bg-surface-container-lowest rounded-xl p-space-md text-center font-body-sm text-on-surface-variant">
                  Henüz iletilen bir görüş bulunmuyor.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {inbox.map((item) => (
                    <div
                      key={item.id}
                      className="bg-surface-container-lowest rounded-xl p-space-md shadow-sm space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`px-2.5 py-0.5 rounded-full font-label-sm flex items-center gap-1 ${
                            item.anonymous
                              ? 'bg-surface-container text-on-surface-variant'
                              : 'bg-secondary-fixed text-on-secondary-fixed'
                          }`}
                        >
                          <span className="material-symbols-outlined text-[13px]">
                            {item.anonymous ? 'visibility_off' : 'person'}
                          </span>
                          <span>{item.anonymous ? 'Anonim Üye' : item.userName}</span>
                        </span>
                        <span className="font-label-sm text-outline">
                          {formatRelativeTimeTr(item.createdAt)}
                        </span>
                      </div>
                      <h4 className="font-headline-md text-on-surface">{item.subject}</h4>
                      <p className="font-body-sm text-on-surface-variant whitespace-pre-line">
                        {item.content}
                      </p>
                      {!item.anonymous && item.userEmail && (
                        <p className="font-label-sm text-outline">{item.userEmail}</p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* ==================================================================== */}
      {/* SUB-TAB 4: PROFİL (Profile)                                          */}
      {/* ==================================================================== */}
      {activeTab === 'profile' && user && (
        <div className="space-y-space-md">
          {/* Profile Hero Card */}
          <div className="bg-primary-container text-on-primary rounded-2xl p-space-lg shadow-md flex flex-col items-center text-center space-y-3">
            <div className="w-20 h-20 rounded-full bg-secondary-container text-on-secondary-fixed font-headline-lg font-bold flex items-center justify-center shadow-lg">
              {getInitials(user.fullName)}
            </div>
            <div>
              <h2 className="font-headline-lg text-on-primary font-bold">{user.fullName}</h2>
              <p className="font-body-sm text-secondary-fixed mt-0.5">{user.stageTitle}</p>
            </div>
            <span className="px-3 py-1 rounded-full bg-tertiary-container text-secondary-fixed font-label-sm uppercase tracking-wider flex items-center gap-1.5">
              <span className="material-symbols-outlined text-[14px]">
                {user.role === 'ADMIN' ? 'shield_person' : 'theater_comedy'}
              </span>
              <span>{user.role === 'ADMIN' ? 'Yönetim Kurulu / Admin' : 'Topluluk Üyesi'}</span>
            </span>
          </div>

          {/* Info Rows */}
          <div className="bg-surface-container-lowest rounded-xl shadow-sm divide-y divide-outline-variant/30 overflow-hidden">
            <div className="p-3.5 flex items-center justify-between gap-2">
              <span className="font-label-md text-on-surface-variant">Sahne Unvanı</span>
              <span className="font-label-lg text-primary">{user.stageTitle || 'Oyuncu'}</span>
            </div>
            <div className="p-3.5 flex items-center justify-between gap-2">
              <span className="font-label-md text-on-surface-variant">Ekip Birimi</span>
              <span className="font-label-lg text-on-surface">{user.teamUnit || 'Oyuncu'}</span>
            </div>
            <div className="p-3.5 flex items-center justify-between gap-2">
              <span className="font-label-md text-on-surface-variant">Öğrenci Numarası</span>
              <span className="font-label-lg text-on-surface">
                {user.studentNumber || 'Belirtilmemiş'}
              </span>
            </div>
            <div className="p-3.5 flex items-center justify-between gap-2">
              <span className="font-label-md text-on-surface-variant">E-posta</span>
              <span className="font-body-md text-on-surface truncate">{user.email}</span>
            </div>
            {user.phone && (
              <div className="p-3.5 flex items-center justify-between gap-2">
                <span className="font-label-md text-on-surface-variant">Telefon</span>
                <span className="font-body-md text-on-surface">{user.phone}</span>
              </div>
            )}
          </div>

          {/* Dramatic Logout Button */}
          <button
            type="button"
            onClick={logout}
            className="w-full h-12 rounded-xl bg-error text-on-error font-label-lg font-bold shadow-md flex items-center justify-center gap-2 hover:bg-on-error-container active:scale-[0.98] transition-all"
          >
            <span className="material-symbols-outlined text-[20px]">logout</span>
            <span>Oturumu Kapat (Çıkış Yap)</span>
          </button>
        </div>
      )}

      {/* ==================================================================== */}
      {/* Modal: Inline Script / Study-Note Reader                             */}
      {/* ==================================================================== */}
      {activeMaterial && (
        <div
          className="fixed inset-0 z-50 bg-inverse-surface/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-space-md"
          onClick={(e) => {
            if (e.target === e.currentTarget) setActiveMaterial(null);
          }}
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full sm:max-w-lg max-h-[88vh] flex flex-col bg-surface rounded-t-3xl sm:rounded-2xl shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-space-md py-3.5 bg-surface-container-low border-b border-outline-variant/40">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full bg-secondary-fixed text-on-secondary-fixed font-label-sm">
                  {MATERIAL_CATEGORY_LABEL[activeMaterial.category]}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-surface-container text-primary font-label-sm">
                  {activeMaterial.fileType}
                </span>
              </div>
              <button
                type="button"
                aria-label="Kapat"
                onClick={() => setActiveMaterial(null)}
                className="w-9 h-9 rounded-full bg-surface-container flex items-center justify-center text-on-surface-variant"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            <div className="overflow-y-auto p-space-md space-y-3">
              <h3 className="font-headline-lg text-primary leading-snug">
                {activeMaterial.title}
              </h3>
              <p className="font-body-sm text-on-surface-variant">{activeMaterial.description}</p>

              <div className="p-4 rounded-xl bg-surface-container-lowest border border-outline-variant/50 font-body-md text-on-surface whitespace-pre-line leading-relaxed">
                {activeMaterial.contentPreview ||
                  'Bu materyal için önizleme metni eklenmemiştir.'}
              </div>

              <div className="flex items-center justify-between pt-2 text-on-surface-variant font-body-sm">
                <span>Ekleyen: {activeMaterial.uploadedByName}</span>
                {activeMaterial.fileUrl && (
                  <a
                    href={activeMaterial.fileUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="px-3 py-1.5 rounded-lg bg-primary-container text-on-primary font-label-sm inline-flex items-center gap-1"
                  >
                    <span className="material-symbols-outlined text-[16px]">open_in_new</span>
                    <span>Dosyayı Aç</span>
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* Modal: Admin Add Material                                            */}
      {/* ==================================================================== */}
      {isAdmin && createMaterialOpen && (
        <div
          className="fixed inset-0 z-50 bg-inverse-surface/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-space-md"
          onClick={(e) => {
            if (e.target === e.currentTarget) setCreateMaterialOpen(false);
          }}
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full sm:max-w-lg max-h-[90vh] flex flex-col bg-surface rounded-t-3xl sm:rounded-2xl shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-space-md py-3.5 bg-surface-container-low border-b border-outline-variant/40">
              <h3 className="font-headline-md text-primary">Yeni Materyal Ekle</h3>
              <button
                type="button"
                aria-label="Kapat"
                onClick={() => setCreateMaterialOpen(false)}
                className="w-9 h-9 rounded-full bg-surface-container flex items-center justify-center text-on-surface-variant"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            <form onSubmit={handleCreateMaterial} className="overflow-y-auto p-space-md space-y-3.5">
              {matFormError && (
                <div className="p-3 rounded-xl bg-error-container text-on-error-container font-body-sm">
                  {matFormError}
                </div>
              )}

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-label-md text-on-surface mb-1">Kategori</label>
                  <select
                    value={matCat}
                    onChange={(e) => setMatCat(e.target.value as MaterialItem['category'])}
                    className="w-full h-10 px-2.5 rounded-xl bg-surface-container-lowest border border-outline-variant/60 text-body-sm"
                  >
                    <option value="DICTION">Diksiyon</option>
                    <option value="ACTING">Oyunculuk</option>
                    <option value="SCRIPT">Replik &amp; Senaryo</option>
                    <option value="STAGE_TECH">Sahne Tekniği</option>
                  </select>
                </div>
                <div>
                  <label className="block font-label-md text-on-surface mb-1">Tür</label>
                  <select
                    value={matFileType}
                    onChange={(e) => setMatFileType(e.target.value as MaterialItem['fileType'])}
                    className="w-full h-10 px-2.5 rounded-xl bg-surface-container-lowest border border-outline-variant/60 text-body-sm"
                  >
                    <option value="SCRIPT">SCRIPT</option>
                    <option value="NOTE">NOTE</option>
                    <option value="PDF">PDF</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-label-md text-on-surface mb-1">Başlık *</label>
                <input
                  type="text"
                  required
                  value={matTitle}
                  onChange={(e) => setMatTitle(e.target.value)}
                  placeholder="Örn: Perde II Tirat & Nefes Çalışması"
                  className="w-full h-10 px-3 rounded-xl bg-surface-container-lowest border border-outline-variant/60 text-body-md"
                />
              </div>

              <div>
                <label className="block font-label-md text-on-surface mb-1">Kısa Açıklama *</label>
                <input
                  type="text"
                  required
                  value={matDesc}
                  onChange={(e) => setMatDesc(e.target.value)}
                  placeholder="Hangi ekip veya sahne için hazırlandığı"
                  className="w-full h-10 px-3 rounded-xl bg-surface-container-lowest border border-outline-variant/60 text-body-md"
                />
              </div>

              <div>
                <label className="block font-label-md text-on-surface mb-1">
                  Metin / Replik İçeriği
                </label>
                <textarea
                  rows={4}
                  value={matPreview}
                  onChange={(e) => setMatPreview(e.target.value)}
                  placeholder="Uygulama içinde okunacak tam metin veya çalışma notu..."
                  className="w-full p-3 rounded-xl bg-surface-container-lowest border border-outline-variant/60 text-body-md resize-none"
                />
              </div>

              <div>
                <label className="block font-label-md text-on-surface mb-1">
                  Harici Dosya Bağlantısı (Opsiyonel)
                </label>
                <input
                  type="url"
                  value={matFileUrl}
                  onChange={(e) => setMatFileUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full h-10 px-3 rounded-xl bg-surface-container-lowest border border-outline-variant/60 text-body-md"
                />
              </div>

              <button
                type="submit"
                disabled={matSaving}
                className="w-full h-11 rounded-xl bg-primary-container text-on-primary font-label-lg font-bold shadow-md disabled:opacity-60"
              >
                {matSaving ? 'Kaydediliyor...' : 'Materyali Kaydet'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default ClubHubPage;
