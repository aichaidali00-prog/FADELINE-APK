import React, { useState } from 'react';
import { ArrowLeftRight, Bell, Check, Settings, X } from 'lucide-react';
import { useFadeline } from '../../store/useFadelineStore';
import { Avatar } from './Avatar';
import { ShopStatusBadge } from './ShopStatusBadge';

interface TopBarProps {
  onOpenSettings: () => void;
  showBarberContext?: boolean;
}

export const TopBar: React.FC<TopBarProps> = ({ onOpenSettings, showBarberContext = false }) => {
  const {
    state,
    appRole,
    setAppRole,
    currentBarber,
    getBarberRole,
    t,
    localize,
    visibleNotifications,
    unreadCount,
    markAllNotificationsRead,
    activeToast,
    dismissToast,
  } = useFadeline();

  const [notifOpen, setNotifOpen] = useState(false);

  const handleToggleNotifs = () => {
    setNotifOpen((prev) => {
      const next = !prev;
      if (next && unreadCount > 0) {
        markAllNotificationsRead();
      }
      return next;
    });
  };

  const barberRole = currentBarber ? getBarberRole(currentBarber.id) : null;
  const roleLabel =
    barberRole === 'lead'
      ? t.roleLead
      : barberRole === 'acting_lead'
      ? t.roleActingLead
      : t.roleTeam;

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-[#E5E7EB] dark:border-[#262A33] bg-[#FFFFFF]/90 dark:bg-[#0F1115]/90 backdrop-blur-md">
        <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between gap-3">
          {/* Brand or Signed-In Barber Context */}
          <div className="flex items-center gap-2.5 min-w-0">
            {showBarberContext && currentBarber ? (
              <>
                <Avatar src={currentBarber.photoUrl} alt={currentBarber.name} size="sm" />
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold truncate text-[#111827] dark:text-[#F3F4F6]">
                      {currentBarber.name}
                    </span>
                    <span className="text-[11px] font-medium text-[#B5891E] dark:text-[#D4AF37] whitespace-nowrap shrink-0">
                      {roleLabel}
                    </span>
                  </div>
                  <div className="hidden sm:flex items-center gap-1.5 text-[11px] text-[#4B5563] dark:text-[#9CA3AF]">
                    <span className="font-mono-num">{state.shop.code}</span>
                    <span aria-hidden="true">·</span>
                    <span>{state.shop.name}</span>
                  </div>
                </div>
              </>
            ) : (
              <div className="flex items-center gap-2.5 min-w-0">
                <Avatar src={state.shop.photoUrl} alt={state.shop.name} size="sm" rounded="xl" />
                <span className="font-display text-lg font-bold tracking-tight text-[#111827] dark:text-[#F3F4F6] whitespace-nowrap">
                  {state.shop.name}
                </span>
                <div className="hidden sm:block">
                  <ShopStatusBadge compact />
                </div>
              </div>
            )}
          </div>

          {/* 3 Clean Header Controls: Notification Bell, Switch Role, Settings */}
          <div className="flex items-center gap-1.5 shrink-0">
            <div className="relative">
              <button
                type="button"
                onClick={handleToggleNotifs}
                aria-label={t.notifications}
                className="relative min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-[#E5E7EB] dark:border-[#262A33] bg-[#F6F7F9] dark:bg-[#181B20] text-[#111827] dark:text-[#F3F4F6] hover:border-[#B5891E]/50 dark:hover:border-[#D4AF37]/50 transition-colors cursor-pointer"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="font-mono-num absolute -top-1 -end-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#B5891E] dark:bg-[#D4AF37] text-[#FFFFFF] dark:text-[#0F1115] text-[10px] font-bold flex items-center justify-center">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setNotifOpen(false)}
                    aria-hidden="true"
                  />
                  <div className="absolute end-0 mt-2 w-80 sm:w-96 max-h-[70vh] flex flex-col rounded-2xl border border-[#E5E7EB] dark:border-[#262A33] bg-[#FFFFFF] dark:bg-[#181B20] shadow-xl z-50 overflow-hidden">
                    <div className="px-4 py-3 border-b border-[#E5E7EB] dark:border-[#262A33] flex items-center justify-between">
                      <span className="text-sm font-semibold text-[#111827] dark:text-[#F3F4F6]">
                        {t.notifications}
                      </span>
                      <div className="flex items-center gap-2">
                        {visibleNotifications.length > 0 && (
                          <button
                            type="button"
                            onClick={markAllNotificationsRead}
                            className="inline-flex items-center gap-1 text-xs font-medium text-[#B5891E] dark:text-[#D4AF37] hover:underline cursor-pointer"
                          >
                            <Check className="w-3 h-3" />
                            <span>{t.markAllRead}</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setNotifOpen(false)}
                          className="p-1 text-[#4B5563] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-[#F3F4F6] cursor-pointer"
                          aria-label={t.close}
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="overflow-y-auto divide-y divide-[#E5E7EB] dark:divide-[#262A33]">
                      {visibleNotifications.length === 0 ? (
                        <div className="px-4 py-8 text-center text-sm text-[#4B5563] dark:text-[#9CA3AF]">
                          {t.noNotifications}
                        </div>
                      ) : (
                        visibleNotifications.slice(0, 20).map((n) => (
                          <div
                            key={n.id}
                            className={`px-4 py-3 ${
                              !n.read ? 'bg-[#B5891E]/5 dark:bg-[#D4AF37]/5' : ''
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <p className="text-xs font-semibold text-[#111827] dark:text-[#F3F4F6]">
                                {localize(n.title)}
                              </p>
                              <span className="font-mono-num text-[10px] text-[#4B5563] dark:text-[#9CA3AF] shrink-0">
                                {new Date(n.createdAt).toLocaleTimeString([], {
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })}
                              </span>
                            </div>
                            <p className="mt-0.5 text-xs text-[#4B5563] dark:text-[#9CA3AF] leading-relaxed">
                              {localize(n.message)}
                            </p>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>

            {appRole !== 'landing' && (
              <button
                type="button"
                onClick={() => setAppRole('landing')}
                className="min-h-[40px] px-3 flex items-center gap-1.5 rounded-xl border border-[#E5E7EB] dark:border-[#262A33] bg-[#F6F7F9] dark:bg-[#181B20] text-xs font-medium text-[#111827] dark:text-[#F3F4F6] hover:border-[#B5891E]/50 dark:hover:border-[#D4AF37]/50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ArrowLeftRight className="w-3.5 h-3.5 text-[#B5891E] dark:text-[#D4AF37]" />
                <span className="hidden sm:inline">{t.switchRole}</span>
              </button>
            )}

            <button
              type="button"
              onClick={onOpenSettings}
              aria-label={t.settings}
              className="min-h-[40px] px-3 flex items-center gap-1.5 rounded-xl border border-[#E5E7EB] dark:border-[#262A33] bg-[#F6F7F9] dark:bg-[#181B20] text-xs font-medium text-[#111827] dark:text-[#F3F4F6] hover:border-[#B5891E]/50 dark:hover:border-[#D4AF37]/50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Settings className="w-4 h-4 text-[#4B5563] dark:text-[#9CA3AF]" />
              <span className="hidden md:inline">{t.settings}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Live Push Toast Banner (Strictly isolated to active recipient) */}
      {activeToast && (
        <div className="fixed top-16 inset-x-0 z-50 px-4 pointer-events-none">
          <div className="max-w-md mx-auto pointer-events-auto rounded-2xl border border-[#B5891E]/40 dark:border-[#D4AF37]/40 bg-[#FFFFFF] dark:bg-[#181B20] shadow-xl px-4 py-3 flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-bold text-[#B5891E] dark:text-[#D4AF37]">
                {localize(activeToast.title)}
              </p>
              <p className="text-xs text-[#111827] dark:text-[#F3F4F6] mt-0.5 leading-snug">
                {localize(activeToast.message)}
              </p>
            </div>
            <button
              type="button"
              onClick={dismissToast}
              aria-label={t.close}
              className="p-1 text-[#4B5563] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-[#F3F4F6] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </>
  );
};
