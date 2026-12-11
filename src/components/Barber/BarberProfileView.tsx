import React, { useEffect, useMemo, useState } from 'react';
import { Check, LogOut, TrendingUp, Upload } from 'lucide-react';
import { BARBER_AVATAR_PRESETS, resizeImageFileToDataUrl } from '../../services/shopSyncService';
import { useFadeline } from '../../store/useFadelineStore';
import type { BarberAvailability } from '../../types/shop';
import { Avatar } from '../shared/Avatar';

type PeriodTab = 'today' | '7d' | '30d';

export const BarberProfileView: React.FC = () => {
  const {
    state,
    currentBarber,
    t,
    getBarberRole,
    updateBarberProfile,
    signInBarberProfile,
    signOutBarber,
  } = useFadeline();

  const [period, setPeriod] = useState<PeriodTab>('today');
  const [nameDraft, setNameDraft] = useState(currentBarber?.name ?? '');

  useEffect(() => {
    if (currentBarber) {
      setNameDraft(currentBarber.name);
    }
  }, [currentBarber]);

  const stats = useMemo(() => {
    const now = Date.now();
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const todayStartMs = startOfToday.getTime();
    const sevenDaysMs = now - 7 * 24 * 3600 * 1000;
    const thirtyDaysMs = now - 30 * 24 * 3600 * 1000;

    const myRecords = currentBarber
      ? state.completedHistory.filter((r) => r.barberId === currentBarber.id)
      : [];

    const calc = (sinceMs: number) => {
      const subset = myRecords.filter((r) => r.completedAt >= sinceMs);
      return {
        cuts: subset.length,
        earnings: subset.reduce((sum, r) => sum + r.totalPrice, 0),
      };
    };

    return {
      today: calc(todayStartMs),
      '7d': calc(sevenDaysMs),
      '30d': calc(thirtyDaysMs),
    };
  }, [state.completedHistory, currentBarber]);

  if (!currentBarber) return null;

  const myRole = getBarberRole(currentBarber.id);
  const myRoleLabel =
    myRole === 'lead'
      ? t.roleLead
      : myRole === 'acting_lead'
      ? t.roleActingLead
      : t.roleTeam;

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const resized = await resizeImageFileToDataUrl(file);
    if (resized) {
      updateBarberProfile(currentBarber.id, { photoUrl: resized });
    }
  };

  const activeStats = stats[period];

  const availOptions: { key: BarberAvailability; label: string }[] = [
    { key: 'available', label: t.availAvailable },
    { key: 'busy', label: t.availBusy },
    { key: 'on_break', label: t.availOnBreak },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <h1 className="font-display text-xl font-bold text-[#111827] dark:text-[#F3F4F6]">
          {t.profileTitle}
        </h1>
        <button
          type="button"
          onClick={signOutBarber}
          className="min-h-[40px] px-3.5 rounded-xl border border-[#E5E7EB] dark:border-[#262A33] bg-[#FFFFFF] dark:bg-[#181B20] text-xs font-semibold text-[#4B5563] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-[#F3F4F6] flex items-center gap-1.5 cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>{t.switchTestProfile.split('(')[0].trim()}</span>
        </button>
      </div>

      {/* Performance Summary Card (Today, Last 7 Days, Last 30 Days) */}
      <section className="rounded-2xl border border-[#E5E7EB] dark:border-[#262A33] bg-[#FFFFFF] dark:bg-[#181B20] p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-[#B5891E] dark:text-[#D4AF37]" />
            <h2 className="font-display text-base font-bold text-[#111827] dark:text-[#F3F4F6]">
              {t.performanceTitle}
            </h2>
          </div>

          <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#F6F7F9] dark:bg-[#0F1115] border border-[#E5E7EB] dark:border-[#262A33]">
            {(
              [
                { key: 'today', label: t.tabToday },
                { key: '7d', label: t.tab7Days },
                { key: '30d', label: t.tab30Days },
              ] as { key: PeriodTab; label: string }[]
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setPeriod(tab.key)}
                className={`min-h-[36px] px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  period === tab.key
                    ? 'bg-[#FFFFFF] dark:bg-[#181B20] text-[#B5891E] dark:text-[#D4AF37] shadow-sm'
                    : 'text-[#4B5563] dark:text-[#9CA3AF]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-2xl border border-[#E5E7EB] dark:border-[#262A33] bg-[#F6F7F9] dark:bg-[#0F1115] p-4">
            <p className="text-xs text-[#4B5563] dark:text-[#9CA3AF]">{t.cutsCompleted}</p>
            <p className="font-mono-num text-2xl sm:text-3xl font-bold text-[#111827] dark:text-[#F3F4F6] mt-1">
              {activeStats.cuts}
            </p>
          </div>
          <div className="rounded-2xl border border-[#E5E7EB] dark:border-[#262A33] bg-[#F6F7F9] dark:bg-[#0F1115] p-4">
            <p className="text-xs text-[#4B5563] dark:text-[#9CA3AF]">{t.estimatedEarnings}</p>
            <p className="font-mono-num text-2xl sm:text-3xl font-bold text-[#B5891E] dark:text-[#D4AF37] mt-1">
              {state.shop.currency}
              {activeStats.earnings}
            </p>
          </div>
        </div>
      </section>

      {/* Edit Profile & Photo */}
      <section className="rounded-2xl border border-[#E5E7EB] dark:border-[#262A33] bg-[#FFFFFF] dark:bg-[#181B20] p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-base font-bold text-[#111827] dark:text-[#F3F4F6]">
            {t.editProfileSection}
          </h2>
          <span className="text-xs font-semibold text-[#B5891E] dark:text-[#D4AF37]">
            {myRoleLabel}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <Avatar src={currentBarber.photoUrl} alt={currentBarber.name} size="xl" />
          <div className="space-y-2">
            <label className="min-h-[40px] px-3.5 rounded-xl border border-[#E5E7EB] dark:border-[#262A33] bg-[#F6F7F9] dark:bg-[#0F1115] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer hover:border-[#B5891E] dark:hover:border-[#D4AF37]">
              <Upload className="w-3.5 h-3.5 text-[#B5891E] dark:text-[#D4AF37]" />
              <span>{t.uploadPhoto}</span>
              <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
            </label>
            <div className="flex items-center gap-2 flex-wrap">
              {BARBER_AVATAR_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => updateBarberProfile(currentBarber.id, { photoUrl: preset })}
                  className={`relative rounded-full p-0.5 border-2 cursor-pointer ${
                    currentBarber.photoUrl === preset
                      ? 'border-[#B5891E] dark:border-[#D4AF37]'
                      : 'border-transparent'
                  }`}
                >
                  <Avatar src={preset} alt="Preset" size="sm" />
                  {currentBarber.photoUrl === preset && (
                    <span className="absolute -bottom-0.5 -end-0.5 w-3.5 h-3.5 rounded-full bg-[#B5891E] dark:bg-[#D4AF37] text-white dark:text-[#0F1115] flex items-center justify-center">
                      <Check className="w-2.5 h-2.5" />
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-[#4B5563] dark:text-[#9CA3AF] mb-1">
              {t.barberCardTitle}
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={nameDraft}
                onChange={(e) => setNameDraft(e.target.value)}
                className="flex-1 min-h-[42px] px-3 rounded-xl border border-[#E5E7EB] dark:border-[#262A33] bg-[#F6F7F9] dark:bg-[#0F1115] text-sm"
              />
              <button
                type="button"
                onClick={() => {
                  if (nameDraft.trim()) {
                    updateBarberProfile(currentBarber.id, { name: nameDraft.trim() });
                  }
                }}
                className="min-h-[42px] px-4 rounded-xl bg-[#B5891E] dark:bg-[#D4AF37] text-white dark:text-[#0F1115] text-xs font-bold cursor-pointer"
              >
                {t.save}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#4B5563] dark:text-[#9CA3AF] mb-1">
              {t.availAvailable} / {t.availBusy} / {t.availOnBreak}
            </label>
            <div className="grid grid-cols-3 gap-1.5">
              {availOptions.map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => updateBarberProfile(currentBarber.id, { availability: opt.key })}
                  className={`min-h-[42px] px-2 rounded-xl border text-xs font-semibold cursor-pointer ${
                    currentBarber.availability === opt.key
                      ? 'border-[#B5891E] dark:border-[#D4AF37] bg-[#B5891E]/10 dark:bg-[#D4AF37]/15 text-[#B5891E] dark:text-[#D4AF37]'
                      : 'border-[#E5E7EB] dark:border-[#262A33] bg-[#F6F7F9] dark:bg-[#0F1115] text-[#4B5563] dark:text-[#9CA3AF]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Switch Registered Profiles on Device for Testing */}
      <section className="rounded-2xl border border-[#E5E7EB] dark:border-[#262A33] bg-[#FFFFFF] dark:bg-[#181B20] p-5">
        <p className="text-xs font-semibold text-[#4B5563] dark:text-[#9CA3AF] mb-3">
          {t.switchTestProfile}
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {state.barbers.map((barber) => {
            const role = getBarberRole(barber.id);
            const active = barber.id === currentBarber.id;
            return (
              <button
                key={barber.id}
                type="button"
                onClick={() => {
                  signInBarberProfile(barber.id);
                  setNameDraft(barber.name);
                }}
                className={`min-h-[54px] p-2.5 rounded-xl border flex items-center gap-2.5 text-start cursor-pointer ${
                  active
                    ? 'border-[#B5891E] dark:border-[#D4AF37] bg-[#B5891E]/10 dark:bg-[#D4AF37]/12'
                    : 'border-[#E5E7EB] dark:border-[#262A33] bg-[#F6F7F9] dark:bg-[#0F1115]'
                }`}
              >
                <Avatar src={barber.photoUrl} alt={barber.name} size="sm" />
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#111827] dark:text-[#F3F4F6] truncate">
                    {barber.name}
                  </p>
                  <p className="text-[11px] text-[#4B5563] dark:text-[#9CA3AF]">
                    {role === 'lead'
                      ? t.roleLead
                      : role === 'acting_lead'
                      ? t.roleActingLead
                      : t.roleTeam}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
};
