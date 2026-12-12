import React, { useState } from 'react';
import { ArrowRight, ListOrdered, SlidersHorizontal, UserCircle2, Users } from 'lucide-react';
import { useFadeline } from '../../store/useFadelineStore';
import { BarberAuthScreen } from './BarberAuthScreen';
import { BarberProfileView } from './BarberProfileView';
import { BarberQueueView } from './BarberQueueView';
import { ShopControlView } from './ShopControlView';
import { ShopTeamView } from './ShopTeamView';

type BarberTab = 'queue' | 'team' | 'control' | 'profile';

export const BarberMode: React.FC = () => {
  const { currentBarber, setAppRole, t } = useFadeline();
  const [activeTab, setActiveTab] = useState<BarberTab>('queue');

  if (!currentBarber) {
    return (
      <div className="max-w-5xl mx-auto px-4 pt-4">
        <button
          type="button"
          onClick={() => setAppRole('landing')}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4B5563] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-[#F3F4F6] transition-colors cursor-pointer mb-2"
        >
          <ArrowRight className="w-4 h-4 rtl:rotate-0 ltr:rotate-180" />
          <span>{t.backToRoles}</span>
        </button>
        <BarberAuthScreen />
      </div>
    );
  }

  const tabs: { key: BarberTab; label: string; icon: React.ReactNode }[] = [
    { key: 'queue', label: t.navMyQueue, icon: <ListOrdered className="w-5 h-5" /> },
    { key: 'team', label: t.navShopTeam, icon: <Users className="w-5 h-5" /> },
    { key: 'control', label: t.navShopControl, icon: <SlidersHorizontal className="w-5 h-5" /> },
    { key: 'profile', label: t.navProfile, icon: <UserCircle2 className="w-5 h-5" /> },
  ];

  return (
    <div className="pb-24">
      <main className="max-w-5xl mx-auto px-4 py-6">
        {activeTab === 'queue' && <BarberQueueView onJumpToTeam={() => setActiveTab('team')} />}
        {activeTab === 'team' && <ShopTeamView />}
        {activeTab === 'control' && <ShopControlView />}
        {activeTab === 'profile' && <BarberProfileView />}
      </main>

      {/* Sticky Bottom Nav */}
      <nav
        aria-label="Barber Navigation"
        className="fixed bottom-0 inset-x-0 z-40 border-t border-[#E5E7EB] dark:border-[#262A33] bg-[#FFFFFF]/95 dark:bg-[#0F1115]/95 backdrop-blur-md pb-safe"
      >
        <div className="max-w-5xl mx-auto grid grid-cols-4 h-16">
          {tabs.map((tab) => {
            const active = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={`flex flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'text-[#B5891E] dark:text-[#D4AF37]'
                    : 'text-[#4B5563] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-[#F3F4F6]'
                }`}
              >
                {tab.icon}
                <span className="truncate max-w-full px-1">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
};
