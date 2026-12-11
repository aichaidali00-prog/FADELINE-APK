import React, { useState } from 'react';
import { BarberMode } from './components/barber/BarberMode';
import { ClientMode } from './components/client/ClientMode';
import { LandingScreen } from './components/LandingScreen';
import { SettingsModal } from './components/shared/SettingsModal';
import { TopBar } from './components/shared/TopBar';
import { FadelineProvider, useFadeline } from './store/useFadelineStore';

const FadelineShell: React.FC = () => {
  const { appRole, currentBarber } = useFadeline();
  const [settingsOpen, setSettingsOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#F6F7F9] text-[#111827] dark:bg-[#0F1115] dark:text-[#F3F4F6] transition-colors">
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
