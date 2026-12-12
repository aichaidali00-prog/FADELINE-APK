import React, { useState } from 'react';
import { BarberMode } from './components/barber/BarberMode';
import { ClientMode } from './components/client/ClientMode';
import { CloudNotificationBanner } from './components/CloudNotificationBanner';
import { LandingScreen } from './components/LandingScreen';
import { SettingsModal } from './components/shared/SettingsModal';
import { TopBar } from './components/shared/TopBar';
import { useCloudNotifications } from './hooks/useCloudNotifications';
import { FadelineProvider, useFadeline } from './store/useFadelineStore';

const FadelineShell: React.FC = () => {
  const fadeline = useFadeline() as unknown as {
    appRole: 'landing' | 'client' | 'barber';
    currentBarber: unknown;
    state?: {
      notifications?: Array<{
        id: string;
        title?: string;
        message?: string;
        type?: 'info' | 'join_request' | 'success' | 'warning';
        barberId?: string;
        shopCode?: string;
        read?: boolean;
      }>;
    };
    devicePrefs?: {
      soundAlerts?: boolean;
    };
    approveBarber?: (barberId: string) => void;
    rejectBarber?: (barberId: string, notificationId: string) => void;
    markNotificationRead?: (notificationId: string) => void;
  };

  const { appRole, currentBarber, state, devicePrefs } = fadeline;
  const [settingsOpen, setSettingsOpen] = useState(false);

  const { bannerNotification, dismissBanner } = useCloudNotifications({
    notifications: state?.notifications,
    soundAlerts: devicePrefs?.soundAlerts,
    onApproveBarber: fadeline.approveBarber,
    onRejectBarber: fadeline.rejectBarber,
    onMarkNotificationRead: fadeline.markNotificationRead,
  });

  return (
    <div className="min-h-screen bg-[#F6F7F9] text-[#111827] dark:bg-[#0F1115] dark:text-[#F3F4F6] transition-colors">
      <CloudNotificationBanner
        notification={bannerNotification}
        onDismiss={dismissBanner}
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
