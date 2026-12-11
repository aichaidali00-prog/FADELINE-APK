import React, { useState } from 'react';
import { Bell, Globe, Moon, RotateCcw, ShieldAlert, Sun, Volume2, VolumeX, X, Clock } from 'lucide-react';
import { useFadeline } from '../../store/useFadelineStore';
import type { Language } from '../../types/shop';

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({ open, onClose }) => {
  const {
    state,
    prefs,
    t,
    syncMode,
    firebaseProjectId,
    setTheme,
    setLanguage,
    setSoundAlerts,
    simulateActivateNextScheduled,
    resetDemoData,
    clearLeadBarberLockForTest,
  } = useFadeline();

  const [testMessage, setTestMessage] = useState<string | null>(null);

  if (!open) return null;

  const languages: { code: Language; label: string; native: string }[] = [
    { code: 'ar', label: 'Arabic', native: 'العربية' },
    { code: 'en', label: 'English', native: 'English' },
    { code: 'fr', label: 'French', native: 'Français' },
  ];

  const handleActivateScheduled = () => {
    const activated = simulateActivateNextScheduled();
    setTestMessage(
      activated
        ? 'Scheduled slot activated and moved into live queue.'
        : 'No scheduled bookings waiting.'
    );
    window.setTimeout(() => setTestMessage(null), 3000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="relative z-10 w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl border border-[#E5E7EB] dark:border-[#262A33] bg-[#FFFFFF] dark:bg-[#181B20] text-[#111827] dark:text-[#F3F4F6] shadow-2xl max-h-[88vh] flex flex-col overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E5E7EB] dark:border-[#262A33] flex items-center justify-between">
          <h2 className="font-display text-lg font-bold">{t.settingsTitle}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#4B5563] dark:text-[#9CA3AF] hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-6 overflow-y-auto">
          {/* Theme */}
          <section>
            <p className="text-xs font-semibold text-[#4B5563] dark:text-[#9CA3AF] mb-2.5">
              {t.themeLabel}
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setTheme('dark')}
                className={`min-h-[46px] px-4 py-2.5 rounded-xl border flex items-center justify-center gap-2 text-sm font-semibold transition-colors cursor-pointer ${
                  prefs.theme === 'dark'
                    ? 'border-[#D4AF37] bg-[#D4AF37]/15 text-[#D4AF37]'
                    : 'border-[#E5E7EB] dark:border-[#262A33] bg-[#F6F7F9] dark:bg-[#0F1115] text-[#4B5563] dark:text-[#9CA3AF]'
                }`}
              >
                <Moon className="w-4 h-4" />
                <span>{t.darkMode}</span>
              </button>
              <button
                type="button"
                onClick={() => setTheme('light')}
                className={`min-h-[46px] px-4 py-2.5 rounded-xl border flex items-center justify-center gap-2 text-sm font-semibold transition-colors cursor-pointer ${
                  prefs.theme === 'light'
                    ? 'border-[#B5891E] bg-[#B5891E]/12 text-[#B5891E]'
                    : 'border-[#E5E7EB] dark:border-[#262A33] bg-[#F6F7F9] dark:bg-[#0F1115] text-[#4B5563] dark:text-[#9CA3AF]'
                }`}
              >
                <Sun className="w-4 h-4" />
                <span>{t.lightMode}</span>
              </button>
            </div>
          </section>

          {/* Language */}
          <section>
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#4B5563] dark:text-[#9CA3AF] mb-2.5">
              <Globe className="w-3.5 h-3.5" />
              <span>{t.languageLabel}</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {languages.map((lang) => (
                <button
                  key={lang.code}
                  type="button"
                  onClick={() => setLanguage(lang.code)}
                  className={`min-h-[44px] px-3 py-2 rounded-xl border text-sm font-semibold transition-colors cursor-pointer ${
                    prefs.language === lang.code
                      ? 'border-[#B5891E] dark:border-[#D4AF37] bg-[#B5891E]/10 dark:bg-[#D4AF37]/15 text-[#B5891E] dark:text-[#D4AF37]'
                      : 'border-[#E5E7EB] dark:border-[#262A33] bg-[#F6F7F9] dark:bg-[#0F1115] text-[#111827] dark:text-[#F3F4F6]'
                  }`}
                >
                  {lang.native}
                </button>
              ))}
            </div>
          </section>

          {/* Notifications & Sync */}
          <section>
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#4B5563] dark:text-[#9CA3AF] mb-2.5">
              <Bell className="w-3.5 h-3.5" />
              <span>{t.alertsLabel}</span>
            </div>
            <div className="rounded-xl border border-[#E5E7EB] dark:border-[#262A33] bg-[#F6F7F9] dark:bg-[#0F1115] p-3.5 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  {prefs.soundAlerts ? (
                    <Volume2 className="w-4 h-4 text-[#B5891E] dark:text-[#D4AF37]" />
                  ) : (
                    <VolumeX className="w-4 h-4 text-[#4B5563] dark:text-[#9CA3AF]" />
                  )}
                  <span className="text-sm font-medium">{t.soundAlerts}</span>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={prefs.soundAlerts}
                  onClick={() => setSoundAlerts(!prefs.soundAlerts)}
                  className={`w-11 h-6 rounded-full transition-colors p-0.5 cursor-pointer ${
                    prefs.soundAlerts
                      ? 'bg-[#B5891E] dark:bg-[#D4AF37]'
                      : 'bg-zinc-300 dark:bg-[#262A33]'
                  }`}
                >
                  <div
                    className={`w-5 h-5 rounded-full bg-white transition-transform ${
                      prefs.soundAlerts
                        ? 'ltr:translate-x-5 rtl:-translate-x-5'
                        : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
              <div className="pt-2.5 border-t border-[#E5E7EB] dark:border-[#262A33] space-y-1">
                <p
                  className={`text-xs font-semibold ${
                    syncMode === 'firebase'
                      ? 'text-[#059669] dark:text-[#10B981]'
                      : syncMode === 'error'
                      ? 'text-[#D97706] dark:text-[#F59E0B]'
                      : 'text-[#B5891E] dark:text-[#D4AF37]'
                  }`}
                >
                  {syncMode === 'firebase'
                    ? `${t.syncStatusCloud} (${firebaseProjectId})`
                    : syncMode === 'error'
                    ? t.syncStatusError
                    : t.syncStatusLocal}
                </p>
                <p className="text-[11px] text-[#4B5563] dark:text-[#9CA3AF]">
                  {t.liveSyncNote}
                </p>
              </div>
            </div>
          </section>

          {/* Separated Prototype Testing Tools */}
          <section className="pt-4 border-t border-[#E5E7EB] dark:border-[#262A33]">
            <p className="text-xs font-semibold text-[#4B5563] dark:text-[#9CA3AF]">
              {t.prototypeTools}
            </p>
            <p className="text-xs text-[#4B5563] dark:text-[#9CA3AF] mt-1 mb-3">
              {t.prototypeToolsDesc}
            </p>
            <div className="space-y-2">
              <button
                type="button"
                onClick={handleActivateScheduled}
                disabled={state.scheduledBookings.length === 0}
                className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-[#E5E7EB] dark:border-[#262A33] bg-[#F6F7F9] dark:bg-[#0F1115] text-xs font-semibold flex items-center justify-between hover:border-[#B5891E]/50 dark:hover:border-[#D4AF37]/50 disabled:opacity-45 cursor-pointer disabled:cursor-not-allowed"
              >
                <span className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-[#B5891E] dark:text-[#D4AF37]" />
                  <span>{t.simulateScheduleNow}</span>
                </span>
                <span className="font-mono-num text-[#4B5563] dark:text-[#9CA3AF]">
                  ({state.scheduledBookings.length})
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  clearLeadBarberLockForTest();
                  onClose();
                }}
                className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-[#E5E7EB] dark:border-[#262A33] bg-[#F6F7F9] dark:bg-[#0F1115] text-xs font-semibold flex items-center gap-2 hover:border-[#F59E0B]/50 cursor-pointer"
              >
                <ShieldAlert className="w-4 h-4 text-[#F59E0B]" />
                <span>{t.resetLeadLock}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  resetDemoData();
                  onClose();
                }}
                className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-[#EF4444]/30 bg-[#EF4444]/8 text-[#DC2626] dark:text-[#EF4444] text-xs font-semibold flex items-center gap-2 hover:bg-[#EF4444]/15 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>{t.resetDemoData}</span>
              </button>
            </div>
            {testMessage && (
              <p className="mt-2 text-xs font-medium text-[#10B981]">{testMessage}</p>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
