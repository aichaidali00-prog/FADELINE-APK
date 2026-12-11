import React, { useState } from 'react';
import { Home, MapPin, Ticket } from 'lucide-react';
import { useFadeline } from '../../store/useFadelineStore';
import { BookingFlowModal } from './BookingFlowModal';
import { ClientHomeView } from './ClientHomeView';
import { ClientLocationView } from './ClientLocationView';
import { ClientQueueView } from './ClientQueueView';

type ClientTab = 'home' | 'bookings' | 'location';

export const ClientMode: React.FC = () => {
  const { t, hasAnyActiveClientRequest } = useFadeline();
  const [activeTab, setActiveTab] = useState<ClientTab>('home');
  const [bookingOpen, setBookingOpen] = useState(false);
  const [preselectedBarberId, setPreselectedBarberId] = useState<string | undefined>(undefined);

  const handleOpenBooking = (barberId?: string) => {
    setPreselectedBarberId(barberId);
    setBookingOpen(true);
  };

  const tabs: { key: ClientTab; label: string; icon: React.ReactNode; badge?: boolean }[] = [
    { key: 'home', label: t.navHome, icon: <Home className="w-5 h-5" /> },
    {
      key: 'bookings',
      label: t.navMyBookings,
      icon: <Ticket className="w-5 h-5" />,
      badge: hasAnyActiveClientRequest,
    },
    { key: 'location', label: t.navLocation, icon: <MapPin className="w-5 h-5" /> },
  ];

  return (
    <div className="pb-24">
      <main className="max-w-5xl mx-auto px-4 py-6">
        {activeTab === 'home' && (
          <ClientHomeView
            onOpenBooking={handleOpenBooking}
            onGoToBookings={() => setActiveTab('bookings')}
          />
        )}
        {activeTab === 'bookings' && (
          <ClientQueueView onOpenBooking={() => handleOpenBooking()} />
        )}
        {activeTab === 'location' && <ClientLocationView />}
      </main>

      <BookingFlowModal
        open={bookingOpen}
        preselectedBarberId={preselectedBarberId}
        onClose={() => setBookingOpen(false)}
        onCompleteNavigateToQueue={() => setActiveTab('bookings')}
      />

      {/* Sticky Bottom Nav */}
      <nav
        aria-label="Client Navigation"
        className="fixed bottom-0 inset-x-0 z-40 border-t border-[#E5E7EB] dark:border-[#262A33] bg-[#FFFFFF]/95 dark:bg-[#0F1115]/95 backdrop-blur-md pb-safe"
      >
        <div className="max-w-5xl mx-auto grid grid-cols-3 h-16">
          {tabs.map((tab) => {
            const active = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={`relative flex flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'text-[#B5891E] dark:text-[#D4AF37]'
                    : 'text-[#4B5563] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-[#F3F4F6]'
                }`}
              >
                <div className="relative">
                  {tab.icon}
                  {tab.badge && (
                    <span className="font-mono-num absolute -top-1.5 -end-2 w-4 h-4 rounded-full bg-[#B5891E] dark:bg-[#D4AF37] text-white dark:text-[#0F1115] text-[9px] font-bold flex items-center justify-center">
                      1
                    </span>
                  )}
                </div>
                <span className="truncate max-w-full px-1">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
};
