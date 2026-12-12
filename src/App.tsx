import React, { useEffect, useState } from 'react';
import { BarberMode } from './components/barber/BarberMode';
import { ClientMode } from './components/client/ClientMode';
import { CloudNotificationBanner, type CloudNotificationItem } from './components/CloudNotificationBanner';
import { LandingScreen } from './components/LandingScreen';
import { SettingsModal } from './components/shared/SettingsModal';
import { TopBar } from './components/shared/TopBar';
import { playAlertBeep } from './services/shopSyncService';
import { FadelineProvider, useFadeline } from './store/useFadelineStore';

const FadelineShell: React.FC = () => {
  const {
    appRole,
    currentBarber,
    activeToast,
    dismissToast,
    markAllNotificationsRead,
    localize,
    prefs,
    state,
  } = useFadeline();

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [bannerNotification, setBannerNotification] = useState<CloudNotificationItem | null>(null);

  useEffect(() => {
    if (!activeToast) {
      setBannerNotification(null);
      return;
    }

    if (prefs.soundAlerts) {
      playAlertBeep();
    }

    setBannerNotification({
      id: activeToast.id,
      title: localize(activeToast.title),
      message: localize(activeToast.message),
      type: 'info',
      shopCode: state.shop.code || undefined,
    });
  }, [activeToast, localize, prefs.soundAlerts, state.shop.code]);

  const handleDismissBanner = () => {
    dismissToast();
    markAllNotificationsRead();
    setBannerNotification(null);
  };

  return (
    <div className="min-h-screen bg-[#F6F7F9] text-[#111827] dark:bg-[#0F1115] dark:text-[#F3F4F6] transition-colors">
      <CloudNotificationBanner
        notification={bannerNotification}
        onDismiss={handleDismissBanner}
      />

      <TopBar
        onOpenSettings={() => setSettingsOpen(true)}
        showBarberContext={appRole === 'barber' && Boolean(currentBarber)}
      />

      {appRole === 'landing' && <LandingScreen />}
      {appRole === 'client' && <ClientMode />}
      {appRole === 'barber' && <BarberMode />}

      <SettingsModal open={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </div>
  );
};

export default function App() {
  return (
    <FadelineProvider>
      <FadelineShell />
    </FadelineProvider>
  );
}
