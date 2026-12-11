import React, { useCallback, useEffect, useState } from 'react';
import { useAuth } from './context/AuthContext';
import { api } from './lib/api';
import type { Announcement, AppTab, ClubSubTab, Rehearsal } from './types';
import TopBar from './components/TopBar';
import BottomNav from './components/BottomNav';
import NotificationDrawer from './components/NotificationDrawer';
import AuthPage from './pages/AuthPage';
import MemberHomePage from './pages/MemberHomePage';
import AdminDashboardPage from './pages/AdminDashboardPage';
import QrAttendancePage from './pages/QrAttendancePage';
import CalendarPage from './pages/CalendarPage';
import AnnouncementsPage from './pages/AnnouncementsPage';
import ClubHubPage from './pages/ClubHubPage';

const TAB_TITLES: Record<AppTab, string> = {
  home: 'Ana Sayfa',
  calendar: 'Provalar & Takvim',
  qr: 'Qr Katılım',
  announcements: 'Duyurular',
  club: 'Kulüp Merkezi',
};

export const App: React.FC = () => {
  const { user, loading } = useAuth();
  const [activeTab, setActiveTab] = useState<AppTab>('home');
  const [qrRehearsalId, setQrRehearsalId] = useState<number | undefined>(undefined);
  const [qrMode, setQrMode] = useState<'member' | 'scanner'>('member');
  const [clubSubTab, setClubSubTab] = useState<ClubSubTab>('materials');
  const [notifOpen, setNotifOpen] = useState<boolean>(false);
  const [notifRead, setNotifRead] = useState<boolean>(false);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [rehearsals, setRehearsals] = useState<Rehearsal[]>([]);

  // Reset to home tab upon user login/change
  useEffect(() => {
    if (user) {
      setActiveTab('home');
      setQrMode(user.role === 'ADMIN' ? 'scanner' : 'member');
      setNotifRead(false);
    }
  }, [user?.id, user?.role]);

  const loadShellNotifications = useCallback(async () => {
    if (!user) return;
    try {
      const [ann, reh] = await Promise.all([api.getAnnouncements(), api.getRehearsals()]);
      setAnnouncements(ann);
      setRehearsals(reh);
    } catch {
      // Handled gracefully per page
    }
  }, [user]);

  useEffect(() => {
    loadShellNotifications();
  }, [loadShellNotifications, activeTab]);

  const handleNavigate = useCallback(
    (
      tab: AppTab,
      options?: { rehearsalId?: number; qrMode?: 'member' | 'scanner'; clubSubTab?: ClubSubTab }
    ) => {
      if (options?.rehearsalId !== undefined) {
        setQrRehearsalId(options.rehearsalId);
      }
      if (options?.qrMode) {
        setQrMode(options.qrMode);
      } else if (tab === 'qr' && !options?.qrMode) {
        setQrMode(user?.role === 'ADMIN' ? 'scanner' : 'member');
      }
      if (options?.clubSubTab) {
        setClubSubTab(options.clubSubTab);
      }
      setActiveTab(tab);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [user?.role]
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-surface flex flex-col items-center justify-center gap-3 px-4">
        <div className="w-14 h-14 rounded-2xl bg-primary-container text-secondary-fixed flex items-center justify-center shadow-md animate-pulse">
          <span className="material-symbols-outlined text-[30px]">theater_comedy</span>
        </div>
        <p className="font-headline-md text-primary">Sahne Hazırlanıyor...</p>
      </div>
    );
  }

  if (!user) {
    return <AuthPage onAuthenticated={() => setActiveTab('home')} />;
  }

  const unreadCount = notifRead
    ? 0
    : announcements.filter((a) => a.pinned).length +
      rehearsals.filter((r) => r.status === 'ACTIVE').length;

  return (
    <div className="min-h-screen bg-surface text-on-surface flex flex-col items-center">
      <TopBar
        title={TAB_TITLES[activeTab]}
        subtitle="İKÇÜ TİYATRO"
        unreadCount={unreadCount}
        onOpenNotifications={() => {
          setNotifRead(true);
          setNotifOpen(true);
        }}
        onOpenProfile={() => handleNavigate('club', { clubSubTab: 'profile' })}
      />

      <main className="w-full max-w-[540px] pt-16 pb-28 min-h-screen">
        {activeTab === 'home' &&
          (user.role === 'ADMIN' ? (
            <AdminDashboardPage onNavigate={handleNavigate} />
          ) : (
            <MemberHomePage onNavigate={handleNavigate} />
          ))}

        {activeTab === 'calendar' && (
          <CalendarPage
            onOpenQrForRehearsal={(rehearsalId) =>
              handleNavigate('qr', {
                rehearsalId,
                qrMode: user.role === 'ADMIN' ? 'scanner' : 'member',
              })
            }
          />
        )}

        {activeTab === 'qr' && (
          <QrAttendancePage
            key={`${qrRehearsalId ?? 'active'}-${qrMode}`}
            initialRehearsalId={qrRehearsalId}
            initialMode={qrMode}
          />
        )}

        {activeTab === 'announcements' && <AnnouncementsPage />}

        {activeTab === 'club' && <ClubHubPage key={clubSubTab} initialSubTab={clubSubTab} />}
      </main>

      <BottomNav
        activeTab={activeTab}
        isAdmin={user.role === 'ADMIN'}
        onSelectTab={(tab) => handleNavigate(tab)}
      />

      <NotificationDrawer
        open={notifOpen}
        onClose={() => setNotifOpen(false)}
        announcements={announcements}
        rehearsals={rehearsals}
        onNavigate={(tab) => {
          setNotifOpen(false);
          handleNavigate(tab);
        }}
      />
    </div>
  );
};

export default App;
