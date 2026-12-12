import React, { useEffect, useState } from 'react';
import { Scissors } from 'lucide-react';
import { BarberMode } from './components/barber/BarberMode';
import { ClientMode } from './components/client/ClientMode';
import {
  CloudNotificationBanner,
  type CloudNotificationItem,
} from './components/CloudNotificationBanner';
import { LandingScreen } from './components/LandingScreen';
import { SettingsModal } from './components/shared/SettingsModal';
import { TopBar } from './components/shared/TopBar';
import { playAlertBeep } from './services/shopSyncService';
import { FadelineProvider, useFadeline } from './store/useFadelineStore';

const FadelineSplashScreen: React.FC<{ onDone: () => void }> = ({ onDone }) => {
  useEffect(() => {
    const hideTimer = window.setTimeout(() => {
      onDone();
    }, 1500);
    return () => window.clearTimeout(hideTimer);
  }, [onDone]);

  return (
    <div
      aria-label="Fadeline Splash"
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#0F1115] text-[#F3F4F6] px-6 select-none transition-opacity duration-300"
    >
      {/* Classic Barber Pole Accent Bar (Red / White / Blue) */}
      <div className="w-40 h-1.5 rounded-full overflow-hidden flex mb-7 shadow-sm">
        <span className="flex-1 bg-[#DC2626]" />
        <span className="flex-1 bg-[#FFFFFF]" />
        <span className="flex-1 bg-[#2563EB]" />
      </div>

      {/* Animated Brand Emblem */}
      <div className="relative flex items-center justify-center w-24 h-24 rounded-3xl border border-[#D4AF37]/45 bg-[#181B20] shadow-[0_0_35px_rgba(212,175,55,0.16)] animate-pulse">
        <Scissors className="w-11 h-11 text-[#D4AF37]" />
      </div>

      <h1 className="font-display text-3xl font-extrabold tracking-wide text-[#F3F4F6] mt-5">
        FADELINE
      </h1>
      <p className="text-sm font-semibold text-[#D4AF37] mt-1">باربر شوب</p>

      {/* Subtle Loading Dots */}
      <div className="flex items-center gap-1.5 mt-7">
        <span className="w-2 h-2 rounded-full bg-[#D4AF37] animate-bounce [animation-delay:-0.2s]" />
        <span className="w-2 h-2 rounded-full bg-[#F3F4F6]/80 animate-bounce [animation-delay:-0.1s]" />
        <span className="w-2 h-2 rounded-full bg-[#D4AF37] animate-bounce" />
      </div>
    </div>
  );
};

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

  const [showSplash, setShowSplash] = useState(true);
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
      type: activeToast.category === 'join_request' ? 'warning' : 'info',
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
      {showSplash && <FadelineSplashScreen onDone={() => setShowSplash(false)} />}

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
