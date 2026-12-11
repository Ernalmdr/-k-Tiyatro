import React, { useEffect, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { api, ApiError } from '../lib/api';
import {
  STAGE_ASSETS,
  formatDayNumber,
  formatMonthUpper,
  formatTimeRange,
} from '../lib/stageAssets';
import type { Rehearsal, UserRole } from '../types';

export interface AuthPageProps {
  onAuthenticated?: () => void;
}

type AuthTab = 'login' | 'role' | 'register';

interface DemoAccount {
  name: string;
  email: string;
  password: string;
  role: UserRole;
  roleLabel: string;
  unit: string;
}

const DEMO_ACCOUNTS: DemoAccount[] = [
  {
    name: 'Zeynep Yılmaz',
    email: 'zeynep@ikcu.edu.tr',
    password: 'Zeynep123!',
    role: 'MEMBER',
    roleLabel: 'Üye',
    unit: 'Oyuncu • Ana Kadro',
  },
  {
    name: 'Kerem Soylu',
    email: 'admin@ikcu.edu.tr',
    password: 'Admin123!',
    role: 'ADMIN',
    roleLabel: 'Yönetici',
    unit: 'Yönetmen • Reji Masası',
  },
];

const TEAM_UNITS = ['Oyuncu', 'Dekor & Teknik', 'Işık & Ses'];

export const AuthPage: React.FC<AuthPageProps> = ({ onAuthenticated }) => {
  const { login, register } = useAuth();

  const [activeTab, setActiveTab] = useState<AuthTab>('login');
  const [logoError, setLogoError] = useState(false);

  // Login state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [forgotNotice, setForgotNotice] = useState<string | null>(null);
  const [submittingLogin, setSubmittingLogin] = useState(false);

  // Role selection state
  const [selectedRole, setSelectedRole] = useState<UserRole | null>(null);
  const [roleHighlight, setRoleHighlight] = useState(false);
  const [roleNotice, setRoleNotice] = useState<string | null>(null);
  const roleSectionRef = useRef<HTMLElement | null>(null);

  // Google demo chooser modal
  const [googleSheetOpen, setGoogleSheetOpen] = useState(false);

  // Register state
  const [regFullName, setRegFullName] = useState('');
  const [regStudentNumber, setRegStudentNumber] = useState('');
  const [regTeamUnit, setRegTeamUnit] = useState(TEAM_UNITS[0]);
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [registerError, setRegisterError] = useState<string | null>(null);
  const [submittingRegister, setSubmittingRegister] = useState(false);

  // Public next rehearsal vignette
  const [nextRehearsal, setNextRehearsal] = useState<Rehearsal | null>(null);

  useEffect(() => {
    let cancelled = false;
    api
      .getPublicNextRehearsal()
      .then((data) => {
        if (!cancelled && data) {
          setNextRehearsal(data);
        }
      })
      .catch(() => {
        // Fallback to Stitch default card data
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleSwitchTab = (tab: AuthTab) => {
    setActiveTab(tab);
    setLoginError(null);
    setRegisterError(null);
    if (tab === 'role') {
      setRoleHighlight(true);
      setTimeout(() => {
        roleSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 40);
      setTimeout(() => setRoleHighlight(false), 1400);
    }
  };

  const evaluateRoleExpectation = (targetEmail: string, roleChoice: UserRole | null): string | null => {
    const normalized = targetEmail.trim().toLowerCase();
    if (!normalized || !roleChoice) return null;
    if (roleChoice === 'ADMIN' && normalized !== 'admin@ikcu.edu.tr') {
      return 'Yönetici (Admin) kartını seçtiniz; ancak yetkiler sunucu doğrulamalı hesap rolüne göre atanır. Üye e-postası ile giriş yaptığınızda Üye paneli açılır.';
    }
    return null;
  };

  const performLogin = async (loginEmail: string, loginPassword: string) => {
    const trimmedEmail = loginEmail.trim();
    if (!trimmedEmail || !loginPassword) {
      setLoginError('Lütfen e-posta adresinizi ve şifrenizi girin.');
      return;
    }

    setLoginError(null);
    setRoleNotice(evaluateRoleExpectation(trimmedEmail, selectedRole));
    setSubmittingLogin(true);
    try {
      const user = await login(trimmedEmail, loginPassword);
      if (selectedRole && user.role !== selectedRole) {
        setRoleNotice(
          `Hesabınız sunucuda "${user.role === 'ADMIN' ? 'Yönetici' : 'Üye'}" olarak doğrulandı. Yetkiler sunucu rolünüze göre uygulanır.`
        );
      }
      onAuthenticated?.();
    } catch (err) {
      if (err instanceof ApiError) {
        setLoginError(err.message);
      } else {
        setLoginError('Giriş yapılamadı. Lütfen bilgilerinizi kontrol edin.');
      }
    } finally {
      setSubmittingLogin(false);
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await performLogin(email, password);
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!regFullName.trim() || !regEmail.trim() || !regPassword) {
      setRegisterError('Lütfen ad soyad, e-posta ve şifre alanlarını doldurun.');
      return;
    }
    setRegisterError(null);
    setSubmittingRegister(true);
    try {
      await register({
        fullName: regFullName.trim(),
        studentNumber: regStudentNumber.trim() || undefined,
        teamUnit: regTeamUnit,
        email: regEmail.trim(),
        password: regPassword,
      });
      onAuthenticated?.();
    } catch (err) {
      if (err instanceof ApiError) {
        setRegisterError(err.message);
      } else {
        setRegisterError('Kayıt sırasında bir hata oluştu. Lütfen tekrar deneyin.');
      }
    } finally {
      setSubmittingRegister(false);
    }
  };

  const handleRoleCardClick = (role: UserRole) => {
    const demo = DEMO_ACCOUNTS.find((a) => a.role === role);
    if (!demo) return;

    if (selectedRole === role && email === demo.email && password === demo.password) {
      void performLogin(demo.email, demo.password);
      return;
    }

    setSelectedRole(role);
    setEmail(demo.email);
    setPassword(demo.password);
    setLoginError(null);
    setRoleNotice(null);
    if (activeTab === 'register') {
      setActiveTab('login');
    }
  };

  const handleEmailChange = (val: string) => {
    setEmail(val);
    setRoleNotice(evaluateRoleExpectation(val, selectedRole));
  };

  const vignetteTitle = nextRehearsal
    ? `${nextRehearsal.title}${nextRehearsal.actScene ? ` • ${nextRehearsal.actScene}` : ''}`
    : 'Lüküs Hayat • 2. Perde';
  const vignetteDetails = nextRehearsal
    ? `${nextRehearsal.location} • ${formatTimeRange(nextRehearsal.startTime, nextRehearsal.endTime)}`
    : 'Ana Sahne • 18:30 - 21:00';
  const vignetteDay = nextRehearsal ? formatDayNumber(nextRehearsal.startTime) : '20';
  const vignetteMonth = nextRehearsal ? formatMonthUpper(nextRehearsal.startTime) : 'MAYIS';

  return (
    <main className="min-h-screen bg-surface flex flex-col items-center pt-safe pb-safe">
      <div className="w-full max-w-[480px] px-margin-mobile py-space-lg pb-space-2xl flex flex-col">
        {/* Top Theatrical Brand Mark Header */}
        <header className="flex flex-col items-center text-center mt-space-xs mb-space-lg">
          <div className="relative w-24 h-24 mb-space-sm flex items-center justify-center rounded-2xl bg-surface-container-low shadow-sm">
            {logoError ? (
              <span className="material-symbols-outlined text-primary text-[48px]">
                theater_comedy
              </span>
            ) : (
              <img
                alt="İKÇÜ Tiyatro Mask Logo"
                className="w-20 h-20 object-contain drop-shadow-sm"
                src={STAGE_ASSETS.maskLogo}
                onError={() => setLogoError(true)}
              />
            )}
            <span className="absolute -top-1.5 -right-1.5 flex h-4 w-4">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-secondary-fixed opacity-75" />
              <span className="relative inline-flex rounded-full h-4 w-4 bg-secondary-container" />
            </span>
          </div>

          <h1 className="font-headline-xl-mobile text-primary tracking-tight">İKÇÜ TİYATRO</h1>
          <p className="font-body-md text-on-surface-variant mt-space-xs italic font-medium">
            Sahne seni bekliyor
          </p>

          {/* Pill Switcher Tabs */}
          <div className="inline-flex items-center gap-space-xs p-1 bg-surface-container rounded-full mt-space-md shadow-inner">
            {(
              [
                { id: 'login', label: 'Giriş Yap' },
                { id: 'role', label: 'Rol Seçimi' },
                { id: 'register', label: 'Kayıt Ol' },
              ] as Array<{ id: AuthTab; label: string }>
            ).map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => handleSwitchTab(tab.id)}
                  className={`px-space-md py-1.5 rounded-full font-label-md transition-all duration-300 ${
                    isActive
                      ? 'bg-surface-container-lowest text-primary shadow-sm'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </header>

        {/* Login Card or Register Card */}
        {activeTab === 'register' ? (
          <section aria-label="Kayıt Formu" className="flex flex-col w-full mb-space-xl">
            <form
              onSubmit={handleRegisterSubmit}
              className="bg-surface-container-lowest rounded-2xl p-space-lg shadow-sm space-y-space-md"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-headline-md text-primary">Topluluğa Kayıt Ol</h2>
                <span className="px-2 py-0.5 rounded-full bg-primary-fixed text-primary font-label-sm uppercase">
                  Üye Başvurusu
                </span>
              </div>

              {registerError && (
                <div
                  role="alert"
                  className="p-space-sm rounded-xl bg-error-container text-on-error-container font-body-sm flex items-start gap-2"
                >
                  <span className="material-symbols-outlined text-[18px] flex-shrink-0">
                    error
                  </span>
                  <span>{registerError}</span>
                </div>
              )}

              <div className="flex flex-col space-y-space-xs">
                <label className="font-label-md text-on-surface-variant" htmlFor="reg-fullname">
                  Ad Soyad
                </label>
                <div className="relative flex items-center">
                  <span className="material-symbols-outlined absolute left-3.5 text-on-surface-variant text-[20px] pointer-events-none">
                    person
                  </span>
                  <input
                    id="reg-fullname"
                    type="text"
                    required
                    value={regFullName}
                    onChange={(e) => setRegFullName(e.target.value)}
                    placeholder="Ayşe Demir"
                    className="w-full h-12 pl-11 pr-4 bg-surface-container-low rounded-xl font-body-md text-on-surface placeholder:text-on-surface-variant/40 focus:outline-none focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary/20 transition-all"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-space-sm">
                <div className="flex flex-col space-y-space-xs">
                  <label className="font-label-md text-on-surface-variant" htmlFor="reg-student">
                    Öğrenci Numarası
                  </label>
                  <div className="relative flex items-center">
                    <span className="material-symbols-outlined absolute left-3.5 text-on-surface-variant text-[20px] pointer-events-none">
                      badge
                    </span>
                    <input
                      id="reg-student"
                      type="text"
                      value={regStudentNumber}
                      onChange={(e) => setRegStudentNumber(e.target.value)}
                      placeholder="210401001"
                      className="w-full h-12 pl-11 pr-3 bg-surface-container-low rounded-xl font-body-md text-on-surface placeholder:text-on-surface-variant/40 focus:outline-none focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary/20 transition-all"
                    />
                  </div>
                </div>

                <div className="flex flex-col space-y-space-xs">
                  <label className="font-label-md text-on-surface-variant" htmlFor="reg-unit">
                    Ekip / Birim
                  </label>
                  <div className="relative flex items-center">
                    <span className="material-symbols-outlined absolute left-3.5 text-on-surface-variant text-[20px] pointer-events-none">
                      theater_comedy
                    </span>
                    <select
                      id="reg-unit"
                      value={regTeamUnit}
                      onChange={(e) => setRegTeamUnit(e.target.value)}
                      className="w-full h-12 pl-11 pr-4 bg-surface-container-low rounded-xl font-body-md text-on-surface focus:outline-none focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary/20 transition-all"
                    >
                      {TEAM_UNITS.map((unit) => (
                        <option key={unit} value={unit}>
                          {unit}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              <div className="flex flex-col space-y-space-xs">
                <label className="font-label-md text-on-surface-variant" htmlFor="reg-email">
                  E-posta Adresi
                </label>
                <div className="relative flex items-center">
                  <span className="material-symbols-outlined absolute left-3.5 text-on-surface-variant text-[20px] pointer-events-none">
                    mail
                  </span>
                  <input
                    id="reg-email"
                    type="email"
                    required
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    placeholder="ogrenci@ikcu.edu.tr"
                    className="w-full h-12 pl-11 pr-4 bg-surface-container-low rounded-xl font-body-md text-on-surface placeholder:text-on-surface-variant/40 focus:outline-none focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary/20 transition-all"
                  />
                </div>
              </div>

              <div className="flex flex-col space-y-space-xs">
                <label className="font-label-md text-on-surface-variant" htmlFor="reg-password">
                  Şifre
                </label>
                <div className="relative flex items-center">
                  <span className="material-symbols-outlined absolute left-3.5 text-on-surface-variant text-[20px] pointer-events-none">
                    lock
                  </span>
                  <input
                    id="reg-password"
                    type={showRegPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    placeholder="En az 6 karakter"
                    className="w-full h-12 pl-11 pr-11 bg-surface-container-low rounded-xl font-body-md text-on-surface placeholder:text-on-surface-variant/40 focus:outline-none focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary/20 transition-all"
                  />
                  <button
                    type="button"
                    aria-label="Şifreyi Göster"
                    onClick={() => setShowRegPassword((v) => !v)}
                    className="absolute right-3 text-on-surface-variant hover:text-primary transition-colors p-1"
                  >
                    <span className="material-symbols-outlined text-[20px]">
                      {showRegPassword ? 'visibility_off' : 'visibility'}
                    </span>
                  </button>
                </div>
              </div>

              <div className="p-space-sm rounded-xl bg-surface-container-low flex items-start gap-2 text-on-surface-variant">
                <span className="material-symbols-outlined text-[18px] text-secondary flex-shrink-0 mt-0.5">
                  verified_user
                </span>
                <span className="font-body-sm">
                  Yeni kayıtlar güvenlik gereği otomatik olarak Üye yetkisiyle oluşturulur.
                </span>
              </div>

              <button
                type="submit"
                disabled={submittingRegister}
                className="w-full h-12 bg-primary-container text-on-primary font-label-lg rounded-xl flex items-center justify-center gap-space-xs active:scale-[0.98] transition-all shadow-md hover:bg-primary disabled:opacity-60"
              >
                <span>{submittingRegister ? 'Kaydediliyor...' : 'Sahneye Katıl'}</span>
                <span className="material-symbols-outlined text-[20px]">arrow_forward</span>
              </button>
            </form>
          </section>
        ) : (
          <section aria-label="Giriş Formu" className="flex flex-col w-full mb-space-xl">
            <form
              onSubmit={handleLoginSubmit}
              className="bg-surface-container-lowest rounded-2xl p-space-lg shadow-sm space-y-space-md"
            >
              {loginError && (
                <div
                  role="alert"
                  className="p-space-sm rounded-xl bg-error-container text-on-error-container font-body-sm flex items-start gap-2"
                >
                  <span className="material-symbols-outlined text-[18px] flex-shrink-0">
                    error
                  </span>
                  <span>{loginError}</span>
                </div>
              )}

              {roleNotice && (
                <div
                  role="status"
                  className="p-space-sm rounded-xl bg-secondary-fixed/50 text-on-secondary-fixed font-body-sm flex items-start gap-2"
                >
                  <span className="material-symbols-outlined text-[18px] text-secondary flex-shrink-0">
                    info
                  </span>
                  <span>{roleNotice}</span>
                </div>
              )}

              {forgotNotice && (
                <div
                  role="status"
                  className="p-space-sm rounded-xl bg-surface-container text-on-surface-variant font-body-sm flex items-start justify-between gap-2"
                >
                  <div className="flex items-start gap-2">
                    <span className="material-symbols-outlined text-[18px] text-secondary flex-shrink-0">
                      help
                    </span>
                    <span>{forgotNotice}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setForgotNotice(null)}
                    aria-label="Mesajı kapat"
                    className="text-on-surface-variant hover:text-primary"
                  >
                    <span className="material-symbols-outlined text-[16px]">close</span>
                  </button>
                </div>
              )}

              {/* Email Input Field */}
              <div className="flex flex-col space-y-space-xs">
                <label className="font-label-md text-on-surface-variant" htmlFor="email-field">
                  E-posta Adresi
                </label>
                <div className="relative flex items-center">
                  <span className="material-symbols-outlined absolute left-3.5 text-on-surface-variant text-[20px] pointer-events-none">
                    mail
                  </span>
                  <input
                    id="email-field"
                    type="email"
                    value={email}
                    onChange={(e) => handleEmailChange(e.target.value)}
                    placeholder="ogrenci@ikcu.edu.tr"
                    className="w-full h-12 pl-11 pr-4 bg-surface-container-low rounded-xl font-body-md text-on-surface placeholder:text-on-surface-variant/40 focus:outline-none focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary/20 transition-all"
                  />
                </div>
              </div>

              {/* Password Input Field */}
              <div className="flex flex-col space-y-space-xs">
                <div className="flex items-center justify-between">
                  <label className="font-label-md text-on-surface-variant" htmlFor="password-field">
                    Şifre
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setForgotNotice(
                        'Şifre sıfırlama desteği için reji@ikcu.edu.tr üzerinden yönetici ile iletişime geçebilir veya aşağıdaki hazır hesap kartlarını kullanabilirsiniz.'
                      )
                    }
                    className="font-label-sm text-secondary hover:underline"
                  >
                    Şifremi unuttum?
                  </button>
                </div>
                <div className="relative flex items-center">
                  <span className="material-symbols-outlined absolute left-3.5 text-on-surface-variant text-[20px] pointer-events-none">
                    lock
                  </span>
                  <input
                    id="password-field"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full h-12 pl-11 pr-11 bg-surface-container-low rounded-xl font-body-md text-on-surface placeholder:text-on-surface-variant/40 focus:outline-none focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary/20 transition-all"
                  />
                  <button
                    type="button"
                    aria-label="Şifreyi Göster"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-3 text-on-surface-variant hover:text-primary transition-colors p-1"
                  >
                    <span className="material-symbols-outlined text-[20px]">
                      {showPassword ? 'visibility_off' : 'visibility'}
                    </span>
                  </button>
                </div>
              </div>

              {/* Primary Dramatic Login Button */}
              <button
                type="submit"
                disabled={submittingLogin}
                className="w-full h-12 bg-primary-container text-on-primary font-label-lg rounded-xl flex items-center justify-center gap-space-xs active:scale-[0.98] transition-all shadow-md hover:bg-primary disabled:opacity-60"
              >
                <span>{submittingLogin ? 'Giriş Yapılıyor...' : 'Giriş Yap'}</span>
                <span className="material-symbols-outlined text-[20px]">arrow_forward</span>
              </button>

              {/* Theatrical Divider */}
              <div className="relative flex items-center justify-center py-space-xs">
                <div className="w-full h-px bg-surface-variant" />
                <span className="absolute bg-surface-container-lowest px-space-sm font-label-sm text-on-surface-variant uppercase tracking-wider">
                  VEYA
                </span>
              </div>

              {/* Google Sign In Button */}
              <button
                type="button"
                onClick={() => setGoogleSheetOpen(true)}
                className="w-full h-12 bg-surface-container-low text-on-surface font-label-lg rounded-xl flex items-center justify-center gap-space-sm active:scale-[0.98] hover:bg-surface-container transition-all"
              >
                <svg className="w-5 h-5" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    fill="#4285F4"
                  />
                  <path
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    fill="#34A853"
                  />
                  <path
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                    fill="#FBBC05"
                  />
                  <path
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                    fill="#EA4335"
                  />
                </svg>
                <span>Google ile Devam Et</span>
              </button>
            </form>
          </section>
        )}

        {/* Role Selection Section */}
        <section
          ref={roleSectionRef}
          aria-label="Rol Seçimi"
          className={`flex flex-col w-full space-y-space-md rounded-2xl transition-all duration-500 ${
            roleHighlight ? 'ring-2 ring-secondary-container/70 bg-surface-container-low/60 p-2 -m-2' : ''
          }`}
        >
          <div className="px-space-xs">
            <div className="flex items-center gap-space-xs text-primary mb-space-xs">
              <span className="material-symbols-outlined text-[18px]">theater_comedy</span>
              <span className="font-label-sm uppercase tracking-widest text-primary">
                HESABINLA DEVAM ET
              </span>
            </div>
            <h2 className="font-headline-md text-on-surface">Topluluktaki Rolünü Seç</h2>
            <p className="font-body-sm text-on-surface-variant mt-0.5">
              Uygulama deneyimin yetkine göre kişiselleştirilecektir.
            </p>
          </div>

          {/* Role Option 1: Member */}
          <div
            role="button"
            tabIndex={0}
            onClick={() => handleRoleCardClick('MEMBER')}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                handleRoleCardClick('MEMBER');
              }
            }}
            className={`group relative cursor-pointer transition-all duration-300 rounded-2xl p-space-md shadow-sm active:scale-[0.99] flex flex-col gap-space-sm ${
              selectedRole === 'MEMBER'
                ? 'bg-surface-container ring-2 ring-primary/30'
                : 'bg-surface-container-lowest hover:bg-surface-container-low'
            }`}
          >
            <div className="flex items-start gap-space-md">
              <div className="w-12 h-12 shrink-0 rounded-xl bg-primary-fixed flex items-center justify-center text-primary-container group-hover:scale-105 transition-transform">
                <span className="material-symbols-outlined material-fill text-[28px]">groups</span>
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <h3 className="font-headline-md text-on-surface text-[18px] leading-tight">
                    Üye (Member)
                  </h3>
                  <span className="material-symbols-outlined text-on-surface-variant group-hover:translate-x-1 group-hover:text-primary transition-all text-[22px]">
                    chevron_right
                  </span>
                </div>
                <p className="font-body-sm text-on-surface-variant mt-1.5 leading-snug">
                  Provaları gör, sahne etkinliklerine katıl, yoklama QR kodunu okut ve eğitim
                  içeriklerine eriş.
                </p>
                <div className="flex items-center gap-space-xs mt-space-sm">
                  <span className="px-2 py-0.5 bg-surface-container-low rounded font-label-sm text-primary">
                    Oyuncu
                  </span>
                  <span className="px-2 py-0.5 bg-surface-container-low rounded font-label-sm text-secondary">
                    Dekor &amp; Teknik
                  </span>
                </div>
              </div>
            </div>

            {selectedRole === 'MEMBER' && (
              <button
                type="button"
                disabled={submittingLogin}
                onClick={(e) => {
                  e.stopPropagation();
                  void performLogin('zeynep@ikcu.edu.tr', 'Zeynep123!');
                }}
                className="w-full h-10 rounded-xl bg-primary-container text-on-primary font-label-md flex items-center justify-center gap-1.5 shadow-sm hover:bg-primary transition-colors disabled:opacity-60"
              >
                <span className="material-symbols-outlined text-[18px]">bolt</span>
                <span>Zeynep (Üye) ile Hemen Giriş Yap</span>
              </button>
            )}
          </div>

          {/* Role Option 2: Admin */}
          <div
            role="button"
            tabIndex={0}
            onClick={() => handleRoleCardClick('ADMIN')}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                handleRoleCardClick('ADMIN');
              }
            }}
            className={`group relative cursor-pointer transition-all duration-300 rounded-2xl p-space-md shadow-sm active:scale-[0.99] flex flex-col gap-space-sm ${
              selectedRole === 'ADMIN'
                ? 'bg-surface-container ring-2 ring-secondary/40'
                : 'bg-surface-container-lowest hover:bg-surface-container-low'
            }`}
          >
            <div className="flex items-start gap-space-md">
              <div className="w-12 h-12 shrink-0 rounded-xl bg-secondary-fixed flex items-center justify-center text-secondary group-hover:scale-105 transition-transform">
                <span className="material-symbols-outlined material-fill text-[28px]">
                  manage_accounts
                </span>
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <h3 className="font-headline-md text-on-surface text-[18px] leading-tight">
                    Yönetici (Admin)
                  </h3>
                  <span className="material-symbols-outlined text-on-surface-variant group-hover:translate-x-1 group-hover:text-secondary transition-all text-[22px]">
                    chevron_right
                  </span>
                </div>
                <p className="font-body-sm text-on-surface-variant mt-1.5 leading-snug">
                  Provaları planla, yoklamaları denetle, yeni duyurular yayınla ve üye yetkilerini
                  yönet.
                </p>
                <div className="flex items-center gap-space-xs mt-space-sm">
                  <span className="px-2 py-0.5 bg-surface-container-low rounded font-label-sm text-on-surface-variant">
                    Yönetmen
                  </span>
                  <span className="px-2 py-0.5 bg-secondary-fixed-dim/30 rounded font-label-sm text-secondary">
                    Reji Masası
                  </span>
                </div>
              </div>
            </div>

            {selectedRole === 'ADMIN' && (
              <button
                type="button"
                disabled={submittingLogin}
                onClick={(e) => {
                  e.stopPropagation();
                  void performLogin('admin@ikcu.edu.tr', 'Admin123!');
                }}
                className="w-full h-10 rounded-xl bg-secondary text-on-secondary font-label-md flex items-center justify-center gap-1.5 shadow-sm hover:opacity-95 transition-opacity disabled:opacity-60"
              >
                <span className="material-symbols-outlined text-[18px]">bolt</span>
                <span>Kerem (Yönetici) ile Hemen Giriş Yap</span>
              </button>
            )}
          </div>

          {/* Subtle Theatrical Micro-copy */}
          <div className="flex items-center justify-center gap-space-xs text-on-surface-variant pt-space-xs">
            <span className="material-symbols-outlined text-[16px] text-secondary">info</span>
            <span className="font-body-sm text-center">
              Yetki doğrulaması e-posta adresiniz ile eşleştirilir.
            </span>
          </div>
        </section>

        {/* Bottom Burgundy Vignette */}
        <aside className="relative mt-space-xl overflow-hidden rounded-2xl p-space-md bg-primary-container text-on-primary shadow-lg">
          <div className="flex items-center justify-between relative z-10 gap-space-sm">
            <div className="flex flex-col space-y-0.5 min-w-0">
              <span className="font-label-sm uppercase tracking-wider text-secondary-fixed">
                SIRADAKİ SAHNE PROVASI
              </span>
              <span className="font-headline-md text-[17px] leading-tight text-surface-bright truncate">
                {vignetteTitle}
              </span>
              <span className="font-body-sm text-on-primary-container truncate">
                {vignetteDetails}
              </span>
            </div>
            <div className="flex flex-col items-center justify-center px-3 py-2 rounded-xl bg-surface-container-lowest/10 backdrop-blur-sm flex-shrink-0">
              <span className="font-headline-md text-secondary-fixed text-[20px] leading-none">
                {vignetteDay}
              </span>
              <span className="font-label-sm uppercase text-surface-bright mt-1">
                {vignetteMonth}
              </span>
            </div>
          </div>
          {/* Decorative gold spotlight shimmer */}
          <div className="absolute -right-12 -bottom-12 w-36 h-36 bg-secondary-fixed-dim/20 rounded-full blur-2xl pointer-events-none" />
        </aside>
      </div>

      {/* Google Quick Demo Account Chooser Sheet */}
      {googleSheetOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center"
          role="dialog"
          aria-modal="true"
          aria-labelledby="google-demo-title"
        >
          <div
            className="fixed inset-0 bg-stage-black/50 backdrop-blur-sm"
            onClick={() => setGoogleSheetOpen(false)}
          />
          <div className="relative z-10 w-full max-w-[440px] bg-surface rounded-t-3xl sm:rounded-2xl p-space-lg shadow-2xl border border-outline-variant/40 space-y-space-md pb-safe">
            <div className="flex items-center justify-between">
              <div>
                <span className="font-label-sm text-secondary uppercase tracking-widest">
                  @ikcu.edu.tr Hızlı Oturum
                </span>
                <h3 id="google-demo-title" className="font-headline-md text-primary">
                  Bir Demo Hesabı Seçin
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setGoogleSheetOpen(false)}
                aria-label="Kapat"
                className="w-8 h-8 rounded-full bg-surface-container flex items-center justify-center text-on-surface-variant hover:text-primary"
              >
                <span className="material-symbols-outlined text-[18px]">close</span>
              </button>
            </div>

            <div className="space-y-space-xs">
              {DEMO_ACCOUNTS.map((account) => (
                <button
                  key={account.email}
                  type="button"
                  disabled={submittingLogin}
                  onClick={() => {
                    setGoogleSheetOpen(false);
                    setSelectedRole(account.role);
                    setEmail(account.email);
                    setPassword(account.password);
                    void performLogin(account.email, account.password);
                  }}
                  className="w-full text-left p-space-sm rounded-xl bg-surface-container-lowest hover:bg-surface-container-low border border-outline-variant/30 flex items-center gap-space-sm transition-colors"
                >
                  <div
                    className={`w-10 h-10 rounded-full flex items-center justify-center font-label-lg flex-shrink-0 ${
                      account.role === 'ADMIN'
                        ? 'bg-secondary-fixed text-on-secondary-fixed'
                        : 'bg-primary-fixed text-primary'
                    }`}
                  >
                    {account.name.charAt(0)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-label-lg text-on-surface truncate">
                        {account.name}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full font-label-sm uppercase ${
                          account.role === 'ADMIN'
                            ? 'bg-secondary-fixed text-on-secondary-fixed-variant'
                            : 'bg-primary-fixed text-on-primary-fixed-variant'
                        }`}
                      >
                        {account.roleLabel}
                      </span>
                    </div>
                    <p className="font-body-sm text-on-surface-variant truncate">
                      {account.email} • {account.unit}
                    </p>
                  </div>
                  <span className="material-symbols-outlined text-outline text-[20px]">
                    login
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </main>
  );
};

export default AuthPage;
